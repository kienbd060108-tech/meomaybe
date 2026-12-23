//! `config.json`: atomic, debounced on one worker thread, with rotating backups.
use crate::model::{Config, CONFIG_VERSION};
use crate::util::{now_ms, stamp, write_atomic};
use crate::Host;
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::sync::mpsc::{channel, RecvTimeoutError, Sender};
use std::sync::Arc;
use std::time::{Duration, Instant, SystemTime};

const DEBOUNCE: Duration = Duration::from_millis(300);
/// A slider dragged for a long time must still reach the disk.
const MAX_WAIT: Duration = Duration::from_secs(2);
const KEEP: usize = 10;
const EVERY: Duration = Duration::from_secs(600);

fn config_path(user: &Path) -> PathBuf {
    user.join("config.json")
}

fn backup_dir(user: &Path) -> PathBuf {
    user.join("backups")
}

/// Accepts any config; fields it does not know are dropped, missing ones get defaults.
pub fn parse(bytes: &[u8]) -> Option<(Config, u32)> {
    let value: Value = serde_json::from_slice(bytes).ok()?;
    let version = u32::try_from(value.get("version")?.as_u64()?).ok()?;
    let mut config: Config = serde_json::from_value(value).ok()?;
    crate::sanitize::look(&mut config.look);
    crate::sanitize::prefs(&mut config.prefs);
    Some((config, version))
}

/// Backup file names, newest first.
fn backup_names(user: &Path) -> Vec<String> {
    let mut names: Vec<String> = std::fs::read_dir(backup_dir(user))
        .into_iter()
        .flatten()
        .filter_map(|e| e.ok()?.file_name().into_string().ok())
        .filter(|n| n.starts_with("config-") && n.ends_with(".json"))
        .collect();
    names.sort_by(|a, b| b.cmp(a));
    names
}

pub fn list_backups(user: &Path) -> Value {
    backup_names(user)
        .into_iter()
        .map(|name| {
            let meta = std::fs::metadata(backup_dir(user).join(&name)).ok();
            let at = meta.as_ref().and_then(|m| m.modified().ok()).and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok());
            json!({"name": name, "at": at.map_or(0, |d| d.as_millis() as u64), "size": meta.map_or(0, |m| m.len())})
        })
        .collect()
}

pub fn read_backup(user: &Path, name: &str) -> Option<Config> {
    if !crate::paths::safe_name(name) || !backup_names(user).iter().any(|n| n == name) {
        return None;
    }
    parse(&std::fs::read(backup_dir(user).join(name)).ok()?).map(|c| c.0)
}

/// Copies the config on disk into the backups, unless it is unreadable (never back up garbage).
fn backup_now(user: &Path) {
    let Ok(bytes) = std::fs::read(config_path(user)) else { return };
    if parse(&bytes).is_none() {
        return;
    }
    let mut ms = now_ms();
    let mut path = backup_dir(user).join(format!("config-{}.json", stamp(ms)));
    while path.exists() {
        ms += 1;
        path = backup_dir(user).join(format!("config-{}.json", stamp(ms)));
    }
    if write_atomic(&path, &bytes).is_ok() {
        for old in backup_names(user).into_iter().skip(KEEP) {
            let _ = std::fs::remove_file(backup_dir(user).join(old));
        }
    }
}

fn newest_backup_age(user: &Path) -> Option<Duration> {
    let name = backup_names(user).into_iter().next()?;
    std::fs::metadata(backup_dir(user).join(name)).ok()?.modified().ok()?.elapsed().ok()
}

pub struct Loaded {
    pub config: Option<Config>,
    /// The file belongs to a newer meomaybe: never write over it.
    pub read_only: bool,
    pub notice: Option<(&'static str, &'static str)>,
}

pub fn load(user: &Path) -> Loaded {
    let mut out = Loaded { config: None, read_only: false, notice: None };
    let path = config_path(user);
    let bytes = match std::fs::read(&path) {
        Ok(b) => b,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound && backup_names(user).is_empty() => return out,
        Err(_) => Vec::new(),
    };
    // Check the version before the shape: a newer shape may not parse at all.
    let version = serde_json::from_slice::<Value>(&bytes).ok().and_then(|v| v["version"].as_u64());
    if version.is_some_and(|v| v > u64::from(CONFIG_VERSION)) {
        out.config = parse(&bytes).map(|c| c.0);
        out.read_only = true;
        out.notice = Some(("Cấu hình này do bản meomaybe mới hơn tạo ra. Mọi thay đổi lần này sẽ không được lưu; hãy cập nhật ứng dụng.", "warn"));
        return out;
    }
    if let Some((config, _)) = parse(&bytes) {
        out.config = Some(config);
        return out;
    }
    if !bytes.is_empty() {
        let _ = std::fs::rename(&path, user.join(format!("config-hong-{}.json", stamp(now_ms()))));
    }
    out.config = backup_names(user).iter().find_map(|n| read_backup(user, n));
    out.notice = Some(if out.config.is_some() {
        ("Tệp cấu hình bị hỏng nên đã khôi phục từ bản sao lưu gần nhất.", "warn")
    } else {
        ("Tệp cấu hình bị hỏng và không có bản sao lưu, nên meomaybe dùng thiết lập ban đầu.", "error")
    });
    out
}

enum Msg {
    Save(Box<Config>),
    Flush(Sender<()>),
    Backup(Sender<()>),
}

pub struct Writer {
    tx: Option<Sender<Msg>>,
    thread: Option<std::thread::JoinHandle<()>>,
}

impl Writer {
    pub fn new(user: PathBuf, host: Arc<dyn Host>) -> Writer {
        let (tx, rx) = channel::<Msg>();
        let thread = std::thread::spawn(move || {
            let mut pending: Option<(Box<Config>, Instant)> = None;
            let write = |config: &Config| {
                if newest_backup_age(&user).is_none_or(|age| age >= EVERY) {
                    backup_now(&user);
                }
                let saved = serde_json::to_vec_pretty(config).map_err(std::io::Error::other).and_then(|b| write_atomic(&config_path(&user), &b));
                if saved.is_err() {
                    host.emit("toast", json!({"text": "Không lưu được cấu hình. Hãy kiểm tra ổ đĩa còn chỗ và quyền ghi.", "kind": "error"}));
                }
            };
            loop {
                let msg = match &pending {
                    None => rx.recv().map_err(|_| RecvTimeoutError::Disconnected),
                    Some((_, since)) => rx.recv_timeout(DEBOUNCE.min(MAX_WAIT.saturating_sub(since.elapsed()))),
                };
                match msg {
                    Ok(Msg::Save(c)) => {
                        let since = pending.take().map_or_else(Instant::now, |p| p.1);
                        pending = Some((c, since));
                        if since.elapsed() < MAX_WAIT {
                            continue;
                        }
                    }
                    Ok(Msg::Flush(done)) => {
                        if let Some((c, _)) = pending.take() {
                            write(&c);
                        }
                        let _ = done.send(());
                        continue;
                    }
                    Ok(Msg::Backup(done)) => {
                        if let Some((c, _)) = pending.take() {
                            write(&c);
                        }
                        backup_now(&user);
                        let _ = done.send(());
                        continue;
                    }
                    Err(RecvTimeoutError::Timeout) => {}
                    Err(RecvTimeoutError::Disconnected) => {
                        if let Some((c, _)) = pending.take() {
                            write(&c);
                        }
                        break;
                    }
                }
                if let Some((c, _)) = pending.take() {
                    write(&c);
                }
            }
        });
        Writer { tx: Some(tx), thread: Some(thread) }
    }

    fn ask(&self, make: impl FnOnce(Sender<()>) -> Msg) {
        let (done, wait) = channel();
        if self.tx.as_ref().is_some_and(|tx| tx.send(make(done)).is_ok()) {
            let _ = wait.recv_timeout(Duration::from_secs(10));
        }
    }

    pub fn save(&self, config: Config) {
        if let Some(tx) = &self.tx {
            let _ = tx.send(Msg::Save(Box::new(config)));
        }
    }

    pub fn flush(&self) {
        self.ask(Msg::Flush);
    }

    /// Writes what is pending, then keeps a copy of it: called before import and restore.
    pub fn backup(&self) {
        self.ask(Msg::Backup);
    }
}

impl Drop for Writer {
    fn drop(&mut self) {
        self.tx.take();
        if let Some(t) = self.thread.take() {
            // The last owner may be a background job the writer itself is not waiting on.
            if t.thread().id() != std::thread::current().id() {
                let _ = t.join();
            }
        }
    }
}
