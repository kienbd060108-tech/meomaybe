//! Lyrics (LRCLIB) and artist pictures (Deezer): URLs and parsing.
use crate::lrc;
use crate::util::{fold, url_encode};
use serde_json::{json, Value};

pub fn lyrics_get_url(artist: &str, title: &str, album: &str, duration_s: i64) -> String {
    format!(
        "https://lrclib.net/api/get?artist_name={}&track_name={}&album_name={}&duration={duration_s}",
        url_encode(artist),
        url_encode(title),
        url_encode(album)
    )
}

pub fn lyrics_search_url(artist: &str, title: &str) -> String {
    format!("https://lrclib.net/api/search?artist_name={}&track_name={}", url_encode(artist), url_encode(title))
}

/// The `lyrics` payload from either endpoint; search results prefer a synced one of a similar length.
pub fn parse_lyrics(body: &[u8], duration_s: i64) -> Option<Value> {
    let v: Value = serde_json::from_slice(body).ok()?;
    let hit = match &v {
        Value::Array(list) => {
            let near = |r: &&Value| duration_s <= 0 || (r["duration"].as_f64().unwrap_or(0.0) - duration_s as f64).abs() <= 5.0;
            list.iter().filter(near).find(|r| r["syncedLyrics"].is_string()).or_else(|| list.iter().find(near))?
        }
        _ => &v,
    };
    let synced = hit["syncedLyrics"].as_str().map(lrc::parse).unwrap_or_default();
    let plain = hit["plainLyrics"].as_str().unwrap_or("");
    (!synced.is_empty() || !plain.is_empty()).then(|| json!({"synced": synced, "plain": plain}))
}

pub fn artist_url(artist: &str) -> String {
    format!("https://api.deezer.com/search/artist?q={}&limit=5", url_encode(artist))
}

/// Picture URL, only when the found artist really has that name.
pub fn parse_artist(body: &[u8], artist: &str) -> Option<String> {
    let v: Value = serde_json::from_slice(body).ok()?;
    let want = fold(artist);
    v["data"]
        .as_array()?
        .iter()
        .find(|a| a["name"].as_str().is_some_and(|n| fold(n) == want))?["picture_big"]
        .as_str()
        .map(str::to_string)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lyrics_and_artist() {
        let one = br#"{"syncedLyrics":"[00:01.00]a\n[00:02.00]b","plainLyrics":"a\nb"}"#;
        assert_eq!(parse_lyrics(one, 100).unwrap()["synced"][1]["t"], 2000);
        let many = br#"[{"duration":300,"syncedLyrics":"[00:01.00]far"},{"duration":101,"plainLyrics":"p"},{"duration":99,"syncedLyrics":"[00:01.00]near"}]"#;
        assert_eq!(parse_lyrics(many, 100).unwrap()["synced"][0]["text"], "near");
        assert!(parse_lyrics(br#"{"code":404}"#, 1).is_none());
        let d = br#"{"data":[{"name":"Other","picture_big":"x"},{"name":"Son Tung M-TP","picture_big":"https://cdn-images.dzcdn.net/a.jpg"}]}"#;
        assert_eq!(parse_artist(d, "Sơn Tùng M-TP").as_deref(), Some("https://cdn-images.dzcdn.net/a.jpg"));
        assert_eq!(parse_artist(d, "Nobody"), None);
    }
}
