//! The address in a browser's address bar, for the picture of the video that is playing. Only read when Windows itself says
//! that this browser plays something without a usable picture, and only YouTube and TikTok addresses leave this file.
use crate::shell::{class_name, top_windows};
use windows::core::Interface;
use windows::Win32::System::Com::*;
use windows::Win32::System::Variant::VARIANT;
use windows::Win32::UI::Accessibility::*;
use windows::Win32::UI::WindowsAndMessaging::GetWindowTextW;

#[derive(Debug, PartialEq)]
pub enum Video {
    YouTube(String),
    /// The whole address, which TikTok's own picture service asks for.
    TikTok(String),
}

/// The video an address points to.
pub fn video(url: &str) -> Option<Video> {
    let u = url.trim().trim_start_matches("https://").trim_start_matches("http://").trim_start_matches("www.").trim_start_matches("m.");
    let id = |s: &str| {
        let id: String = s.chars().take_while(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_')).collect();
        (id.len() == 11).then_some(Video::YouTube(id))
    };
    if let Some(p) = u.strip_prefix("youtu.be/") {
        return id(p);
    }
    if let Some(p) = u.strip_prefix("youtube.com/").or_else(|| u.strip_prefix("music.youtube.com/")) {
        if let Some(p) = p.strip_prefix("shorts/").or_else(|| p.strip_prefix("live/")) {
            return id(p);
        }
        return p.split(['?', '&']).find_map(|q| q.strip_prefix("v=")).and_then(id);
    }
    let p = u.strip_prefix("tiktok.com/@")?;
    let (who, rest) = p.split_once("/video/")?;
    let n: String = rest.chars().take_while(char::is_ascii_digit).collect();
    (n.len() > 8 && !who.is_empty() && who.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-'))).then(|| Video::TikTok(format!("https://www.tiktok.com/@{who}/video/{n}")))
}

/// Looks at the browser windows, the one with `title` in its caption first.
pub fn playing(title: &str) -> Option<Video> {
    let caption = |h| {
        let mut b = [0u16; 512];
        let n = unsafe { GetWindowTextW(h, &mut b) }.max(0) as usize;
        String::from_utf16_lossy(&b[..n])
    };
    let mut all: Vec<_> = top_windows().into_iter().filter(|h| matches!(class_name(*h).as_str(), "Chrome_WidgetWin_1" | "MozillaWindowClass")).map(|h| (h, caption(h))).filter(|w| !w.1.is_empty()).collect();
    all.sort_by_key(|w| title.is_empty() || !w.1.contains(title));
    unsafe {
        let com = CoInitializeEx(None, COINIT_MULTITHREADED).is_ok();
        let found = (|| {
            let ui: IUIAutomation = CoCreateInstance(&CUIAutomation, None, CLSCTX_INPROC_SERVER).ok()?;
            let edit = ui.CreatePropertyCondition(UIA_ControlTypePropertyId, &VARIANT::from(UIA_EditControlTypeId.0)).ok()?;
            all.iter().take(6).find_map(|(h, _)| {
                let bar = ui.ElementFromHandle(*h).ok()?.FindFirst(TreeScope_Descendants, &edit).ok()?;
                let value: IUIAutomationValuePattern = bar.GetCurrentPattern(UIA_ValuePatternId).ok()?.cast().ok()?;
                video(&value.CurrentValue().ok()?.to_string())
            })
        })();
        if com {
            CoUninitialize();
        }
        found
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn addresses() {
        let yt = |s: &str| Some(Video::YouTube(s.into()));
        assert_eq!(video("youtube.com/watch?v=dQw4w9WgXcQ&t=3s"), yt("dQw4w9WgXcQ"));
        assert_eq!(video("https://www.youtube.com/watch?list=x&v=dQw4w9WgXcQ"), yt("dQw4w9WgXcQ"));
        assert_eq!(video("https://youtu.be/dQw4w9WgXcQ?si=1"), yt("dQw4w9WgXcQ"));
        assert_eq!(video("youtube.com/shorts/dQw4w9WgXcQ"), yt("dQw4w9WgXcQ"));
        assert_eq!(video("https://www.tiktok.com/@a.b_1/video/7300000000000000001?is=1"), Some(Video::TikTok("https://www.tiktok.com/@a.b_1/video/7300000000000000001".into())));
        for u in ["", "youtube.com", "youtube.com/watch?v=short", "bank.example/watch?v=dQw4w9WgXcQ", "tiktok.com/foryou", "tiktok.com/@a/video/12"] {
            assert_eq!(video(u), None, "{u}");
        }
    }
}
