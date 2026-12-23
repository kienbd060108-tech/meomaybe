//! The pipe to the guard process: JSON lines both ways, restarted once if it dies.
use parking_lot::Mutex;
use serde_json::{json, Value};
use std::{collections::HashMap, io::{BufRead, BufReader, Write}, process::{Child, ChildStdin, Command, Stdio},
    sync::{atomic::{AtomicU32, AtomicU64, Ordering}, mpsc, Arc}, time::Duration};

/// The guard's exit code when Windows is signing out: nothing to repair and nothing to start again.
pub const SESSION_ENDED: i32 = 10;

type Waiting = Arc<Mutex<HashMap<u64, mpsc::Sender<Result<Value, String>>>>>;

#[cfg_attr(not(windows), allow(dead_code))]
pub struct Link { pipe: Mutex<Option<(Child, ChildStdin)>>, waiting: Waiting, next: AtomicU64, died: AtomicU32 }

#[cfg_attr(not(windows), allow(dead_code))]
impl Link {
    pub fn new() -> Arc<Self> { Arc::new(Self { pipe: Mutex::new(None), waiting: Waiting::default(), next: AtomicU64::new(1), died: AtomicU32::new(0) }) }

    /// `on_event` gets guard events; `on_death(n)` runs when the guard is gone although nobody asked it to leave.
    pub fn start(self: &Arc<Self>, mut cmd: Command, on_event: impl Fn(&str, Value) + Send + 'static, on_death: impl Fn(u32) + Send + 'static) -> Result<(), String> {
        let mut child = cmd.stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null()).spawn().map_err(|e| format!("Không mở được tiến trình bảo vệ: {e}"))?;
        let (Some(stdin), Some(stdout)) = (child.stdin.take(), child.stdout.take()) else { return Err("Không nối được với tiến trình bảo vệ.".into()) };
        *self.pipe.lock() = Some((child, stdin));
        let me = self.clone();
        std::thread::spawn(move || {
            for line in BufReader::new(stdout).lines().map_while(Result::ok) {
                let Ok(mut v) = serde_json::from_str::<Value>(&line) else { continue };
                if let Some(id) = v["id"].as_u64() {
                    let answer = match v["err"].as_str() { Some(e) => Err(e.to_string()), None => Ok(v["ok"].take()) };
                    let asked = me.waiting.lock().remove(&id);
                    match (asked, answer) {
                        (Some(tx), a) => { let _ = tx.send(a); }
                        // Nobody waits for a slider's answer, but what Windows refused must still be seen.
                        (None, Err(e)) => on_event("error", e.into()),
                        (None, Ok(mut ok)) => if ok["limits"].is_array() { on_event("limits", ok["limits"].take()) },
                    }
                } else if let Some(ev) = v["ev"].as_str().map(str::to_string) { on_event(&ev, v["data"].take()) }
            }
            me.waiting.lock().clear();
            // `stop` empties the pipe first, so a full pipe here means the guard fell over.
            // Taken out first: `on_death` starts a new one, which needs the same lock.
            let dead = me.pipe.lock().take();
            if let Some((mut child, _)) = dead {
                let ended = child.wait().ok().and_then(|s| s.code()) == Some(SESSION_ENDED);
                if !ended { on_death(me.died.fetch_add(1, Ordering::Relaxed) + 1) }
            }
        });
        Ok(())
    }

    fn write(&self, v: &Value) -> Result<(), String> {
        let mut pipe = self.pipe.lock();
        let (_, stdin) = pipe.as_mut().ok_or("Tiến trình bảo vệ chưa chạy.")?;
        writeln!(stdin, "{v}").and_then(|_| stdin.flush()).map_err(|_| "Mất liên lạc với tiến trình bảo vệ.".to_string())
    }

    pub fn ask(&self, cmd: &str, data: Value, wait: Duration) -> Result<Value, String> {
        let id = self.next.fetch_add(1, Ordering::Relaxed);
        let (tx, rx) = mpsc::channel();
        self.waiting.lock().insert(id, tx);
        self.write(&json!({"id": id, "cmd": cmd, "data": data})).inspect_err(|_| { self.waiting.lock().remove(&id); })?;
        rx.recv_timeout(wait).unwrap_or_else(|_| { self.waiting.lock().remove(&id); Err("Tiến trình bảo vệ không trả lời.".into()) })
    }

    /// Fire and forget, for values that follow a slider.
    pub fn tell(&self, cmd: &str, data: Value) {
        let id = self.next.fetch_add(1, Ordering::Relaxed);
        let _ = self.write(&json!({"id": id, "cmd": cmd, "data": data}));
    }

    /// Ask the guard to put everything back and leave; it must be gone before we are. False when it had to be killed.
    pub fn stop(&self) -> bool {
        // Moving the taskbar back to its edge restarts Explorer, which takes a while.
        let _ = self.ask("quit", Value::Null, Duration::from_secs(12));
        let Some((mut child, stdin)) = self.pipe.lock().take() else { return true };
        drop(stdin);
        for _ in 0..100 { if !matches!(child.try_wait(), Ok(None)) { return true } std::thread::sleep(Duration::from_millis(50)) }
        let _ = child.kill();
        let _ = child.wait();
        false
    }
}

#[cfg(all(test, unix))]
mod tests {
    use super::*;
    fn fake() -> Command {
        let mut c = Command::new("sh");
        c.args(["-c", r#"while read l; do i=$(echo "$l" | sed 's/.*"id":\([0-9]*\).*/\1/'); case "$l" in *'"boom"'*) exit 3;; *'"bad"'*) echo "{\"id\":$i,\"err\":\"lỗi\"}";; *) echo '{"ev":"hi","data":1}'; echo "{\"id\":$i,\"ok\":7}";; esac; done"#]);
        c
    }
    #[test]
    fn answers_errors_events_and_death() {
        let l = Link::new();
        let (tx, rx) = mpsc::channel();
        let (dtx, drx) = mpsc::channel();
        l.start(fake(), move |e, v| { let _ = tx.send((e.to_string(), v)); }, move |n| { let _ = dtx.send(n); }).unwrap();
        let t = Duration::from_secs(5);
        assert_eq!(l.ask("x", Value::Null, t), Ok(json!(7)));
        assert_eq!(rx.recv_timeout(t).unwrap(), ("hi".to_string(), json!(1)));
        assert_eq!(l.ask("bad", Value::Null, t), Err("lỗi".into()));
        assert!(l.ask("boom", Value::Null, t).is_err());
        assert_eq!(drx.recv_timeout(t).unwrap(), 1);
        assert!(l.ask("x", Value::Null, t).is_err());
    }
    #[test]
    fn a_dead_guard_can_be_replaced_from_its_own_notice() {
        let l = Link::new();
        let (tx, rx) = mpsc::channel();
        let again = l.clone();
        l.start(fake(), |_, _| {}, move |_| { let _ = tx.send(again.start(fake(), |_, _| {}, |_| {})); }).unwrap();
        let t = Duration::from_secs(5);
        assert!(l.ask("boom", Value::Null, t).is_err());
        assert_eq!(rx.recv_timeout(t).expect("the restart must not hang"), Ok(()));
        assert_eq!(l.ask("x", Value::Null, t), Ok(json!(7)));
        assert!(l.stop());
    }
}
