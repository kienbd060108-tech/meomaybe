//! The `stats` event. A value Windows will not give is `null`, never a guess.

use serde_json::{json, Value};
use std::collections::HashMap;
use std::time::Instant;
use windows::core::{HSTRING, PCWSTR};
use windows::Win32::Foundation::FILETIME;
use windows::Win32::NetworkManagement::IpHelper::{FreeMibTable, GetIfTable2, MIB_IF_TABLE2};
use windows::Win32::NetworkManagement::Ndis::IfOperStatusUp;
use windows::Win32::Storage::FileSystem::{GetDiskFreeSpaceExW, GetDriveTypeW, GetLogicalDrives};
use windows::Win32::System::Performance::*;
use windows::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
use windows::Win32::System::SystemInformation::{GetTickCount64, GlobalMemoryStatusEx, MEMORYSTATUSEX};
use windows::Win32::System::Threading::GetSystemTimes;

/// Bytes (in, out) per adapter.
type Counters = HashMap<u64, (u64, u64)>;

pub struct Sampler {
    cpu: Option<(u64, u64)>,
    net: Option<(Instant, Counters)>,
    gpu: Option<Gpu>,
}

impl Default for Sampler {
    fn default() -> Self {
        Self::new()
    }
}

impl Sampler {
    /// Takes the first reading, so the first `sample` already has something to compare with.
    pub fn new() -> Self {
        Sampler { cpu: cpu_times(), net: net_counters().map(|c| (Instant::now(), c)), gpu: Gpu::open() }
    }

    pub fn sample(&mut self) -> Value {
        let now = cpu_times();
        let cpu = self.cpu.zip(now).and_then(|(a, b)| cpu_percent(a, b));
        self.cpu = now;

        let mut mem = MEMORYSTATUSEX { dwLength: size_of::<MEMORYSTATUSEX>() as u32, ..Default::default() };
        let mem = unsafe { GlobalMemoryStatusEx(&mut mem) }.is_ok().then_some(mem);

        let (mut down, mut up) = (None, None);
        let counters = net_counters();
        if let (Some((then, old)), Some(new)) = (&self.net, &counters) {
            let secs = then.elapsed().as_secs_f64();
            if let Some((d, u)) = rates(old, new, secs) {
                (down, up) = (Some(d), Some(u));
            }
        }
        self.net = counters.map(|c| (Instant::now(), c));

        json!({
            "cpu": cpu,
            "ram": mem.map(|m| m.dwMemoryLoad),
            "ramUsed": mem.map(|m| m.ullTotalPhys.saturating_sub(m.ullAvailPhys)),
            "ramTotal": mem.map(|m| m.ullTotalPhys),
            "gpu": self.gpu.as_ref().and_then(Gpu::read),
            "down": down,
            "up": up,
            "disks": disks(),
            "battery": battery(),
            "uptime": unsafe { GetTickCount64() } / 1000,
            // Windows has no dependable unprivileged CPU temperature.
            "cpuTemp": null,
        })
    }
}

fn ticks(f: FILETIME) -> u64 {
    (f.dwHighDateTime as u64) << 32 | f.dwLowDateTime as u64
}

/// (idle, total); kernel time already includes idle.
fn cpu_times() -> Option<(u64, u64)> {
    let (mut idle, mut kernel, mut user) = (FILETIME::default(), FILETIME::default(), FILETIME::default());
    unsafe { GetSystemTimes(Some(&mut idle), Some(&mut kernel), Some(&mut user)) }.ok()?;
    Some((ticks(idle), ticks(kernel) + ticks(user)))
}

fn cpu_percent(old: (u64, u64), new: (u64, u64)) -> Option<f64> {
    let total = new.1.checked_sub(old.1).filter(|&t| t > 0)?;
    let idle = new.0.saturating_sub(old.0);
    Some(round1((1.0 - idle as f64 / total as f64).clamp(0.0, 1.0) * 100.0))
}

fn round1(v: f64) -> f64 {
    (v * 10.0).round() / 10.0
}

/// Bytes in and out per physical adapter that is up. `None` when there is none.
fn net_counters() -> Option<Counters> {
    const LOOPBACK: u32 = 24;
    const TUNNEL: u32 = 131;
    let mut table: *mut MIB_IF_TABLE2 = std::ptr::null_mut();
    unsafe { GetIfTable2(&mut table) }.ok().ok()?;
    let mut out = HashMap::new();
    unsafe {
        let rows = std::slice::from_raw_parts((*table).Table.as_ptr(), (*table).NumEntries as usize);
        for r in rows {
            // Bit 0 = HardwareInterface: leaves out Hyper-V, VPN and filter-driver copies of the same traffic.
            let hardware = r.InterfaceAndOperStatusFlags._bitfield & 1 != 0;
            if hardware && r.OperStatus == IfOperStatusUp && r.Type != LOOPBACK && r.Type != TUNNEL {
                out.insert(r.InterfaceLuid.Value, (r.InOctets, r.OutOctets));
            }
        }
        FreeMibTable(table.cast());
    }
    (!out.is_empty()).then_some(out)
}

/// Bytes per second. An adapter seen only once, or whose counter went backwards, adds nothing.
fn rates(old: &Counters, new: &Counters, secs: f64) -> Option<(u64, u64)> {
    if secs <= 0.0 {
        return None;
    }
    let (mut d, mut u) = (0u64, 0u64);
    for (id, (i, o)) in new {
        if let Some((pi, po)) = old.get(id) {
            d += i.saturating_sub(*pi);
            u += o.saturating_sub(*po);
        }
    }
    Some(((d as f64 / secs) as u64, (u as f64 / secs) as u64))
}

fn disks() -> Vec<Value> {
    const DRIVE_FIXED: u32 = 3;
    let mask = unsafe { GetLogicalDrives() };
    (0..26u8)
        .filter(|i| mask & (1 << i) != 0)
        .filter_map(|i| {
            let letter = (b'A' + i) as char;
            let root = HSTRING::from(format!("{letter}:\\"));
            if unsafe { GetDriveTypeW(&root) } != DRIVE_FIXED {
                return None;
            }
            let (mut total, mut free) = (0u64, 0u64);
            unsafe { GetDiskFreeSpaceExW(&root, None, Some(&mut total), Some(&mut free)) }.ok()?;
            Some(json!({ "name": format!("{letter}:"), "used": total.saturating_sub(free), "total": total }))
        })
        .collect()
}

fn battery() -> Value {
    let mut p = SYSTEM_POWER_STATUS::default();
    // BatteryFlag 128 = no battery, 255 = unknown.
    if unsafe { GetSystemPowerStatus(&mut p) }.is_err() || p.BatteryFlag & 128 != 0 || p.BatteryLifePercent > 100 {
        return Value::Null;
    }
    json!({ "pct": p.BatteryLifePercent, "charging": p.BatteryFlag & 8 != 0 })
}

struct Gpu {
    query: PDH_HQUERY,
    counter: PDH_HCOUNTER,
}

// PDH handles may be used from any thread, one at a time; `Sampler` is not Sync.
unsafe impl Send for Gpu {}

impl Drop for Gpu {
    fn drop(&mut self) {
        unsafe {
            PdhCloseQuery(self.query);
        }
    }
}

impl Gpu {
    fn open() -> Option<Gpu> {
        unsafe {
            let mut query = PDH_HQUERY::default();
            if PdhOpenQueryW(PCWSTR::null(), 0, &mut query) != 0 {
                return None;
            }
            let mut gpu = Gpu { query, counter: PDH_HCOUNTER::default() };
            let path = windows::core::w!(r"\GPU Engine(*)\Utilization Percentage");
            if PdhAddEnglishCounterW(gpu.query, path, 0, &mut gpu.counter) != 0 {
                return None;
            }
            PdhCollectQueryData(gpu.query);
            Some(gpu)
        }
    }

    fn read(&self) -> Option<f64> {
        unsafe {
            if PdhCollectQueryData(self.query) != 0 {
                return None;
            }
            let (mut size, mut count) = (0u32, 0u32);
            let r = PdhGetFormattedCounterArrayW(self.counter, PDH_FMT_DOUBLE, &mut size, &mut count, None);
            if r != PDH_MORE_DATA || size == 0 {
                return None;
            }
            // u64 storage keeps the items aligned; the names live in the same block.
            let mut buf = vec![0u64; (size as usize).div_ceil(8)];
            let items = buf.as_mut_ptr().cast::<PDH_FMT_COUNTERVALUE_ITEM_W>();
            if PdhGetFormattedCounterArrayW(self.counter, PDH_FMT_DOUBLE, &mut size, &mut count, Some(items)) != 0 {
                return None;
            }
            let list: Vec<(String, f64)> = std::slice::from_raw_parts(items, count as usize)
                .iter()
                .filter(|i| i.FmtValue.CStatus <= 1)
                .filter_map(|i| Some((i.szName.to_string().ok()?, i.FmtValue.Anonymous.doubleValue)))
                .collect();
            busiest_engine(list.iter().map(|(n, v)| (n.as_str(), *v)))
        }
    }
}

/// Instances are per process (`pid_1_luid_0x0_0x1_phys_0_eng_0_engtype_3D`). Add the processes up
/// per adapter and engine type and report the busiest, which is what Task Manager shows.
fn busiest_engine<'a>(items: impl Iterator<Item = (&'a str, f64)>) -> Option<f64> {
    let mut by_engine: HashMap<(&str, &str), f64> = HashMap::new();
    for (name, value) in items {
        let Some((head, kind)) = name.split_once("_engtype_") else { continue };
        let adapter = head.find("luid_").map_or(head, |i| &head[i..]);
        let adapter = adapter.split("_eng_").next().unwrap_or(adapter);
        *by_engine.entry((adapter, kind)).or_default() += value;
    }
    by_engine.into_values().reduce(f64::max).map(|v| round1(v.clamp(0.0, 100.0)))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cpu_from_two_readings() {
        assert_eq!(cpu_percent((100, 200), (150, 400)), Some(75.0));
        assert_eq!(cpu_percent((100, 200), (100, 200)), None);
    }

    #[test]
    fn gpu_sums_processes_per_engine() {
        let items = [
            ("pid_1_luid_0x0_0x1_phys_0_eng_0_engtype_3D", 20.0),
            ("pid_2_luid_0x0_0x1_phys_0_eng_0_engtype_3D", 30.0),
            ("pid_2_luid_0x0_0x1_phys_0_eng_3_engtype_VideoDecode", 40.0),
        ];
        assert_eq!(busiest_engine(items.into_iter()), Some(50.0));
        assert_eq!(busiest_engine([].into_iter()), None);
    }

    #[test]
    fn rates_ignore_new_adapters_and_resets() {
        let old = HashMap::from([(1, (1000, 500)), (2, (9000, 9000))]);
        let new = HashMap::from([(1, (3000, 1500)), (2, (10, 10)), (3, (1_000_000, 1))]);
        assert_eq!(rates(&old, &new, 2.0), Some((1000, 500)));
    }
}
