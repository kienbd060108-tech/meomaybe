#![cfg_attr(windows, windows_subsystem = "windows")]
#[cfg(windows)]
mod art;
mod files;
mod link;
mod os;
mod shell;
mod start;

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let has = |f: &str| args.iter().any(|a| a == f);
    if let Err(why) = os::os_check() {
        os::message_box(&why);
        return;
    }
    #[cfg(windows)]
    {
        if let Some(i) = args.iter().position(|a| a == "--guard") {
            std::process::exit(args.get(i + 1).and_then(|p| p.parse().ok()).map_or(2, mm_win::guard::run));
        }
        if has("--restore") { std::process::exit(mm_win::guard::restore_all(has("--update"))) }
        if has("--self-test") { println!("{}", mm_win::guard::self_test()); return }
    }
    // A `webview2` folder next to the program (Microsoft's fixed-version runtime) wins over the one Windows has.
    if let Some(own) = std::env::current_exe().ok().and_then(|p| Some(p.parent()?.join("webview2"))).filter(|p| p.is_dir()) {
        std::env::set_var("WEBVIEW2_BROWSER_EXECUTABLE_FOLDER", own);
    } else if os::webview2_version().is_none() {
        os::message_box("Máy này chưa có Microsoft Edge WebView2, phần Windows dùng để hiển thị giao diện meomaybe.\n\nHãy chạy Windows Update rồi mở lại. Hoặc chép thư mục \"webview2\" (bản Fixed Version của Microsoft) vào cạnh meomaybe.exe.");
        return;
    }
    shell::run(has("--background"));
}
