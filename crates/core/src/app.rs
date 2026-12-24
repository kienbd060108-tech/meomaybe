//! State, undo and the command table.
use crate::library::{self, Item, Query, Stored};
use crate::model::*;
use crate::online::{self, Entry};
use crate::palette::{self, FocusMap};
use crate::paths::{extension, safe_join, safe_name, sniff, MEDIA_EXT};
use crate::protect::protection;
use crate::store::{self, Writer};
use crate::themes::{self, Loaded, WhTheme};
use crate::util::{self, now_ms, write_atomic};
use crate::{feeds, lunar, sanitize, weather, widgets, windhawk, Dirs, Host};
use parking_lot::{Mutex, ReentrantMutex};
use serde::Deserialize;
use serde_json::{json, Map, Value};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::{Duration, Instant};

const UNDO_CAP: usize = 80;
const COALESCE: Duration = Duration::from_millis(800);
const WEATHER_EVERY: u64 = 30 * 60 * 1000;
const WEATHER_RETRY: u64 = 5 * 60 * 1000;

type Res = Result<Value, String>;

#[derive(Clone, PartialEq)]
struct Step {
    look: Look,
    theme: String,
}

#[derive(Default)]
struct Play {
    since: u64,
    bag: Vec<String>,
    daypart: Option<usize>,
}

struct State {
    config: Config,
    undo: Vec<Step>,
    redo: Vec<Step>,
    rev: u32,
    last: Option<(String, Instant)>,
    /// Said again on the first `state` call: nobody was listening when it happened.
    notices: Vec<Value>,
    play: Play,
}

#[derive(Default)]
struct Feeds {
    media: Value,
    lyrics: Value,
    track: String,
    artist_image: String,
    weather: Value,
    weather_key: String,
    weather_next: u64,
    weather_busy: bool,
    weather_asked: bool,
    utc_offset: Option<i64>,
}

enum History<'a> {
    Record(Option<&'a str>),
    Skip,
}

struct Inner {
    dirs: Dirs,
    host: Arc<dyn Host>,
    writer: Writer,
    read_only: bool,
    /// Held across a whole change, so hosts see changes in order. Reentrant: a host may call back.
    serial: ReentrantMutex<()>,
    state: Mutex<State>,
    feeds: Mutex<Feeds>,
    shipped: Vec<Stored>,
    curated: Vec<Entry>,
    built_in: Vec<Loaded>,
    windhawk: Vec<WhTheme>,
    /// Online search results, so `web:` ids keep working after a restart.
    known: Mutex<HashMap<String, Entry>>,
    mine: Mutex<Option<Vec<Stored>>>,
    focus: Mutex<HashMap<String, FocusMap>>,
    downloads: Mutex<()>,
    seed: Look,
}

#[derive(Clone)]
pub struct App {
    inner: Arc<Inner>,
}

impl Drop for App {
    fn drop(&mut self) {
        self.inner.writer.flush();
    }
}

fn str_arg<'a>(args: &'a Value, key: &str) -> Result<&'a str, String> {
    args[key].as_str().ok_or_else(|| format!("Thiếu \"{key}\" trong yêu cầu."))
}

/// The first run changes nothing on screen: the user's own wallpaper stays and every part is off.
/// Three editorial widgets wait, so switching widgets on shows something at once.
fn seed() -> Look {
    let mut look = Look::default();
    let widget = |id: &str, kind: &str, anchor, x, y, scale| Widget { id: id.into(), kind: kind.into(), anchor, x, y, scale, ..Default::default() };
    look.widgets.layers = vec![
        widget("clock", "clock", Anchor::BottomLeft, 96.0, 176.0, 1.0),
        widget("date", "date", Anchor::BottomLeft, 100.0, 128.0, 1.0),
        widget("weather", "weather", Anchor::BottomLeft, 100.0, 88.0, 1.0),
    ];
    sanitize::look(&mut look);
    look
}

/// Sets one JSON pointer under `look` or `prefs`; `null` removes a map entry or a list element.
fn set_pointer(root: &mut Value, ptr: &str, value: Value) -> Result<(), String> {
    let unknown = || format!("Không có thiết lập \"{ptr}\".");
    let keys: Vec<String> = ptr.split('/').skip(1).map(|k| k.replace("~1", "/").replace("~0", "~")).collect();
    if keys.len() < 2 || !ptr.starts_with('/') || !matches!(keys[0].as_str(), "look" | "prefs") {
        return Err(unknown());
    }
    let (last, path) = keys.split_last().ok_or_else(unknown)?;
    let mut node = root;
    for k in path {
        node = match node {
            Value::Object(o) => o.get_mut(k),
            Value::Array(a) => k.parse().ok().and_then(|i: usize| a.get_mut(i)),
            _ => None,
        }
        .ok_or_else(unknown)?;
    }
    let is_map = matches!(path.last().map(String::as_str), Some("params" | "perMonitor" | "props"));
    match node {
        Value::Object(o) if value.is_null() && is_map => {
            o.remove(last);
        }
        Value::Object(o) => {
            o.insert(last.clone(), value);
        }
        Value::Array(a) => {
            let i = if last == "-" { a.len() } else { last.parse().map_err(|_| unknown())? };
            match (i.cmp(&a.len()), value.is_null()) {
                (std::cmp::Ordering::Less, true) => {
                    a.remove(i);
                }
                (std::cmp::Ordering::Less, false) => a[i] = value,
                (std::cmp::Ordering::Equal, false) => a.push(value),
                _ => return Err(unknown()),
            }
        }
        _ => return Err(unknown()),
    }
    Ok(())
}

fn patched(config: &Config, items: &[(String, Value)]) -> Result<Config, String> {
    #[derive(Deserialize)]
    struct Both {
        look: Look,
        prefs: Prefs,
    }
    let mut root = json!({"look": config.look, "prefs": config.prefs});
    let mut out = config.clone();
    // One at a time, so a later item may point inside something an earlier one added.
    for (ptr, value) in items {
        let removed = value.is_null();
        set_pointer(&mut root, ptr, value.clone())?;
        let both: Both = serde_json::from_value(root.clone()).map_err(|_| format!("Giá trị của \"{ptr}\" không hợp lệ."))?;
        root = json!({"look": both.look, "prefs": both.prefs});
        // serde drops names it does not know: say so instead of pretending it worked.
        if !removed && !ptr.ends_with("/-") && root.pointer(ptr).is_none() {
            return Err(format!("Không có thiết lập \"{ptr}\"."));
        }
        out.look = both.look;
        out.prefs = both.prefs;
    }
    Ok(out)
}

fn daypart(hour: u64) -> usize {
    match hour {
        5..=10 => 0,
        11..=16 => 1,
        17..=20 => 2,
        _ => 3,
    }
}

/// The next playlist item. Shuffle deals every item once before any repeats.
fn next_item(items: &[String], current: &str, shuffle: bool, bag: &mut Vec<String>, seed: u64) -> Option<String> {
    if !shuffle {
        let at = items.iter().position(|i| i == current).map_or(0, |i| i + 1);
        return items.get(at % items.len().max(1)).cloned();
    }
    bag.retain(|b| items.contains(b));
    if bag.is_empty() {
        *bag = items.to_vec();
        let mut x = seed | 1;
        for i in (1..bag.len()).rev() {
            x ^= x << 13;
            x ^= x >> 7;
            x ^= x << 17;
            bag.swap(i, (x % (i as u64 + 1)) as usize);
        }
        // A new round must not start with what is showing.
        if bag.len() > 1 && bag.last().map(String::as_str) == Some(current) {
            bag.rotate_right(1);
        }
    }
    bag.pop()
}

fn percent_decode(s: &str) -> Option<String> {
    let mut out = Vec::with_capacity(s.len());
    let mut bytes = s.bytes();
    while let Some(b) = bytes.next() {
        if b == b'%' {
            out.push(util::unhex(std::str::from_utf8(&[bytes.next()?, bytes.next()?]).ok()?)?[0]);
        } else {
            out.push(b);
        }
    }
    String::from_utf8(out).ok()
}

impl App {
    pub fn new(dirs: Dirs, host: Arc<dyn Host>) -> App {
        let shipped = library::shipped(&dirs.data);
        let seed = seed();
        let loaded = store::load(&dirs.user);
        let fresh = loaded.config.is_none();
        let config = loaded.config.unwrap_or_else(|| Config { look: seed.clone(), ..Default::default() });
        let notices = loaded.notice.map(|(text, kind)| json!({"text": text, "kind": kind})).into_iter().collect();
        let writer = Writer::new(dirs.user.clone(), host.clone());
        if fresh && !loaded.read_only {
            writer.save(config.clone());
        }
        let known = std::fs::read(dirs.cache.join("online/index.json")).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default();
        let saved_weather: Value = std::fs::read(dirs.cache.join("weather.json")).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default();
        let at = saved_weather["at"].as_u64().unwrap_or(0);
        let feeds = Feeds {
            weather: saved_weather["data"].clone(),
            weather_key: saved_weather["key"].as_str().unwrap_or("").into(),
            weather_next: at.saturating_add(WEATHER_EVERY),
            utc_offset: saved_weather["offset"].as_i64(),
            ..Default::default()
        };
        let state = State { config, undo: Vec::new(), redo: Vec::new(), rev: 1, last: None, notices, play: Play::default() };
        let inner = Inner {
            host,
            writer,
            read_only: loaded.read_only,
            serial: ReentrantMutex::new(()),
            state: Mutex::new(state),
            feeds: Mutex::new(feeds),
            curated: library::curated(&dirs.data),
            built_in: themes::built_in(&dirs.data),
            windhawk: themes::windhawk(&dirs.data),
            shipped,
            known: Mutex::new(known),
            mine: Mutex::new(None),
            focus: Mutex::new(HashMap::new()),
            downloads: Mutex::new(()),
            seed,
            dirs,
        };
        let app = App { inner: Arc::new(inner) };
        // The old app kept its pictures beside our own folder: `%APPDATA%\meomaybe\backgrounds`.
        let user = &app.inner.dirs.user;
        if user.file_name().is_some_and(|n| n == "meomaybe7") {
            let old = user.with_file_name("meomaybe").join("backgrounds");
            if old.is_dir() {
                let inner = app.inner.clone();
                std::thread::spawn(move || App { inner }.import_legacy(&old));
            }
        }
        app
    }

    /// Copies the old app's pictures into the library. Done by itself when the user folder is `meomaybe7`.
    pub fn import_legacy(&self, dir: &Path) -> usize {
        let added = library::import_legacy(&self.inner.dirs.user, dir);
        if added > 0 {
            *self.inner.mine.lock() = None;
        }
        added
    }

    pub fn look(&self) -> Look {
        self.inner.state.lock().config.look.clone()
    }

    pub fn prefs(&self) -> Prefs {
        self.inner.state.lock().config.prefs.clone()
    }

    /// Writes anything still waiting.
    pub fn flush(&self) {
        self.inner.writer.flush();
    }

    /// Call before the process ends.
    pub fn shutdown(&self) {
        self.flush();
    }

    pub fn snapshot(&self) -> Snapshot {
        let s = self.inner.state.lock();
        Snapshot {
            rev: s.rev,
            look: s.config.look.clone(),
            prefs: s.config.prefs.clone(),
            theme: s.config.theme.clone(),
            can_undo: !s.undo.is_empty(),
            can_redo: !s.redo.is_empty(),
        }
    }

    pub fn call(&self, cmd: &str, args: Value) -> Result<Value, String> {
        let i = &self.inner;
        match cmd {
            "state" => {
                let notices = std::mem::take(&mut i.state.lock().notices);
                notices.into_iter().for_each(|n| i.host.emit("toast", n));
                self.emit_feeds();
                Ok(self.state_json())
            }
            "patch" => {
                let ptr = str_arg(&args, "ptr")?.to_string();
                self.patch(vec![(ptr, args["value"].clone())], args["tag"].as_str())
            }
            "patches" => {
                let items = args["items"].as_array().ok_or("Thiếu danh sách thay đổi.")?;
                let items = items.iter().map(|x| Ok((str_arg(x, "ptr")?.to_string(), x["value"].clone()))).collect::<Result<_, String>>()?;
                self.patch(items, args["tag"].as_str())
            }
            "undo" => self.step(false),
            "redo" => self.step(true),
            "reset" => self.reset(str_arg(&args, "section")?),
            "themes" => Ok(json!(self.all_themes().iter().map(|l| &l.theme).collect::<Vec<_>>())),
            "theme_apply" => self.theme_apply(str_arg(&args, "id")?),
            "theme_save" => self.theme_save(str_arg(&args, "name")?),
            "theme_delete" => themes::delete_user(&i.dirs.user, str_arg(&args, "id")?).map(|()| Value::Null),
            "theme_rename" => {
                let (id, name) = (str_arg(&args, "id")?, str_arg(&args, "name")?.trim());
                if name.is_empty() || !id.starts_with("user-") {
                    return Err("Chỉ đổi tên được bộ cảnh do bạn lưu, và tên không được để trống.".into());
                }
                let loaded = themes::user(&i.dirs.user).into_iter().find(|t| t.theme.id == id).ok_or("Không tìm thấy bộ cảnh này.")?;
                themes::save_user(&i.dirs.user, &Theme { name: name.chars().take(60).collect(), ..loaded.theme })?;
                Ok(Value::Null)
            }
            "theme_export" => self.theme_export(args["id"].as_str().unwrap_or(""), str_arg(&args, "path")?),
            "theme_import" => {
                let id = format!("user-{}", util::stamp(now_ms()));
                let theme = themes::import(Path::new(str_arg(&args, "path")?), &i.dirs.user, id)?;
                *i.mine.lock() = None;
                Ok(json!(theme))
            }
            "library" => Ok(self.library(&args)),
            "library_add" => self.library_add(&args),
            "library_remove" => self.library_remove(str_arg(&args, "id")?),
            "item" => Ok(json!(self.item(str_arg(&args, "id")?)?)),
            "online_search" => self.online_search(&args),
            "online_get" => {
                let id = args["item"].as_str().or_else(|| args["item"]["id"].as_str()).ok_or("Thiếu ảnh cần tải.")?;
                if let Some(key) = id.strip_prefix("web:") {
                    self.download(key)?;
                }
                Ok(json!(self.item(id)?))
            }
            "palette" => {
                let stored = self.find(str_arg(&args, "item")?)?;
                Ok(json!(self.palette_of(&stored).ok_or("Không đọc được màu của ảnh này.")?))
            }
            "focus_map" => self.focus_map(str_arg(&args, "item")?),
            "widget_kinds" => Ok(widgets::kinds()),
            "fonts" => Ok(i.host.native("fonts", json!({})).unwrap_or_else(|_| json!([]))),
            "windhawk" => {
                let seen = i.host.native("windhawk", json!({})).unwrap_or(Value::Null);
                Ok(json!({"installed": seen["installed"].as_bool().unwrap_or(false), "theme": seen["theme"], "themes": i.windhawk}))
            }
            "windhawk_apply" => self.windhawk_apply(str_arg(&args, "id")?),
            "windhawk_import" => self.windhawk_import(&args["json"]),
            "windhawk_export" => Ok(windhawk::export(&self.look().taskbar)),
            "glass_windows" => {
                let mut list = i.host.native("glass_windows", args)?;
                // The UI needs to know which rows to warn about or lock.
                for w in list.as_array_mut().into_iter().flatten() {
                    if let Some(exe) = w["exe"].as_str() {
                        w["protection"] = json!(format!("{:?}", protection(exe)).to_lowercase());
                    }
                }
                Ok(list)
            }
            "glass_pick" | "tools_open" | "hide" => i.host.native(cmd, args),
            "edit" => {
                let on = args["on"].as_bool().unwrap_or(false);
                // The host owns the edit window, so it also sends the `edit` event.
                i.host.native("edit", json!({"on": on}))
            }
            "restore" => self.restore(),
            "quit" => {
                i.writer.flush();
                i.host.native("quit", args)
            }
            "config_export" => {
                let config = i.state.lock().config.clone();
                let bytes = serde_json::to_vec_pretty(&config).map_err(|e| e.to_string())?;
                write_atomic(Path::new(str_arg(&args, "path")?), &bytes).map_err(|_| "Không ghi được tệp. Hãy chọn thư mục khác.")?;
                Ok(Value::Null)
            }
            "config_import" => self.config_import(str_arg(&args, "path")?),
            "backups" => Ok(store::list_backups(&i.dirs.user)),
            "backup_restore" => {
                let config = store::read_backup(&i.dirs.user, str_arg(&args, "name")?).ok_or("Không đọc được bản sao lưu này. Hãy chọn bản khác.")?;
                self.replace_config(config)
            }
            "secret_set" => self.secret_set(str_arg(&args, "provider")?, str_arg(&args, "key")?),
            "secret_has" => Ok(json!(self.secrets().contains_key(str_arg(&args, "provider")?))),
            "lunar" => {
                let (y, m, d) = match args["date"].as_str() {
                    Some(s) => lunar::parse_date(s).ok_or("Ngày không hợp lệ, cần dạng 2026-12-23.")?,
                    None => {
                        let (y, m, d) = util::civil_from_days((now_ms() as i64 / 1000 + 7 * 3600) / 86_400);
                        (y, i64::from(m), i64::from(d))
                    }
                };
                Ok(json!(lunar::lunar(y, m, d)))
            }
            "city_search" => {
                let q = str_arg(&args, "q")?.trim();
                if q.is_empty() {
                    return Ok(json!([]));
                }
                let body = i.host.fetch(&weather::geocode_url(q), &[]).map_err(|_| "Không tìm được thành phố. Hãy kiểm tra mạng rồi thử lại.")?;
                Ok(json!(weather::parse_geocode(&body).ok_or("Dịch vụ tìm thành phố trả về dữ liệu lạ. Hãy thử lại sau.")?))
            }
            "weather" => {
                i.feeds.lock().weather_asked = true;
                self.weather_tick(now_ms());
                Ok(i.feeds.lock().weather.clone())
            }
            "feeds" => {
                let f = i.feeds.lock();
                Ok(json!({"media": f.media, "lyrics": f.lyrics, "weather": f.weather}))
            }
            _ => Err(format!("Không có lệnh \"{cmd}\".")),
        }
    }

    fn state_json(&self) -> Value {
        json!(self.snapshot())
    }

    /// The one place state changes: sanitize, record, save, tell the host, tell the pages.
    fn commit(&self, history: History, change: impl FnOnce(&mut State) -> Result<Config, String>) -> Res {
        let i = &self.inner;
        let _serial = i.serial.lock();
        let (old, new) = {
            let mut s = i.state.lock();
            let old = s.config.clone();
            let mut new = change(&mut s)?;
            sanitize::look(&mut new.look);
            sanitize::prefs(&mut new.prefs);
            if new == old {
                drop(s);
                return Ok(self.state_json());
            }
            if let (History::Record(tag), true) = (&history, new.look != old.look) {
                let joins = tag.is_some() && s.last.as_ref().is_some_and(|(t, at)| Some(t.as_str()) == *tag && at.elapsed() < COALESCE);
                if !joins {
                    s.undo.push(Step { look: old.look.clone(), theme: old.theme.clone() });
                    if s.undo.len() > UNDO_CAP {
                        s.undo.remove(0);
                    }
                }
                s.redo.clear();
                s.last = tag.map(|t| (t.to_string(), Instant::now()));
            }
            s.config = new.clone();
            s.rev += 1;
            if !i.read_only {
                i.writer.save(new.clone());
            }
            (old, new)
        };
        i.host.look_changed(&old.look, &new.look, &new.prefs);
        let snap = self.state_json();
        i.host.emit("state", snap.clone());
        self.fetch_wallpaper(&new.look);
        Ok(snap)
    }

    /// An online wallpaper is downloaded the first time it is used.
    fn fetch_wallpaper(&self, look: &Look) {
        for item in std::iter::once(&look.wallpaper.item).chain(look.wallpaper.per_monitor.values()) {
            let Some(key) = item.strip_prefix("web:") else { continue };
            if self.cached_full(key).is_some() || self.online_entry(key).is_none() {
                continue;
            }
            let (app, key) = (self.clone(), key.to_string());
            std::thread::spawn(move || match app.download(&key) {
                Ok(_) => app.inner.host.emit("state", app.state_json()),
                Err(text) => app.inner.host.emit("toast", json!({"text": text, "kind": "error"})),
            });
        }
    }

    /// Follow the wallpaper's colours when it changes, if the palette is set to do so.
    fn sync_palette(&self, old: &Look, new: &mut Look) {
        let follows = new.palette.mode == PaletteMode::Wallpaper;
        let due = new.wallpaper.item != old.wallpaper.item || old.palette.mode != PaletteMode::Wallpaper;
        if follows && due {
            if let Some(p) = self.find(&new.wallpaper.item).ok().and_then(|s| self.palette_of(&s)) {
                new.palette = p;
            }
        }
    }

    fn patch(&self, items: Vec<(String, Value)>, tag: Option<&str>) -> Res {
        let _serial = self.inner.serial.lock();
        let current = self.inner.state.lock().config.clone();
        let mut new = patched(&current, &items)?;
        self.sync_palette(&current.look, &mut new.look);
        self.commit(History::Record(tag), |_| Ok(new))
    }

    fn step(&self, redo: bool) -> Res {
        let _serial = self.inner.serial.lock();
        self.commit(History::Skip, |s| {
            let Some(step) = (if redo { s.redo.pop() } else { s.undo.pop() }) else {
                return Ok(s.config.clone());
            };
            let now = Step { look: s.config.look.clone(), theme: s.config.theme.clone() };
            if redo { s.undo.push(now) } else { s.redo.push(now) }
            s.last = None;
            Ok(Config { look: step.look, theme: step.theme, ..s.config.clone() })
        })
    }

    fn reset(&self, section: &str) -> Res {
        let _serial = self.inner.serial.lock();
        let current = self.inner.state.lock().config.clone();
        let (mut new, seed) = (current.clone(), self.inner.seed.clone());
        match section {
            "wallpaper" => new.look.wallpaper = seed.wallpaper,
            "taskbar" => new.look.taskbar = seed.taskbar,
            "widgets" => new.look.widgets = seed.widgets,
            "chibi" => new.look.chibi = seed.chibi,
            "trail" => new.look.trail = seed.trail,
            "glass" => new.look.glass = seed.glass,
            "aura" => new.look.aura = seed.aura,
            "start" => new.look.start = seed.start,
            "palette" => new.look.palette = seed.palette,
            "all" => {
                new.look = seed;
                new.theme.clear();
            }
            _ => return Err("Không có mục này để đặt lại.".into()),
        }
        if section != "palette" {
            self.sync_palette(&current.look, &mut new.look);
        }
        self.commit(History::Record(None), |_| Ok(new))
    }

    fn all_themes(&self) -> Vec<Loaded> {
        self.inner.built_in.iter().cloned().chain(themes::user(&self.inner.dirs.user)).collect()
    }

    fn find_theme(&self, id: &str) -> Result<Loaded, String> {
        self.all_themes().into_iter().find(|l| l.theme.id == id).ok_or_else(|| "Không tìm thấy bộ cảnh này.".into())
    }

    fn ask_host(&self, look: &Look, prefs: &Prefs) -> Result<(), String> {
        match self.inner.host.native("apply_look", json!({"look": look, "prefs": prefs})) {
            Ok(v) => v["veto"].as_str().map_or(Ok(()), |why| Err(why.to_string())),
            Err(_) => Ok(()),
        }
    }

    fn theme_apply(&self, id: &str) -> Res {
        let _serial = self.inner.serial.lock();
        let mut look = self.find_theme(id)?.theme.look;
        let current = self.inner.state.lock().config.clone();
        if current.prefs.keep_palette {
            look.palette = current.look.palette.clone();
        } else if look.palette == Palette::default() {
            // The theme left the colours to its wallpaper.
            self.sync_palette(&Look::default(), &mut look);
        }
        let before = self.find_theme(&current.theme).map(|t| t.theme.look).unwrap_or_default();
        // What the person switched off in the last set stays off in the next one, and the light stays where they want it.
        look.aura.enabled &= !before.aura.enabled || current.look.aura.enabled;
        look.start.enabled &= !before.start.enabled || current.look.start.enabled;
        if current.look.aura.enabled {
            look.aura.scope = current.look.aura.scope;
        }
        let mine = widgets::keep(&current.prefs.mine, &current.look.widgets.layers, &before.widgets.layers);
        widgets::fill(&mine, &mut look.widgets.layers);
        (look.taskbar.edge, look.taskbar.edge_own) = (current.look.taskbar.edge, current.look.taskbar.edge_own);
        self.ask_host(&look, &current.prefs)?;
        self.commit(History::Record(None), |s| {
            let mut new = Config { look, theme: id.into(), ..s.config.clone() };
            new.prefs.mine = mine;
            Ok(new)
        })
    }

    fn theme_save(&self, name: &str) -> Res {
        let name = name.trim();
        if name.is_empty() {
            return Err("Hãy đặt tên cho bộ cảnh.".into());
        }
        let _serial = self.inner.serial.lock();
        let theme = Theme {
            id: format!("user-{}", util::stamp(now_ms())),
            name: name.chars().take(60).collect(),
            collection: "Của tôi".into(),
            author: "Bạn".into(),
            note: String::new(),
            built_in: false,
            look: self.look(),
        };
        themes::save_user(&self.inner.dirs.user, &theme)?;
        self.commit(History::Skip, |s| Ok(Config { theme: theme.id.clone(), ..s.config.clone() }))?;
        Ok(json!(theme))
    }

    fn theme_export(&self, id: &str, path: &str) -> Res {
        let theme = match id {
            "" | "current" => Theme { id: "current".into(), name: "Bộ cảnh của tôi".into(), author: "Bạn".into(), look: self.look(), ..Default::default() },
            _ => self.find_theme(id)?.theme,
        };
        themes::export(&theme, &self.inner.dirs.user, Path::new(path))?;
        Ok(Value::Null)
    }

    fn windhawk_apply(&self, id: &str) -> Res {
        let wh = self.inner.windhawk.iter().find(|w| w.theme.id == id).ok_or("Không tìm thấy theme Windhawk này.")?;
        let _serial = self.inner.serial.lock();
        let current = self.inner.state.lock().config.clone();
        let mut look = current.look.clone();
        let from = wh.theme.look.clone();
        look.taskbar = Taskbar { enabled: true, edge: current.look.taskbar.edge, edge_own: current.look.taskbar.edge_own, ..from.taskbar };
        // Fusion sets also carry other parts; take only what their file really names.
        for section in &wh.sections {
            match section.as_str() {
                "wallpaper" => look.wallpaper = from.wallpaper.clone(),
                "widgets" => look.widgets = from.widgets.clone(),
                "chibi" => look.chibi = from.chibi.clone(),
                "trail" => look.trail = from.trail.clone(),
                "glass" => look.glass = from.glass.clone(),
                "aura" => look.aura = from.aura.clone(),
                "start" => look.start = from.start.clone(),
                "palette" => look.palette = from.palette.clone(),
                _ => {}
            }
        }
        if !wh.sections.iter().any(|s| s == "palette") {
            self.sync_palette(&current.look, &mut look);
        }
        self.ask_host(&look, &current.prefs)?;
        self.commit(History::Record(None), |s| Ok(Config { look, theme: String::new(), ..s.config.clone() }))
    }

    fn windhawk_import(&self, input: &Value) -> Res {
        let parsed;
        let v = match input {
            Value::String(s) => {
                parsed = serde_json::from_str::<Value>(s).map_err(|_| "Đoạn này không phải JSON. Hãy dán nguyên phần thiết lập của Windhawk.")?;
                &parsed
            }
            other => other,
        };
        let _serial = self.inner.serial.lock();
        let mut taskbar = self.look().taskbar;
        let base = util::fold(windhawk::base_name(v));
        let known = self.inner.windhawk.iter().find(|w| !base.is_empty() && (util::fold(&w.theme.id) == base || util::fold(&w.theme.name) == base));
        if let Some(w) = known {
            taskbar = w.theme.look.taskbar.clone();
        }
        let mut result = windhawk::import(v, &mut taskbar);
        if !result.base.is_empty() && known.is_none() {
            result.ignored.insert(0, format!("Theme gốc \"{}\" chưa có trong meomaybe", result.base));
        }
        if result.applied.is_empty() && known.is_none() {
            return Err("Không có thiết lập nào trong đoạn này làm được trên Windows 10.".into());
        }
        taskbar.enabled = true;
        let state = self.commit(History::Record(None), |s| {
            let mut c = s.config.clone();
            c.look.taskbar = taskbar;
            Ok(c)
        })?;
        Ok(json!({"state": state, "applied": result.applied, "ignored": result.ignored}))
    }

    /// Switches off everything that touches Windows, then asks the host to put it back.
    fn restore(&self) -> Res {
        let _serial = self.inner.serial.lock();
        let snap = self.commit(History::Record(None), |s| {
            let mut c = s.config.clone();
            let l = &mut c.look;
            (l.taskbar.enabled, l.glass.enabled, l.widgets.enabled, l.chibi.enabled) = (false, false, false, false);
            l.trail.kind.clear();
            (l.aura.enabled, l.start.enabled) = (false, false);
            l.wallpaper.item.clear();
            l.wallpaper.per_monitor.clear();
            c.prefs.playlist.mode = PlaylistMode::Off;
            Ok(c)
        })?;
        self.inner.host.native("restore", json!({}))?;
        Ok(snap)
    }

    fn replace_config(&self, new: Config) -> Res {
        let _serial = self.inner.serial.lock();
        self.inner.writer.backup();
        self.commit(History::Record(None), |_| Ok(new))
    }

    fn config_import(&self, path: &str) -> Res {
        let bad = "Tệp này không phải cấu hình meomaybe. Hãy chọn tệp đã xuất từ meomaybe.";
        let size = std::fs::metadata(path).map_err(|_| "Không mở được tệp. Hãy kiểm tra đường dẫn.")?.len();
        if size > 10 << 20 {
            return Err(bad.into());
        }
        let bytes = std::fs::read(path).map_err(|_| "Không mở được tệp. Hãy kiểm tra đường dẫn.")?;
        let (config, version) = store::parse(&bytes).ok_or(bad)?;
        if version > CONFIG_VERSION {
            return Err("Tệp này do bản meomaybe mới hơn tạo ra. Hãy cập nhật ứng dụng trước.".into());
        }
        self.replace_config(Config { version: CONFIG_VERSION, ..config })
    }

    fn secrets(&self) -> Map<String, Value> {
        std::fs::read(self.inner.dirs.user.join("secrets.json")).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default()
    }

    fn secret_set(&self, provider: &str, key: &str) -> Res {
        if !online::KEYED.contains(&provider) {
            return Err("Nguồn này không cần khóa.".into());
        }
        let _serial = self.inner.serial.lock();
        let mut all = self.secrets();
        if key.trim().is_empty() {
            all.remove(provider);
        } else {
            all.insert(provider.into(), json!(util::hex(&self.inner.host.protect(key.trim().as_bytes())?)));
        }
        let bytes = serde_json::to_vec(&all).map_err(|e| e.to_string())?;
        write_atomic(&self.inner.dirs.user.join("secrets.json"), &bytes).map_err(|_| "Không lưu được khóa. Hãy kiểm tra ổ đĩa.")?;
        Ok(Value::Null)
    }

    fn secret(&self, provider: &str) -> Option<String> {
        let sealed = util::unhex(self.secrets().get(provider)?.as_str()?)?;
        String::from_utf8(self.inner.host.unprotect(&sealed).ok()?).ok()
    }

    // Library

    fn mine(&self) -> Vec<Stored> {
        let i = &self.inner;
        i.mine.lock().get_or_insert_with(|| library::user_files(&i.dirs.user)).clone()
    }

    fn online_entry(&self, key: &str) -> Option<Entry> {
        let i = &self.inner;
        i.curated.iter().find(|e| e.key == key).cloned().or_else(|| i.known.lock().get(key).cloned())
    }

    fn online_dir(&self, sub: &str) -> PathBuf {
        self.inner.dirs.cache.join("online").join(sub)
    }

    fn cached_full(&self, key: &str) -> Option<PathBuf> {
        let dir = self.online_dir("full");
        safe_name(key).then(|| MEDIA_EXT.iter().map(|e| dir.join(format!("{key}.{e}"))).find(|p| p.is_file()))?
    }

    fn online_item(&self, e: &Entry) -> Stored {
        let cached = self.cached_full(&e.key);
        let item = Item {
            id: format!("web:{}", e.key),
            kind: if extension(&e.download_url) == "gif" { "gif".into() } else { "image".into() },
            style: e.style.clone(),
            style_label: library::style_label(&e.style).into(),
            name: e.name.clone(),
            // Entries reviewed by hand ship their own small picture.
            thumb: if e.thumb_url.starts_with("/data/") { e.thumb_url.clone() } else { format!("/cache/online/thumbs/{}.jpg", e.key) },
            src: cached.as_ref().and_then(|p| p.file_name()?.to_str()).map(|n| format!("/cache/online/full/{n}")).unwrap_or_default(),
            palette: e.palette.clone(),
            credit: e.credit.clone(),
            source: e.page.clone(),
            w: e.w,
            h: e.h,
            ..Default::default()
        };
        let thumb = self.online_dir("thumbs").join(format!("{}.jpg", e.key));
        Stored { item, thumb_file: Some(thumb).filter(|t| t.is_file()).or(cached) }
    }

    fn find(&self, id: &str) -> Result<Stored, String> {
        let gone = || "Không tìm thấy hình này. Có thể tệp đã bị xóa.".to_string();
        let mut found = match id.split_once(':') {
            Some(("web", key)) => self.online_entry(key).map(|e| self.online_item(&e)),
            Some(("file", _)) => self.mine().into_iter().find(|s| s.item.id == id),
            _ => self.inner.shipped.iter().find(|s| s.item.id == id).cloned(),
        }
        .ok_or_else(gone)?;
        found.item.favourite = self.inner.state.lock().config.prefs.favourites.iter().any(|f| f == id);
        Ok(found)
    }

    fn item(&self, id: &str) -> Result<Item, String> {
        Ok(self.find(id)?.item)
    }

    fn library(&self, args: &Value) -> Value {
        let favourites: std::collections::HashSet<String> = self.inner.state.lock().config.prefs.favourites.iter().cloned().collect();
        let online: Vec<Entry> = {
            let known = self.inner.known.lock();
            let mut downloaded: Vec<Entry> = known.values().filter(|e| self.cached_full(&e.key).is_some()).cloned().collect();
            downloaded.sort_by(|a, b| a.key.cmp(&b.key));
            downloaded.into_iter().chain(self.inner.curated.iter().filter(|e| !known.contains_key(&e.key)).cloned()).collect()
        };
        let mine = self.mine();
        let query = Query {
            kind: args["kind"].as_str(),
            style: args["style"].as_str().filter(|s| !s.is_empty()),
            q: args["q"].as_str(),
        };
        let offset = args["offset"].as_u64().unwrap_or(0) as usize;
        let limit = args["limit"].as_u64().unwrap_or(60).min(2000) as usize;
        let mut total = 0;
        let mut items = Vec::new();
        let mut styles: Vec<(String, String, u32)> = Vec::new();
        // Online items are only built (and their cache looked up) after filtering on what the entry already says.
        let local = mine.iter().chain(&self.inner.shipped).map(|s| (s.item.clone(), None));
        let web = online.iter().map(|e| {
            let item = Item {
                id: format!("web:{}", e.key),
                kind: "image".into(),
                style: e.style.clone(),
                style_label: library::style_label(&e.style).into(),
                name: e.name.clone(),
                credit: e.credit.clone(),
                ..Default::default()
            };
            (item, Some(e))
        });
        for (mut item, entry) in local.chain(web) {
            item.favourite = favourites.contains(&item.id);
            if query.kind.is_none_or(|k| k.is_empty() || k == item.kind) {
                match styles.iter_mut().find(|s| s.0 == item.style) {
                    Some(s) => s.2 += 1,
                    None => styles.push((item.style.clone(), item.style_label.clone(), 1)),
                }
            }
            if !query.matches(&item) {
                continue;
            }
            if total >= offset && items.len() < limit {
                if let Some(e) = entry {
                    item = Item { favourite: item.favourite, ..self.online_item(e).item };
                }
                items.push(item);
            }
            total += 1;
        }
        let styles: Vec<Value> = styles.into_iter().map(|(id, label, count)| json!({"id": id, "label": label, "count": count})).collect();
        json!({"total": total, "items": items, "styles": styles})
    }

    fn library_add(&self, args: &Value) -> Res {
        let paths = args["paths"].as_array().ok_or("Hãy chọn ít nhất một tệp.")?;
        let (mut added, mut errors) = (Vec::new(), Vec::new());
        for p in paths.iter().filter_map(Value::as_str) {
            match library::add_file(&self.inner.dirs.user, Path::new(p)) {
                Ok(name) => added.push(format!("file:{name}")),
                Err(e) => errors.push(e),
            }
        }
        *self.inner.mine.lock() = None;
        if added.is_empty() {
            return Err(errors.first().cloned().unwrap_or_else(|| "Hãy chọn ít nhất một tệp.".into()));
        }
        let added: Vec<Item> = added.iter().filter_map(|id| self.item(id).ok()).collect();
        Ok(json!({"items": added, "errors": errors}))
    }

    fn library_remove(&self, id: &str) -> Res {
        let name = id.strip_prefix("file:").filter(|n| safe_name(n)).ok_or("Chỉ xóa được ảnh do bạn thêm.")?;
        let user = &self.inner.dirs.user;
        std::fs::remove_file(user.join("library").join(name)).map_err(|_| "Không xóa được tệp. Có thể tệp đang được dùng.")?;
        let thumb = library::user_thumb(user, name);
        let _ = std::fs::remove_file(thumb.with_extension("json"));
        let _ = std::fs::remove_file(thumb);
        *self.inner.mine.lock() = None;
        self.inner.focus.lock().remove(id);
        Ok(Value::Null)
    }

    fn palette_of(&self, s: &Stored) -> Option<Palette> {
        if let Some(img) = s.thumb_file.as_deref().and_then(library::open_image) {
            return Some(palette::choose(&palette::clusters(&img)));
        }
        let colours = palette::clusters_of(&s.item.palette);
        (!colours.is_empty()).then(|| palette::choose(&colours))
    }

    fn focus_map(&self, id: &str) -> Res {
        if let Some(map) = self.inner.focus.lock().get(id) {
            return Ok(json!(map));
        }
        let mut stored = self.find(id)?;
        if let (Some(key), None) = (id.strip_prefix("web:"), &stored.thumb_file) {
            stored.thumb_file = self.thumb_of(key);
        }
        let img = stored.thumb_file.as_deref().and_then(library::open_image).ok_or("Hình này không có ảnh xem trước để phân tích.")?;
        let map = palette::focus_map(&img);
        self.inner.focus.lock().insert(id.into(), map.clone());
        Ok(json!(map))
    }

    // Online

    fn online_search(&self, args: &Value) -> Res {
        let provider = str_arg(args, "provider")?;
        let q = args["q"].as_str().unwrap_or("");
        let page = args["page"].as_u64().unwrap_or(1).min(500) as u32;
        let (url, headers) = online::search_request(provider, q, page, self.secret(provider).as_deref())?;
        let body = self.inner.host.fetch(&url, &headers).map_err(|_| format!("Không tìm được trên {provider}. Hãy kiểm tra mạng và khóa API."))?;
        let found = online::parse_search(provider, &body)?;
        {
            let mut known = self.inner.known.lock();
            if known.len() + found.len() > 2000 {
                known.retain(|k, _| self.cached_full(k).is_some());
            }
            known.extend(found.iter().map(|e| (e.key.clone(), e.clone())));
            if let Ok(bytes) = serde_json::to_vec(&*known) {
                let _ = write_atomic(&self.online_dir("index.json"), &bytes);
            }
        }
        let items: Vec<Item> = found.iter().map(|e| self.online_item(e).item).collect();
        Ok(json!({"items": items, "page": page.max(1), "hasMore": !found.is_empty()}))
    }

    /// Fetches one allowed URL, checks that it is a picture or video, and stores it under `dir/stem.ext`.
    fn fetch_media(&self, url: &str, dir: &Path, stem: &str, forced_ext: Option<&str>) -> Result<PathBuf, String> {
        let failed = || "Không tải được ảnh. Hãy kiểm tra mạng rồi thử lại.".to_string();
        if !online::allowed(url) || !safe_name(stem) {
            return Err("Địa chỉ ảnh này không nằm trong danh sách được phép tải.".into());
        }
        let bytes = self.inner.host.fetch(url, &[]).map_err(|_| failed())?;
        let real = sniff(&bytes).ok_or_else(failed)?;
        let path = dir.join(format!("{stem}.{}", forced_ext.unwrap_or(real)));
        write_atomic(&path, &bytes).map_err(|_| "Không lưu được ảnh đã tải. Hãy kiểm tra ổ đĩa còn chỗ.")?;
        Ok(path)
    }

    fn download(&self, key: &str) -> Result<PathBuf, String> {
        let _one = self.inner.downloads.lock();
        if let Some(path) = self.cached_full(key) {
            online::touch(&path);
            return Ok(path);
        }
        let entry = self.online_entry(key).ok_or("Không còn thông tin của ảnh này. Hãy tìm lại.")?;
        let id = format!("web:{key}");
        self.inner.host.emit("download", json!({"id": id, "done": 0, "total": 1}));
        let path = self.fetch_media(&entry.download_url, &self.online_dir("full"), key, None)?;
        self.inner.host.emit("download", json!({"id": id, "done": 1, "total": 1}));
        let dirs = [self.online_dir("full"), self.online_dir("thumbs"), self.online_dir("artist")];
        let mut keep = vec![path.clone()];
        keep.extend(self.look().wallpaper.item.strip_prefix("web:").and_then(|k| self.cached_full(k)));
        online::evict(&dirs, online::CACHE_CAP, &keep);
        Ok(path)
    }

    fn thumb_of(&self, key: &str) -> Option<PathBuf> {
        let dir = self.online_dir("thumbs");
        let path = dir.join(format!("{key}.jpg"));
        if safe_name(key) && path.is_file() {
            return Some(path);
        }
        let entry = self.online_entry(key)?;
        if entry.thumb_url.starts_with("/data/") {
            return self.resolve(&entry.thumb_url);
        }
        self.fetch_media(&entry.thumb_url, &dir, key, Some("jpg")).ok()
    }

    /// Maps a served URL path (`/data/…`, `/user/…`, `/cache/…`, still percent-encoded) to a file, fetching
    /// an online thumbnail the first time it is asked for. Only pictures and videos the pages are meant to
    /// see are reachable: never the config or the keys.
    pub fn resolve(&self, url_path: &str) -> Option<PathBuf> {
        let dirs = &self.inner.dirs;
        let path = percent_decode(url_path.split(['?', '#']).next()?)?;
        let named = |dir: PathBuf, name: &str| safe_name(name).then(|| dir.join(name));
        let file = if let Some(rel) = path.strip_prefix("/data/") {
            safe_join(&dirs.data, rel)?
        } else if let Some(name) = path.strip_prefix("/user/library/") {
            named(dirs.user.join("library"), name)?
        } else if let Some(name) = path.strip_prefix("/user/thumbs/") {
            named(dirs.user.join("thumbs"), name)?
        } else if let Some(name) = path.strip_prefix("/cache/online/thumbs/") {
            self.thumb_of(name.strip_suffix(".jpg")?)?
        } else {
            let (sub, name) = path.strip_prefix("/cache/online/")?.split_once('/')?;
            if !matches!(sub, "full" | "artist") {
                return None;
            }
            named(self.online_dir(sub), name)?
        };
        file.is_file().then_some(file)
    }

    // Feeds

    fn emit_feeds(&self) {
        let (media, lyrics, weather) = {
            let f = self.inner.feeds.lock();
            (f.media.clone(), f.lyrics.clone(), f.weather.clone())
        };
        for (event, v) in [("media", media), ("lyrics", lyrics), ("weather", weather)] {
            if !v.is_null() {
                self.inner.host.emit(event, v);
            }
        }
    }

    /// The host reports what is playing. Adds the artist's picture and looks up the lyrics.
    pub fn media(&self, mut media: Value) {
        let text = |k: &str| media[k].as_str().unwrap_or("").trim().to_string();
        let (artist, title, album) = (text("artist"), text("title"), text("album"));
        let duration = media["durationMs"].as_i64().unwrap_or(0) / 1000;
        let track = if title.is_empty() { String::new() } else { format!("{artist}\n{title}") };
        let (changed, cleared) = {
            let mut f = self.inner.feeds.lock();
            let changed = f.track != track;
            let cleared = changed && !f.lyrics.is_null();
            if changed {
                f.track = track.clone();
                f.artist_image.clear();
                f.lyrics = Value::Null;
            }
            if media.is_object() {
                media["artistImage"] = json!(f.artist_image);
            }
            f.media = media.clone();
            (changed, cleared)
        };
        self.inner.host.emit("media", media);
        if cleared {
            self.inner.host.emit("lyrics", json!({"synced": [], "plain": ""}));
        }
        if !changed || track.is_empty() || artist.is_empty() {
            return;
        }
        let app = self.clone();
        std::thread::spawn(move || {
            if app.prefs().media.lyrics {
                if let Some(lyrics) = app.lyrics(&artist, &title, &album, duration) {
                    let mut f = app.inner.feeds.lock();
                    if f.track == track {
                        f.lyrics = lyrics.clone();
                        drop(f);
                        app.inner.host.emit("lyrics", lyrics);
                    }
                }
            }
            if let Some(url) = app.artist_image(&artist) {
                let mut f = app.inner.feeds.lock();
                if f.track == track && f.media.is_object() {
                    f.artist_image = url.clone();
                    f.media["artistImage"] = json!(url);
                    let media = f.media.clone();
                    drop(f);
                    app.inner.host.emit("media", media);
                }
            }
        });
    }

    fn lyrics(&self, artist: &str, title: &str, album: &str, duration: i64) -> Option<Value> {
        let file = self.inner.dirs.cache.join("lyrics").join(format!("{}.json", util::fnv(&format!("{artist}\n{title}\n{duration}"))));
        if let Some(saved) = std::fs::read(&file).ok().and_then(|b| serde_json::from_slice::<Value>(&b).ok()) {
            return Some(saved).filter(|v| !v.is_null());
        }
        let host = &self.inner.host;
        let exact = host.fetch(&feeds::lyrics_get_url(artist, title, album, duration), &[]).ok().and_then(|b| feeds::parse_lyrics(&b, duration));
        let found = match exact {
            Some(v) => Some(v),
            // An error here is "offline", not "no lyrics": nothing is remembered.
            None => feeds::parse_lyrics(&host.fetch(&feeds::lyrics_search_url(artist, title), &[]).ok()?, duration),
        };
        let _ = write_atomic(&file, found.clone().unwrap_or_default().to_string().as_bytes());
        found
    }

    fn artist_image(&self, artist: &str) -> Option<String> {
        let stem = util::fnv(&util::fold(artist));
        let dir = self.online_dir("artist");
        let path = dir.join(format!("{stem}.jpg"));
        if !path.is_file() {
            let body = self.inner.host.fetch(&feeds::artist_url(artist), &[]).ok()?;
            let url = feeds::parse_artist(&body, artist)?;
            self.fetch_media(&url, &dir, &stem, Some("jpg")).ok()?;
        }
        Some(format!("/cache/online/artist/{stem}.jpg"))
    }

    // Schedule

    /// The host calls this once a second.
    pub fn tick(&self) {
        let now = now_ms();
        self.playlist_tick(now);
        self.weather_tick(now);
    }

    fn playlist_tick(&self, now: u64) {
        let _serial = self.inner.serial.lock();
        let offset = self.inner.feeds.lock().utc_offset.unwrap_or(7 * 3600);
        let next = {
            let mut s = self.inner.state.lock();
            let State { config, play, .. } = &mut *s;
            let list = &config.prefs.playlist;
            let current = &config.look.wallpaper.item;
            match list.mode {
                PlaylistMode::Off => {
                    *play = Play::default();
                    None
                }
                PlaylistMode::Interval => {
                    play.daypart = None;
                    if play.since == 0 {
                        play.since = now;
                    }
                    if list.items.is_empty() || now.saturating_sub(play.since) < u64::from(list.minutes) * 60_000 {
                        None
                    } else {
                        play.since = now;
                        next_item(&list.items, current, list.shuffle, &mut play.bag, now.wrapping_mul(0x9e37_79b9_7f4a_7c15))
                    }
                }
                PlaylistMode::Daypart => {
                    // shortcut: without a weather reading the clock is taken to be Vietnam's (UTC+7).
                    let local = (now / 1000).saturating_add_signed(offset);
                    let part = daypart(local / 3600 % 24);
                    let d = &list.dayparts;
                    let item = [&d.morning, &d.noon, &d.evening, &d.night][part];
                    (play.daypart.replace(part) != Some(part) && !item.is_empty()).then(|| item.clone())
                }
            }
        };
        let Some(item) = next else { return };
        let current = self.inner.state.lock().config.clone();
        if self.find(&item).is_err() {
            return;
        }
        let mut new = current.clone();
        new.look.wallpaper.item = item;
        new.look.wallpaper.params.clear();
        self.sync_palette(&current.look, &mut new.look);
        // Not the user's own action, so it stays out of undo.
        let _ = self.commit(History::Skip, |_| Ok(new));
    }

    fn weather_tick(&self, now: u64) {
        let (place, wanted) = {
            let s = self.inner.state.lock();
            let w = &s.config.look.widgets;
            let shown = w.enabled && w.layers.iter().any(|l| !l.hidden && matches!(l.kind.as_str(), "weather" | "forecast"));
            (s.config.prefs.weather.clone(), shown)
        };
        let key = format!("{:.4},{:.4},{},{}", place.lat, place.lon, place.fahrenheit, place.city);
        {
            let mut f = self.inner.feeds.lock();
            if !(wanted || f.weather_asked) || f.weather_busy || (f.weather_key == key && now < f.weather_next) {
                return;
            }
            if f.weather_key != key {
                // Another city's numbers must not pass for this one.
                f.weather = Value::Null;
            }
            (f.weather_busy, f.weather_key) = (true, key.clone());
        }
        let app = self.clone();
        std::thread::spawn(move || {
            let url = weather::forecast_url(place.lat, place.lon, place.fahrenheit);
            let got = app.inner.host.fetch(&url, &[]).ok().and_then(|b| weather::parse_forecast(&place.city, &b));
            let (payload, offset) = {
                let mut f = app.inner.feeds.lock();
                f.weather_busy = false;
                if f.weather_key != key {
                    return;
                }
                match got {
                    Some((mut data, offset)) => {
                        data["stale"] = json!(false);
                        (f.weather, f.utc_offset, f.weather_next) = (data.clone(), Some(offset), now + WEATHER_EVERY);
                        (data, Some(offset))
                    }
                    None => {
                        f.weather_next = now + WEATHER_RETRY;
                        if !f.weather.is_object() {
                            return;
                        }
                        f.weather["stale"] = json!(true);
                        (f.weather.clone(), None)
                    }
                }
            };
            if let Some(offset) = offset {
                let saved = json!({"key": key, "at": now, "offset": offset, "data": payload});
                let _ = write_atomic(&app.inner.dirs.cache.join("weather.json"), saved.to_string().as_bytes());
            }
            app.inner.host.emit("weather", payload);
        });
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shuffle_deals_every_item_before_repeating() {
        let items: Vec<String> = ["a", "b", "c", "d"].map(String::from).into();
        let (mut bag, mut current) = (Vec::new(), "a".to_string());
        for round in 0..5u64 {
            let mut seen = Vec::new();
            for n in 0..4 {
                let next = next_item(&items, &current, true, &mut bag, round * 7919 + n + 12345).unwrap();
                assert_ne!(next, current);
                current.clone_from(&next);
                seen.push(next);
            }
            seen.sort();
            assert_eq!(seen, items);
        }
        assert_eq!(next_item(&items, "d", false, &mut bag, 0).unwrap(), "a");
        assert_eq!(next_item(&[], "", false, &mut bag, 0), None);
        assert_eq!([4, 5, 11, 17, 21].map(daypart), [3, 0, 1, 2, 3]);
    }

    #[test]
    fn pointers() {
        let c = Config::default();
        let p = |ptr: &str, v: Value| patched(&c, &[(ptr.into(), v)]);
        assert_eq!(p("/look/taskbar/height", json!(50)).unwrap().look.taskbar.height, 50.0);
        assert_eq!(p("/look/wallpaper/params/speed", json!(2)).unwrap().look.wallpaper.params["speed"], 2.0);
        assert_eq!(p("/look/widgets/layers/-", json!({"id": "a"})).unwrap().look.widgets.layers.len(), 1);
        for (ptr, v) in [("/look/taskbar/shape", json!("blob")), ("/look/taskbar/heigth", json!(1)), ("/theme/x", json!(1)), ("/look", json!({}))] {
            assert!(p(ptr, v).is_err(), "{ptr}");
        }
        assert_eq!(percent_decode("a%20%C4%91").as_deref(), Some("a đ"));
        assert_eq!(percent_decode("%2"), None);
    }
}
