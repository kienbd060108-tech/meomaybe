//! A picture for what a browser plays. YouTube mostly hands one to Windows; TikTok and some pages only their little icon.
use mm_core::Host;
use mm_win::browser::{playing, Video};
use serde_json::Value;

fn browser(app: &str) -> bool {
    let a = app.to_lowercase();
    ["chrome", "msedge", "edge", "firefox", "coccoc", "cốc", "brave", "opera", "vivaldi", "308046b0af4a39cb"].iter().any(|b| a.contains(b))
}

/// Pixels of the shorter side of a PNG; other pictures are taken as good.
fn side(b: &[u8]) -> u32 {
    let n = |at: usize| b.get(at..at + 4).map_or(0, |v| u32::from_be_bytes([v[0], v[1], v[2], v[3]]));
    if b.starts_with(&[0x89, b'P', b'N', b'G']) { n(16).min(n(20)) } else { u32::MAX }
}

/// Whether to look for a better one than Windows gave.
pub fn wanted(app: &str, cover: Option<&[u8]>) -> bool { browser(app) && cover.is_none_or(|c| side(c) < 120) }

pub fn find(host: &dyn Host, title: &str) -> Option<Vec<u8>> {
    let get = |url: &str| host.fetch(url, &[]).ok().filter(|b| b.len() > 1500 && (b.starts_with(&[0xFF, 0xD8, 0xFF]) || b.starts_with(b"\x89PNG") || b.starts_with(b"RIFF")));
    match playing(title)? {
        // The big one does not exist for every video.
        Video::YouTube(id) => get(&format!("https://i.ytimg.com/vi/{id}/maxresdefault.jpg")).or_else(|| get(&format!("https://i.ytimg.com/vi/{id}/hqdefault.jpg"))),
        Video::TikTok(url) => {
            let v: Value = serde_json::from_slice(&host.fetch(&format!("https://www.tiktok.com/oembed?url={url}"), &[]).ok()?).ok()?;
            let t = v["thumbnail_url"].as_str().filter(|t| t.starts_with("https://"))?;
            get(t)
        }
    }
}
