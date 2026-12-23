//! What is playing, from Windows' media transport controls (SMTC). Lyrics and artist pictures
//! are the caller's business; this never touches the network.

use crate::shell::Watch;
use parking_lot::Mutex;
use std::sync::mpsc::Sender;
use std::sync::Arc;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use windows::core::Result as WinResult;
use windows::Foundation::TypedEventHandler;
use windows::Media::Control::{
    GlobalSystemMediaTransportControlsSession as Session,
    GlobalSystemMediaTransportControlsSessionManager as Manager,
    GlobalSystemMediaTransportControlsSessionPlaybackStatus as Status,
};
use windows::Storage::Streams::DataReader;
use windows::Win32::System::WinRT::{RoInitialize, RoUninitialize, RO_INIT_MULTITHREADED};

#[derive(Clone, Debug, Default, PartialEq)]
pub struct Now {
    /// False when no player has a session.
    pub active: bool,
    pub app: String,
    pub title: String,
    pub artist: String,
    pub album: String,
    /// PNG or JPEG bytes as the player gave them.
    pub cover: Option<Arc<Vec<u8>>>,
    pub duration_ms: u64,
    /// Where the track was at `at` (Unix ms); while `playing`, add the time since.
    pub position_ms: u64,
    pub at: u64,
    pub playing: bool,
}

static PREFER: Mutex<String> = Mutex::new(String::new());

/// The player that wins when several are open (`prefs.media.prefer`, e.g. "spotify").
pub fn set_prefer(app: &str) {
    *PREFER.lock() = app.to_lowercase();
}

/// `sessions` is (app id, playing). Playing and preferred, then playing, then preferred, then
/// what Windows calls current, then the first.
fn pick(sessions: &[(String, bool)], prefer: &str, current: Option<usize>) -> Option<usize> {
    let liked = |app: &str| !prefer.is_empty() && app.to_lowercase().contains(prefer);
    sessions
        .iter()
        .position(|(a, p)| *p && liked(a))
        .or_else(|| sessions.iter().position(|(_, p)| *p))
        .or_else(|| sessions.iter().position(|(a, _)| liked(a)))
        .or(current.filter(|&i| i < sessions.len()))
        .or_else(|| (!sessions.is_empty()).then_some(0))
}

/// The timeline says where the track was when the player last reported; carry it to now.
fn interpolate(position_ms: u64, reported_ms: u64, now_ms: u64, playing: bool, duration_ms: u64) -> u64 {
    // A report time of 1601 (never set) or a day old would throw the position to the end.
    let age = now_ms.saturating_sub(reported_ms);
    let p = if playing && age < 24 * 3_600_000 { position_ms + age } else { position_ms };
    if duration_ms > 0 {
        p.min(duration_ms)
    } else {
        p
    }
}

/// Worth telling the UI: anything changed other than time simply passing.
fn significant(old: &Now, new: &Now) -> bool {
    if (old.active, &old.app, &old.title, &old.artist, &old.album, &old.cover, old.duration_ms, old.playing)
        != (new.active, &new.app, &new.title, &new.artist, &new.album, &new.cover, new.duration_ms, new.playing)
    {
        return true;
    }
    let expected = interpolate(old.position_ms, old.at, new.at, old.playing, old.duration_ms);
    new.position_ms.abs_diff(expected) > 1500
}

fn unix_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64)
}

/// 100 ns since 1601 to Unix ms.
fn filetime_ms(t: i64) -> u64 {
    (t / 10_000 - 11_644_473_600_000).max(0) as u64
}

fn manager() -> WinResult<Manager> {
    Manager::RequestAsync()?.join()
}

fn playing(s: &Session) -> bool {
    s.GetPlaybackInfo().and_then(|i| i.PlaybackStatus()).is_ok_and(|p| p == Status::Playing)
}

fn choose(m: &Manager) -> Option<(Session, String)> {
    let all: Vec<Session> = m.GetSessions().ok()?.into_iter().collect();
    let info: Vec<(String, bool)> = all
        .iter()
        .map(|s| (s.SourceAppUserModelId().map(|h| h.to_string()).unwrap_or_default(), playing(s)))
        .collect();
    let current = m.GetCurrentSession().ok().and_then(|c| c.SourceAppUserModelId().ok()).map(|h| h.to_string());
    let current = current.and_then(|c| info.iter().position(|(a, _)| *a == c));
    let i = pick(&info, &PREFER.lock(), current)?;
    Some((all[i].clone(), info[i].0.clone()))
}

/// Only PNG and JPEG are passed on; there is no image decoder here to convert anything else.
fn is_picture(b: &[u8]) -> bool {
    b.starts_with(&[0x89, b'P', b'N', b'G']) || b.starts_with(&[0xFF, 0xD8, 0xFF])
}

fn thumbnail(s: &Session) -> Option<Vec<u8>> {
    let props = s.TryGetMediaPropertiesAsync().ok()?.join().ok()?;
    let stream = props.Thumbnail().ok()?.OpenReadAsync().ok()?.join().ok()?;
    let size = u32::try_from(stream.Size().ok()?).ok().filter(|&n| n > 0 && n <= 8 << 20)?;
    let reader = DataReader::CreateDataReader(&stream.GetInputStreamAt(0).ok()?).ok()?;
    let got = reader.LoadAsync(size).ok()?.join().ok()?;
    let mut bytes = vec![0; got as usize];
    reader.ReadBytes(&mut bytes).ok()?;
    is_picture(&bytes).then_some(bytes)
}

fn read(s: &Session, app: String, old: &Now, cover_stale: bool) -> WinResult<Now> {
    let props = s.TryGetMediaPropertiesAsync()?.join()?;
    let title = props.Title()?.to_string();
    let artist = props.Artist()?.to_string();
    let album = props.AlbumTitle()?.to_string();
    let same = old.app == app && old.title == title && old.artist == artist;
    let cover = match &old.cover {
        Some(c) if same && !cover_stale => Some(c.clone()),
        kept => match thumbnail(s).map(Arc::new) {
            // Keep the same allocation when the bytes did not change.
            Some(new) if Some(&new) == kept.as_ref() => kept.clone(),
            new => new,
        },
    };
    let playing = playing(s);
    let now = unix_ms();
    let (mut position, mut duration) = (0, 0);
    if let Ok(t) = s.GetTimelineProperties() {
        let start = t.StartTime()?.Duration;
        duration = (t.EndTime()?.Duration - start).max(0) as u64 / 10_000;
        let at = (t.Position()?.Duration - start).max(0) as u64 / 10_000;
        position = interpolate(at, filetime_ms(t.LastUpdatedTime()?.UniversalTime), now, playing, duration);
    }
    Ok(Now { active: true, app, title, artist, album, cover, duration_ms: duration, position_ms: position, at: now, playing })
}

/// Event registrations on the chosen session, removed when it is replaced.
struct Listening {
    app: String,
    session: Session,
    tokens: [i64; 3],
}

impl Drop for Listening {
    fn drop(&mut self) {
        let _ = self.session.RemoveMediaPropertiesChanged(self.tokens[0]);
        let _ = self.session.RemovePlaybackInfoChanged(self.tokens[1]);
        let _ = self.session.RemoveTimelinePropertiesChanged(self.tokens[2]);
    }
}

fn listen(session: &Session, app: &str, wake: &Sender<()>, cover_stale: &Arc<Mutex<bool>>) -> WinResult<Listening> {
    let (w, stale) = (wake.clone(), cover_stale.clone());
    let a = session.MediaPropertiesChanged(&TypedEventHandler::new(move |_, _| {
        *stale.lock() = true;
        let _ = w.send(());
        Ok(())
    }))?;
    let w = wake.clone();
    let b = session.PlaybackInfoChanged(&TypedEventHandler::new(move |_, _| {
        let _ = w.send(());
        Ok(())
    }))?;
    let w = wake.clone();
    let c = session.TimelinePropertiesChanged(&TypedEventHandler::new(move |_, _| {
        let _ = w.send(());
        Ok(())
    }))?;
    Ok(Listening { app: app.to_string(), session: session.clone(), tokens: [a, b, c] })
}

/// Calls `cb` on every change of track, cover, play state or jump in position.
/// Where Windows has no media controls (or none yet) `cb` is simply not called.
pub fn watch(mut cb: impl FnMut(&Now) + Send + 'static) -> Watch {
    Watch::spawn(move |signal, wake| {
        let initialised = unsafe { RoInitialize(RO_INIT_MULTITHREADED) }.is_ok();
        {
            let mut found: Option<Manager> = None;
            let mut retry = Instant::now();
            let mut listening: Option<Listening> = None;
            let cover_stale = Arc::new(Mutex::new(false));
            let mut sent = Now::default();
            loop {
                if found.is_none() && Instant::now() >= retry {
                    retry = Instant::now() + Duration::from_secs(30);
                    found = manager().ok();
                    if let Some(m) = &found {
                        let w = wake.clone();
                        let _ = m.SessionsChanged(&TypedEventHandler::new(move |_, _| {
                            let _ = w.send(());
                            Ok(())
                        }));
                    }
                }
                if let Some(m) = &found {
                    let now = match choose(m) {
                        Some((s, app)) => {
                            if listening.as_ref().is_none_or(|l| l.app != app || l.session != s) {
                                listening = listen(&s, &app, &wake, &cover_stale).ok();
                            }
                            let stale = std::mem::take(&mut *cover_stale.lock());
                            // A session that is closing fails to read; keep what was shown until it is gone.
                            read(&s, app, &sent, stale).ok()
                        }
                        None => {
                            listening = None;
                            Some(Now { at: unix_ms(), ..Now::default() })
                        }
                    };
                    if let Some(now) = now.filter(|n| significant(&sent, n)) {
                        cb(&now);
                        sent = now;
                    }
                }
                // The events do the work; the timeout catches players that raise none.
                if !signal.wait(Duration::from_secs(2)) {
                    break;
                }
            }
        }
        if initialised {
            unsafe { RoUninitialize() };
        }
    })
}

fn control(what: impl FnOnce(&Session) -> WinResult<bool> + Send) -> Result<(), String> {
    const NOTHING: &str = "Không có trình phát nhạc nào đang mở.";
    // On a thread of its own: the caller's apartment may be single-threaded, where waiting deadlocks.
    std::thread::scope(|scope| {
        scope
            .spawn(|| {
                let initialised = unsafe { RoInitialize(RO_INIT_MULTITHREADED) }.is_ok();
                let r = match manager().ok().and_then(|m| choose(&m)) {
                    Some((s, _)) => match what(&s) {
                        Ok(true) => Ok(()),
                        _ => Err("Trình phát nhạc không nhận lệnh này.".to_string()),
                    },
                    None => Err(NOTHING.to_string()),
                };
                if initialised {
                    unsafe { RoUninitialize() };
                }
                r
            })
            .join()
            .unwrap_or_else(|_| Err(NOTHING.to_string()))
    })
}

pub fn play_pause() -> Result<(), String> {
    control(|s| s.TryTogglePlayPauseAsync()?.join())
}

pub fn next() -> Result<(), String> {
    control(|s| s.TrySkipNextAsync()?.join())
}

pub fn previous() -> Result<(), String> {
    control(|s| s.TrySkipPreviousAsync()?.join())
}

pub fn seek(position_ms: u64) -> Result<(), String> {
    control(move |s| {
        let start = s.GetTimelineProperties()?.StartTime()?.Duration;
        s.TryChangePlaybackPositionAsync(start + position_ms.saturating_mul(10_000) as i64)?.join()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn preferred_player_wins_only_among_equals() {
        let s = |v: &[(&str, bool)]| v.iter().map(|(a, p)| (a.to_string(), *p)).collect::<Vec<_>>();
        assert_eq!(pick(&s(&[("chrome", true), ("Spotify.exe", true)]), "spotify", None), Some(1));
        assert_eq!(pick(&s(&[("chrome", true), ("Spotify.exe", false)]), "spotify", None), Some(0));
        assert_eq!(pick(&s(&[("chrome", false), ("Spotify.exe", false)]), "spotify", Some(0)), Some(1));
        assert_eq!(pick(&s(&[("a", false), ("b", false)]), "spotify", Some(1)), Some(1));
        assert_eq!(pick(&[], "spotify", Some(0)), None);
    }

    #[test]
    fn position_moves_only_while_playing() {
        assert_eq!(interpolate(1000, 5000, 7000, true, 60_000), 3000);
        assert_eq!(interpolate(1000, 5000, 7000, false, 60_000), 1000);
        assert_eq!(interpolate(59_000, 0, 7000, true, 60_000), 60_000);
        assert_eq!(interpolate(1000, 0, 1_800_000_000_000, true, 60_000), 1000);
    }

    #[test]
    fn time_passing_is_not_news_but_a_seek_is() {
        let a = Now { active: true, playing: true, duration_ms: 200_000, position_ms: 1000, at: 10_000, ..Now::default() };
        let later = Now { position_ms: 3000, at: 12_000, ..a.clone() };
        assert!(!significant(&a, &later));
        assert!(significant(&a, &Now { position_ms: 90_000, ..later.clone() }));
        assert!(significant(&a, &Now { playing: false, ..later }));
    }

    #[test]
    fn filetime_epoch() {
        assert_eq!(filetime_ms(116_444_736_000_000_000), 0);
        assert_eq!(filetime_ms(0), 0);
    }
}
