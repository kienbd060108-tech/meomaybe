//! Smoke test of the service modules on a real (or Wine) desktop:
//! `services_probe` runs every check and exits non-zero when one fails.

fn main() {
    #[cfg(windows)]
    probe::main();
}

#[cfg(windows)]
mod probe {
    use mm_core::model::{Glass as Look, GlassApp, GlassRules};
    use mm_win::{audio, glass, media, peripherals, secret, shell, stats, wallpaper};
    use std::process::{Child, Command};
    use std::sync::mpsc;
    use std::time::Duration;
    use windows::core::{w, HSTRING, PCWSTR};
    use windows::Win32::Foundation::{HWND, LPARAM, LRESULT, WPARAM};
    use windows::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows::Win32::UI::Input::KeyboardAndMouse::*;
    use windows::Win32::UI::WindowsAndMessaging::*;

    unsafe extern "system" fn proc_(h: HWND, m: u32, w: WPARAM, l: LPARAM) -> LRESULT {
        unsafe { DefWindowProcW(h, m, w, l) }
    }

    fn create(class: &str, title: &str, parent: Option<HWND>, style: WINDOW_STYLE, at: [i32; 4]) -> HWND {
        unsafe {
            let instance = GetModuleHandleW(None).unwrap();
            let class = HSTRING::from(class);
            let wc = WNDCLASSW {
                lpfnWndProc: Some(proc_),
                hInstance: instance.into(),
                lpszClassName: PCWSTR(class.as_ptr()),
                ..Default::default()
            };
            RegisterClassW(&wc);
            CreateWindowExW(
                Default::default(), &class, &HSTRING::from(title), style,
                at[0], at[1], at[2], at[3], parent, None, Some(instance.into()), None,
            )
            .unwrap()
        }
    }

    fn pump() -> ! {
        let mut msg = MSG::default();
        loop {
            unsafe {
                let _ = GetMessageW(&mut msg, None, 0, 0);
                DispatchMessageW(&msg);
            }
        }
    }

    fn sleep(ms: u64) {
        std::thread::sleep(Duration::from_millis(ms));
    }

    fn me(args: &[&str]) -> Child {
        Command::new(std::env::current_exe().unwrap()).args(args).spawn().unwrap()
    }

    fn find(class: PCWSTR, title: PCWSTR) -> Option<HWND> {
        for _ in 0..50 {
            if let Ok(h) = unsafe { FindWindowW(class, title) } {
                return Some(h);
            }
            sleep(100);
        }
        None
    }

    /// (layered, alpha)
    fn look_of(h: HWND) -> (bool, u8) {
        unsafe {
            let layered = GetWindowLongPtrW(h, GWL_EXSTYLE) as u32 & WS_EX_LAYERED.0 != 0;
            let mut alpha = 255;
            let _ = GetLayeredWindowAttributes(h, None, Some(&mut alpha), None);
            (layered, if layered { alpha } else { 255 })
        }
    }

    static mut FAILED: u32 = 0;

    fn check(name: &str, ok: bool, detail: impl std::fmt::Debug) {
        println!("{} {name}: {detail:?}", if ok { "ok  " } else { "FAIL" });
        if !ok {
            unsafe { FAILED += 1 };
        }
    }

    fn rules() -> (Look, GlassRules) {
        let app = GlassApp { exe: "services_probe.exe".into(), ..GlassApp::default() };
        (Look { enabled: true, focus: 0.6, idle: 0.6 }, GlassRules { apps: vec![app], ..GlassRules::default() })
    }

    pub fn main() {
        let args: Vec<String> = std::env::args().skip(1).collect();
        match args.first().map(String::as_str) {
            Some("window") => {
                create("mm.probe", "probe target", None, WS_OVERLAPPEDWINDOW | WS_VISIBLE, [50, 50, 400, 300]);
                pump();
            }
            Some("hold") => {
                let g = glass::Glass::new(args[1].clone().into(), |v| println!("glass: {v}"));
                let (look, r) = rules();
                g.apply(&look, &r);
                loop {
                    sleep(1000);
                }
            }
            Some("desktop") => {
                let top = WS_POPUP | WS_VISIBLE;
                // Created bottom-up: the WorkerW that hosts wallpapers ends up right below the one with the icons.
                create("Progman", "Program Manager", None, top, [0, 0, 800, 600]);
                create("WorkerW", "behind", None, top, [0, 0, 800, 600]);
                let icons = create("WorkerW", "icons", None, top, [0, 0, 800, 600]);
                create("SHELLDLL_DefView", "", Some(icons), WS_CHILD | WS_VISIBLE, [0, 0, 800, 600]);
                pump();
            }
            _ => run(),
        }
    }

    fn run() {
        let os = shell::os_check();
        check("os_check", os.is_ok(), &os);

        let secret_text = "khóa bí mật".as_bytes();
        let sealed = secret::protect(secret_text);
        let back = sealed.as_ref().map_err(Clone::clone).and_then(|s| secret::unprotect(s));
        check("dpapi round trip", back.as_deref() == Ok(secret_text) && sealed.as_deref() != Ok(secret_text), back.is_ok());
        let bad = secret::unprotect(b"garbage");
        check("dpapi rejects garbage", bad.is_err(), bad);

        let mut s = stats::Sampler::new();
        sleep(500);
        let v = s.sample();
        check("stats", v["ramTotal"].as_u64().is_some_and(|n| n > 0) && v["cpuTemp"].is_null(), v.to_string());

        check("monitors", !shell::monitors().is_empty(), shell::monitors());
        check("pause state", true, shell::pause_state());
        check("webview2 / windhawk", true, (shell::webview2_version(), shell::windhawk().to_string()));
        check("autostart", shell::set_autostart(true).is_ok() && shell::autostart(), ());
        check("autostart off", shell::set_autostart(false).is_ok() && !shell::autostart() && shell::set_autostart(false).is_ok(), ());
        check("unknown tool", shell::open_tool("cmd").is_err(), ());
        check("peripherals", true, peripherals::list());

        let (tx, rx) = mpsc::channel();
        let w = peripherals::watch(move |p| drop(tx.send(p.clone())));
        check("peripherals watch", rx.recv_timeout(Duration::from_secs(5)).is_ok(), ());
        drop(w);

        match audio::Loopback::start(|_, _, _| {}) {
            Ok(a) => {
                sleep(500);
                drop(a);
                check("audio", true, "started and stopped");
            }
            Err(e) => check("audio absent", true, e),
        }
        let m = media::watch(|n| println!("media: {} {}", n.active, n.title));
        sleep(500);
        check("media control without player", media::play_pause().is_err(), media::play_pause());
        drop(m);
        check("media watch stops", true, ());

        glass_checks();
        wallpaper_checks();

        let failed = unsafe { FAILED };
        println!("{failed} failed");
        std::process::exit(failed.min(1) as i32);
    }

    fn glass_checks() {
        let mut target = me(&["window"]);
        let Some(h) = find(w!("mm.probe"), w!("probe target")) else {
            let _ = target.kill();
            let _ = target.wait();
            return check("target window", false, ());
        };
        sleep(300);
        let journal = std::env::temp_dir().join("mm-probe-glass.json");
        let _ = std::fs::remove_file(&journal);
        let before = look_of(h);

        let g = glass::Glass::new(journal.clone(), |v| println!("glass: {v}"));
        let list = g.windows();
        let item = list.as_array().and_then(|a| a.iter().find(|w| w["title"] == "probe target")).cloned();
        check("windows list", item.as_ref().is_some_and(|w| w["exe"] == "services_probe.exe" && w["protection"] == "free"), &item);

        let (look, r) = rules();
        g.apply(&look, &r);
        sleep(800);
        check("glass applied", look_of(h) == (true, 153), look_of(h));
        check("journal written", journal.exists(), &journal);
        g.restore();
        check("glass restored", look_of(h) == before && !journal.exists(), look_of(h));
        g.apply(&look, &r);
        sleep(800);
        drop(g);
        check("restored on drop", look_of(h) == before, look_of(h));

        let mut hold = me(&["hold", &journal.display().to_string()]);
        for _ in 0..50 {
            sleep(100);
            if look_of(h) == (true, 153) {
                break;
            }
        }
        let _ = hold.kill();
        let _ = hold.wait();
        check("left glassy by a killed process", look_of(h) == (true, 153) && journal.exists(), look_of(h));
        let left = glass::restore_journal(&journal);
        check("journal restore", left == 0 && look_of(h) == before && !journal.exists(), look_of(h));

        // The crosshair: click on the target from another thread.
        let g = glass::Glass::new(journal.clone(), |_| {});
        unsafe {
            let _ = SetForegroundWindow(h);
        }
        let click = std::thread::spawn(|| unsafe {
            sleep(700);
            let _ = SetCursorPos(200, 200);
            let button = |flags| INPUT {
                r#type: INPUT_MOUSE,
                Anonymous: INPUT_0 { mi: MOUSEINPUT { dwFlags: flags, ..Default::default() } },
            };
            SendInput(&[button(MOUSEEVENTF_LEFTDOWN), button(MOUSEEVENTF_LEFTUP)], size_of::<INPUT>() as i32);
        });
        let picked = g.pick();
        let _ = click.join();
        check("pick", picked["title"] == "probe target", picked.to_string());

        let _ = target.kill();
        let _ = target.wait();
    }

    fn wallpaper_checks() {
        let none = wallpaper::attach(0, [0, 0, 10, 10]);
        check("attach to nothing", none.is_err(), none);
        let mut desktop = me(&["desktop"]);
        let behind = find(w!("WorkerW"), w!("behind"));
        sleep(500);
        let scene = create("mm.scene", "scene", None, WS_POPUP, [0, 0, 100, 100]);
        let id = scene.0 as isize;
        let done = wallpaper::attach(id, [0, 0, 800, 600]);
        let parent = unsafe { GetAncestor(scene, GA_PARENT) };
        check("attach behind the icons", done.is_ok() && Some(parent) == behind, (done, parent, behind));

        let (tx, rx) = mpsc::channel();
        let pointer = wallpaper::watch_pointer(move |p| {
            let _ = tx.send(p);
        });
        sleep(100);
        unsafe {
            let _ = SetCursorPos(300, 310);
        }
        let got: Vec<_> = std::iter::from_fn(|| rx.recv_timeout(Duration::from_millis(400)).ok()).take(5).collect();
        check("pointer over the desktop", got.iter().any(|p| (p.x, p.y) == (300, 310)), &got);
        drop(pointer);

        // The desktop dies, as when explorer crashes, and a new one appears.
        let (tx, rx) = mpsc::channel();
        let keeper = wallpaper::watch(move |e| {
            let _ = tx.send(e);
        });
        let _ = desktop.kill();
        let _ = desktop.wait();
        sleep(300);
        let mut desktop = me(&["desktop"]);
        // Like a UI thread, keep answering messages meanwhile.
        let event = (0..400).find_map(|_| {
            let mut msg = MSG::default();
            while unsafe { PeekMessageW(&mut msg, None, 0, 0, PM_REMOVE) }.as_bool() {
                unsafe { DispatchMessageW(&msg) };
            }
            rx.recv_timeout(Duration::from_millis(20)).ok()
        });
        check("desktop rebuilt", matches!(event, Some(wallpaper::Event::Lost(x) | wallpaper::Event::Reattached(x)) if x == id), event);
        drop(keeper);

        let scene = create("mm.scene", "scene 2", None, WS_POPUP, [0, 0, 100, 100]);
        let id = scene.0 as isize;
        let _ = find(w!("WorkerW"), w!("behind"));
        sleep(500);
        let again = wallpaper::attach(id, [0, 0, 800, 600]);
        check("attach to the new desktop", again.is_ok(), again);
        wallpaper::detach(id);
        check("detach", unsafe { GetAncestor(scene, GA_PARENT) } == unsafe { GetDesktopWindow() }, ());
        let _ = desktop.kill();
        let _ = desktop.wait();
    }
}
