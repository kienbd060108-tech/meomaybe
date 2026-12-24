//! Volume of each program, and the brightness of the monitors that answer over their cable (DDC/CI).
use crate::shell::processes;
use serde_json::{json, Value};
use std::collections::BTreeMap;
use windows::core::Interface;
use windows::Win32::Devices::Display::*;
use windows::Win32::Foundation::*;
use windows::Win32::Graphics::Gdi::HMONITOR;
use windows::Win32::Media::Audio::*;
use windows::Win32::System::Com::*;

/// Runs `f` with COM on a thread of its own, whatever the caller's thread is.
fn apart<T: Send>(f: impl FnOnce() -> T + Send) -> T {
    std::thread::scope(|s| {
        s.spawn(|| {
            let com = unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) }.is_ok();
            let r = f();
            if com {
                unsafe { CoUninitialize() };
            }
            r
        })
        .join()
        .unwrap_or_else(|p| std::panic::resume_unwind(p))
    })
}

/// Every sound session of the default speakers with the program it belongs to.
fn sessions() -> windows::core::Result<Vec<(String, ISimpleAudioVolume, bool)>> {
    unsafe {
        let all: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
        let manager: IAudioSessionManager2 = all.GetDefaultAudioEndpoint(eRender, eMultimedia)?.Activate(CLSCTX_ALL, None)?;
        let list = manager.GetSessionEnumerator()?;
        let known = processes();
        let mut out = vec![];
        for i in 0..list.GetCount()? {
            let Ok(s) = list.GetSession(i).and_then(|s| s.cast::<IAudioSessionControl2>()) else { continue };
            // S_OK (0) marks the system sounds.
            let exe = if s.IsSystemSoundsSession() == S_OK { "system".to_string() } else {
                match s.GetProcessId().ok().and_then(|p| known.get(&p)) { Some(p) => p.exe.clone(), None => continue }
            };
            out.push((exe, s.cast::<ISimpleAudioVolume>()?, s.GetState()? == AudioSessionStateActive));
        }
        Ok(out)
    }
}

fn title(exe: &str) -> String {
    match exe {
        "system" => "Âm thanh hệ thống".into(),
        "msedge.exe" => "Edge".into(),
        "msedgewebview2.exe" => "Nhạc YouTube của meomaybe".into(),
        _ => {
            let n = exe.trim_end_matches(".exe");
            n.chars().next().map(|c| c.to_uppercase().chain(n.chars().skip(1)).collect()).unwrap_or_default()
        }
    }
}

/// `[{id, name, volume, muted, playing}]`, one per program, those that sound now first.
pub fn read() -> Value {
    let mut by: BTreeMap<String, (f32, bool, bool)> = BTreeMap::new();
    for (exe, v, active) in apart(|| sessions().map(|l| l.into_iter().map(|(e, v, a)| unsafe { (e, (v.GetMasterVolume().unwrap_or(1.0), v.GetMute().is_ok_and(|m| m.as_bool())), a) }).collect::<Vec<_>>())).unwrap_or_default() {
        let e = by.entry(exe).or_insert((0.0, true, false));
        *e = (e.0.max(v.0), e.1 && v.1, e.2 || active);
    }
    let mut list: Vec<_> = by.into_iter().collect();
    list.sort_by_key(|(e, v)| (!v.2, e == "system"));
    list.into_iter().take(12).map(|(e, v)| json!({"id": e, "name": title(&e), "volume": (v.0 * 100.0).round(), "muted": v.1, "playing": v.2})).collect()
}

/// Volume 0..100, or mute, of every session of one program.
pub fn set(exe: &str, volume: Option<f32>, mute: Option<bool>) -> Result<(), String> {
    let hit = apart(|| {
        let mut hit = false;
        for (_, v, _) in sessions().unwrap_or_default().into_iter().filter(|s| s.0 == exe) {
            unsafe {
                hit |= volume.is_none_or(|x| v.SetMasterVolume((x / 100.0).clamp(0.0, 1.0), std::ptr::null()).is_ok());
                hit |= mute.is_none_or(|m| v.SetMute(m, std::ptr::null()).is_ok());
            }
        }
        hit
    });
    if hit { Ok(()) } else { Err("Ứng dụng này không còn phát âm thanh.".into()) }
}

fn screens(mut f: impl FnMut(&PHYSICAL_MONITOR, &str)) {
    for m in crate::shell::monitors() {
        let at = POINT { x: (m.rect[0] + m.rect[2]) / 2, y: (m.rect[1] + m.rect[3]) / 2 };
        unsafe {
            let h: HMONITOR = windows::Win32::Graphics::Gdi::MonitorFromPoint(at, windows::Win32::Graphics::Gdi::MONITOR_DEFAULTTONEAREST);
            let mut n = 0;
            if GetNumberOfPhysicalMonitorsFromHMONITOR(h, &mut n).is_err() || n == 0 {
                continue;
            }
            let mut list = vec![PHYSICAL_MONITOR::default(); n as usize];
            if GetPhysicalMonitorsFromHMONITOR(h, &mut list).is_ok() {
                f(&list[0], &m.name);
                let _ = DestroyPhysicalMonitors(&list);
            }
        }
    }
}

/// `[{id, name, value}]`, only monitors that answer. Takes up to a second.
pub fn lights() -> Value {
    let mut out = vec![];
    screens(|p, name| unsafe {
        let (mut lo, mut now, mut hi) = (0, 0, 0);
        if GetMonitorBrightness(p.hPhysicalMonitor, &mut lo, &mut now, &mut hi) != 0 && hi > lo {
            out.push(json!({"id": name, "name": format!("Độ sáng {}", if out.is_empty() { "màn hình".to_string() } else { format!("màn {}", out.len() + 1) }), "value": ((now - lo) * 100 / (hi - lo))}));
        }
    });
    json!(out)
}

pub fn light(id: &str, value: f32) -> Result<(), String> {
    let mut done = false;
    screens(|p, name| unsafe {
        let (mut lo, mut now, mut hi) = (0, 0, 0);
        if name == id && GetMonitorBrightness(p.hPhysicalMonitor, &mut lo, &mut now, &mut hi) != 0 {
            done = SetMonitorBrightness(p.hPhysicalMonitor, lo + ((hi - lo) as f32 * value.clamp(0.0, 100.0) / 100.0).round() as u32) != 0;
        }
    });
    if done { Ok(()) } else { Err("Màn hình này không cho chỉnh độ sáng qua dây.".into()) }
}
