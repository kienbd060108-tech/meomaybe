//! Asks Windows once for everything the dock and the control panel show, changes nothing. Run on Windows or in Wine.
#[cfg(windows)]
fn main() {
    let dir = std::env::temp_dir().join("mm-lumen-probe");
    let c = mm_lumen::Controls::new(&dir).unwrap();
    println!("controls {:?}", c.read(false).map(|v| v.to_string()));
    println!("bad volume {:?}", c.set(serde_json::json!({"kind": "volume"}), 900.0).is_err());
    println!("apps {}", mm_lumen::apps().as_array().map_or(0, |a| a.len()));
    let exe = format!("{}\\explorer.exe", std::env::var("WINDIR").unwrap());
    for t in [exe.as_str(), "shell:RecycleBinFolder", "C:\\khong-co.exe", "\\\\may\\o\\a.exe", "cmd /c calc"] { println!("icon {t} {:?}", mm_lumen::icon_png(t).map(|b| b.len())); }
    println!("refused {:?}", ["\\\\may\\a.exe", "https://a", "calc.exe", "C:\\x\" & calc"].map(|t| mm_lumen::act(t, "open").is_err()));
}
#[cfg(not(windows))]
fn main() {}
