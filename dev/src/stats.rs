//! What Linux really says about this machine; everything else is `null`.
use serde_json::{json, Value};

#[derive(Default)]
pub struct Proc {
    last: Option<(u64, u64)>,
}

/// (busy, total) jiffies from the first line of `/proc/stat`.
fn cpu_times(stat: &str) -> Option<(u64, u64)> {
    let fields: Vec<u64> = stat.lines().next()?.strip_prefix("cpu ")?.split_whitespace().take(8).map_while(|f| f.parse().ok()).collect();
    let total: u64 = fields.iter().sum();
    let idle = fields.get(3)? + fields.get(4)?;
    Some((total - idle, total))
}

/// (used, total) bytes.
fn memory(info: &str) -> Option<(u64, u64)> {
    let kb = |key: &str| info.lines().find_map(|l| l.strip_prefix(key)?.split_whitespace().next()?.parse::<u64>().ok());
    let total = kb("MemTotal:")?;
    Some((total.saturating_sub(kb("MemAvailable:")?) * 1024, total * 1024))
}

impl Proc {
    pub fn sample(&mut self) -> Value {
        let read = |p: &str| std::fs::read_to_string(p).unwrap_or_default();
        let now = cpu_times(&read("/proc/stat"));
        let cpu = self.last.zip(now).and_then(|((b0, t0), (b1, t1))| (t1 > t0).then(|| (b1.saturating_sub(b0) * 100 / (t1 - t0)).min(100)));
        self.last = now;
        let mem = memory(&read("/proc/meminfo"));
        let uptime = read("/proc/uptime").split(['.', ' ']).next().and_then(|s| s.parse::<u64>().ok());
        json!({"cpu": cpu, "ram": mem.and_then(|(u, t)| (u * 100).checked_div(t)), "ramUsed": mem.map(|m| m.0), "ramTotal": mem.map(|m| m.1),
            "gpu": null, "down": null, "up": null, "disks": [], "battery": null, "uptime": uptime, "cpuTemp": null})
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_proc() {
        assert_eq!(cpu_times("cpu  10 0 10 70 10 0 0 0 0 0\ncpu0 1"), Some((20, 100)));
        assert_eq!(memory("MemTotal: 100 kB\nMemFree: 1 kB\nMemAvailable: 40 kB\n"), Some((61_440, 102_400)));
        assert_eq!((cpu_times(""), memory("")), (None, None));
    }
}
