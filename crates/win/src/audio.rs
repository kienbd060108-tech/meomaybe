//! What the speakers are playing (WASAPI loopback) as 48 log-spaced bands, about 30 times a second.
//! Nothing is called while there is silence.

use std::sync::atomic::{AtomicBool, Ordering::Relaxed};
use std::sync::{mpsc, Arc};
use std::thread::JoinHandle;
use std::time::{Duration, Instant};
use windows::core::Result as WinResult;
use windows::Win32::Media::Audio::*;
use windows::Win32::System::Com::{CoCreateInstance, CoInitializeEx, CoTaskMemFree, CoUninitialize, CLSCTX_ALL, COINIT_MULTITHREADED};

const BANDS: usize = 48;
const FFT: usize = 2048;
const LOW_HZ: f32 = 40.0;
const HIGH_HZ: f32 = 16_000.0;

// ---------------------------------------------------------------- pure DSP

/// In-place radix-2 FFT; the length must be a power of two.
fn fft(re: &mut [f32], im: &mut [f32]) {
    let n = re.len();
    let mut j = 0;
    for i in 1..n {
        let mut bit = n >> 1;
        while j & bit != 0 {
            j ^= bit;
            bit >>= 1;
        }
        j |= bit;
        if i < j {
            re.swap(i, j);
            im.swap(i, j);
        }
    }
    let mut len = 2;
    while len <= n {
        let ang = -std::f32::consts::TAU / len as f32;
        for k in 0..len / 2 {
            let (s, c) = (ang * k as f32).sin_cos();
            for start in (0..n).step_by(len) {
                let (a, b) = (start + k, start + k + len / 2);
                let (vr, vi) = (re[b] * c - im[b] * s, re[b] * s + im[b] * c);
                (re[b], im[b]) = (re[a] - vr, im[a] - vi);
                re[a] += vr;
                im[a] += vi;
            }
        }
        len <<= 1;
    }
}

/// Lower edge of band `i`; `band_edge(BANDS)` is the top.
fn band_edge(i: usize) -> f32 {
    LOW_HZ * (HIGH_HZ / LOW_HZ).powf(i as f32 / BANDS as f32)
}

/// Peak amplitude (1.0 = a full-scale sine) per band of the last `FFT` samples.
fn spectrum(samples: &[f32], rate: f32) -> [f32; BANDS] {
    debug_assert_eq!(samples.len(), FFT);
    let mut re: Vec<f32> = samples
        .iter()
        .enumerate()
        .map(|(i, s)| s * (0.5 - 0.5 * (std::f32::consts::TAU * i as f32 / (FFT - 1) as f32).cos()))
        .collect();
    let mut im = vec![0.0; FFT];
    fft(&mut re, &mut im);
    // Hann halves the amplitude and the FFT spreads it over FFT/2.
    let mag: Vec<f32> = (0..FFT / 2).map(|k| re[k].hypot(im[k]) * 4.0 / FFT as f32).collect();
    let bin_hz = rate / FFT as f32;
    std::array::from_fn(|b| {
        let (lo, hi) = (band_edge(b) / bin_hz, band_edge(b + 1) / bin_hz);
        let (first, last) = (lo.ceil() as usize, (hi.ceil() as usize).min(mag.len()));
        if first < last {
            mag[first..last].iter().copied().fold(0.0, f32::max)
        } else {
            // Narrower than one bin (the bass end): interpolate at the band's centre.
            let c = ((lo + hi) / 2.0).min((mag.len() - 2) as f32);
            let i = c as usize;
            mag[i] + (mag[i + 1] - mag[i]) * (c - i as f32)
        }
    })
}

/// Amplitude to the 0..1 height of a bar: a 60 dB window, slightly lifted towards the treble
/// because music has far less energy up there.
fn height(amp: f32, band: usize) -> f32 {
    let db = 20.0 * amp.max(1e-7).log10() + 12.0 * band as f32 / BANDS as f32;
    ((db + 60.0) / 54.0).clamp(0.0, 1.0)
}

#[derive(Clone, Copy)]
struct Frame {
    bins: [f32; BANDS],
    level: f32,
    bass: f32,
}

struct Analyser {
    ring: Vec<f32>,
    at: usize,
    bins: [f32; BANDS],
    active: bool,
}

impl Analyser {
    fn new() -> Self {
        Analyser { ring: vec![0.0; FFT], at: 0, bins: [0.0; BANDS], active: false }
    }

    fn push(&mut self, s: f32) {
        self.ring[self.at] = if s.is_finite() { s } else { 0.0 };
        self.at = (self.at + 1) % FFT;
    }

    /// One 30 Hz step. `None` = silent and already reported as silent.
    fn frame(&mut self, rate: f32) -> Option<Frame> {
        let ordered: Vec<f32> = self.ring[self.at..].iter().chain(&self.ring[..self.at]).copied().collect();
        let loud = ordered.iter().any(|s| s.abs() > 1e-4);
        if !loud && !self.active {
            return None;
        }
        let amps = if loud { spectrum(&ordered, rate) } else { [0.0; BANDS] };
        for (b, v) in self.bins.iter_mut().enumerate() {
            let target = height(amps[b], b);
            // Fast attack, slow decay.
            *v = if target > *v { *v + (target - *v) * 0.65 } else { (*v * 0.82).max(target) };
            if *v < 0.004 {
                *v = 0.0;
            }
        }
        self.active = loud || self.bins.iter().any(|&v| v > 0.0);
        // The last frame before going quiet is all zeros, so no bar is left standing.
        let level = if self.active { self.bins.iter().sum::<f32>() / BANDS as f32 } else { 0.0 };
        let low = (0..BANDS).take_while(|&b| band_edge(b) < 200.0).count();
        let bass = self.bins[..low].iter().sum::<f32>() / low as f32;
        Some(Frame { bins: self.bins, level, bass })
    }
}

// ---------------------------------------------------------------- WASAPI

#[derive(Clone, Copy)]
enum Sample {
    F32,
    I16,
    I24,
    I32,
}

impl Sample {
    fn bytes(self) -> usize {
        match self {
            Sample::I16 => 2,
            Sample::I24 => 3,
            _ => 4,
        }
    }

    fn read(self, b: &[u8]) -> f32 {
        match self {
            Sample::F32 => f32::from_le_bytes([b[0], b[1], b[2], b[3]]),
            Sample::I16 => i16::from_le_bytes([b[0], b[1]]) as f32 / 32768.0,
            Sample::I24 => (i32::from_le_bytes([0, b[0], b[1], b[2]]) >> 8) as f32 / 8_388_608.0,
            Sample::I32 => i32::from_le_bytes([b[0], b[1], b[2], b[3]]) as f32 / 2_147_483_648.0,
        }
    }
}

struct Capture {
    client: IAudioClient,
    reader: IAudioCaptureClient,
    device: String,
    sample: Sample,
    channels: usize,
    rate: f32,
}

impl Drop for Capture {
    fn drop(&mut self) {
        unsafe {
            let _ = self.client.Stop();
        }
    }
}

fn default_device(all: &IMMDeviceEnumerator) -> WinResult<(IMMDevice, String)> {
    unsafe {
        let dev = all.GetDefaultAudioEndpoint(eRender, eConsole)?;
        let id = dev.GetId()?;
        let text = id.to_string().unwrap_or_default();
        CoTaskMemFree(Some(id.0.cast()));
        Ok((dev, text))
    }
}

fn open(all: &IMMDeviceEnumerator) -> WinResult<Capture> {
    unsafe {
        let (dev, device) = default_device(all)?;
        let client: IAudioClient = dev.Activate(CLSCTX_ALL, None)?;
        let wf = client.GetMixFormat()?;
        let f = std::ptr::read_unaligned(wf);
        let (tag, bits, channels, rate, extra) = (f.wFormatTag, f.wBitsPerSample, f.nChannels, f.nSamplesPerSec, f.cbSize);
        // WAVE_FORMAT_EXTENSIBLE carries the real format in the first field of its GUID.
        let tag = if tag == 0xFFFE && extra >= 22 {
            let ext = wf.cast::<WAVEFORMATEXTENSIBLE>();
            std::ptr::read_unaligned(&raw const (*ext).SubFormat).data1 as u16
        } else {
            tag
        };
        let sample = match (tag, bits) {
            (3, 32) => Sample::F32,
            (1, 16) => Sample::I16,
            (1, 24) => Sample::I24,
            (1, 32) => Sample::I32,
            _ => {
                CoTaskMemFree(Some(wf.cast()));
                return Err(windows::Win32::Foundation::E_NOTIMPL.into());
            }
        };
        // 200 ms of buffer: far more than the 10 ms we sleep between reads.
        let init = client.Initialize(AUDCLNT_SHAREMODE_SHARED, AUDCLNT_STREAMFLAGS_LOOPBACK, 2_000_000, 0, wf, None);
        CoTaskMemFree(Some(wf.cast()));
        init?;
        let reader: IAudioCaptureClient = client.GetService()?;
        client.Start()?;
        Ok(Capture { client, reader, device, sample, channels: channels.max(1) as usize, rate: rate as f32 })
    }
}

impl Capture {
    /// Moves every waiting packet into the analyser; returns the number of frames.
    fn drain(&self, into: &mut Analyser) -> WinResult<usize> {
        let mut total = 0;
        unsafe {
            while self.reader.GetNextPacketSize()? > 0 {
                let mut data = std::ptr::null_mut();
                let (mut frames, mut flags) = (0u32, 0u32);
                self.reader.GetBuffer(&mut data, &mut frames, &mut flags, None, None)?;
                let n = frames as usize;
                if flags & AUDCLNT_BUFFERFLAGS_SILENT.0 as u32 != 0 || data.is_null() {
                    (0..n).for_each(|_| into.push(0.0));
                } else {
                    let step = self.sample.bytes();
                    let bytes = std::slice::from_raw_parts(data, n * self.channels * step);
                    for frame in bytes.chunks_exact(self.channels * step) {
                        let sum: f32 = frame.chunks_exact(step).map(|s| self.sample.read(s)).sum();
                        into.push(sum / self.channels as f32);
                    }
                }
                self.reader.ReleaseBuffer(frames)?;
                total += n;
            }
        }
        Ok(total)
    }
}

fn run(
    mut cb: impl FnMut(&[f32; BANDS], f32, f32),
    stop: &AtomicBool,
    ready: &mpsc::Sender<Result<(), String>>,
) {
    let fail = |e: windows::core::Error| {
        format!("Không nghe được âm thanh đang phát ({}). Hãy kiểm tra loa hoặc tai nghe rồi bật lại.", e.message())
    };
    let all: IMMDeviceEnumerator = match unsafe { CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL) } {
        Ok(a) => a,
        Err(e) => return drop(ready.send(Err(fail(e)))),
    };
    let mut capture = match open(&all) {
        Ok(c) => Some(c),
        Err(e) => return drop(ready.send(Err(fail(e)))),
    };
    let _ = ready.send(Ok(()));

    const STEP: Duration = Duration::from_millis(33);
    let mut analyser = Analyser::new();
    let mut next_frame = Instant::now() + STEP;
    let mut next_check = Instant::now() + Duration::from_secs(1);
    let mut last_data = Instant::now();
    while !stop.load(Relaxed) {
        if Instant::now() >= next_check {
            next_check = Instant::now() + Duration::from_secs(1);
            let current = default_device(&all).ok().map(|d| d.1);
            // Follow the default device; also the way back after it was unplugged.
            if current.as_deref() != capture.as_ref().map(|c| c.device.as_str()) {
                capture = open(&all).ok();
            }
        }
        match capture.as_ref().map(|c| c.drain(&mut analyser)) {
            Some(Ok(n)) if n > 0 => last_data = Instant::now(),
            Some(Err(_)) => capture = None,
            _ => {}
        }
        // Loopback delivers no packets at all when nothing plays, so silence has to be filled in.
        if last_data.elapsed() > Duration::from_millis(80) {
            analyser.ring.fill(0.0);
        }
        if Instant::now() >= next_frame {
            next_frame = (next_frame + STEP).max(Instant::now());
            let rate = capture.as_ref().map_or(48_000.0, |c| c.rate);
            if let Some(f) = analyser.frame(rate) {
                cb(&f.bins, f.level, f.bass);
            }
        }
        std::thread::sleep(Duration::from_millis(if analyser.active { 10 } else { 40 }));
    }
}

pub struct Loopback {
    stop: Arc<AtomicBool>,
    thread: Option<JoinHandle<()>>,
}

impl Loopback {
    /// `cb(bins, level, bass)` runs on the capture thread.
    pub fn start(cb: impl FnMut(&[f32; 48], f32, f32) + Send + 'static) -> Result<Loopback, String> {
        let stop = Arc::new(AtomicBool::new(false));
        let (tx, rx) = mpsc::channel();
        let flag = stop.clone();
        let thread = std::thread::spawn(move || unsafe {
            let com = CoInitializeEx(None, COINIT_MULTITHREADED);
            run(cb, &flag, &tx);
            if com.is_ok() {
                CoUninitialize();
            }
        });
        let me = Loopback { stop, thread: Some(thread) };
        rx.recv().map_err(|_| "Bộ nghe âm thanh dừng đột ngột. Hãy bật lại.".to_string())??;
        Ok(me)
    }
}

impl Drop for Loopback {
    fn drop(&mut self) {
        self.stop.store(true, Relaxed);
        if let Some(t) = self.thread.take() {
            let _ = t.join();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sine(hz: f32, amp: f32) -> Analyser {
        let mut a = Analyser::new();
        for i in 0..FFT {
            a.push(amp * (std::f32::consts::TAU * hz * i as f32 / 48_000.0).sin());
        }
        a
    }

    fn band_of(hz: f32) -> usize {
        (0..BANDS).find(|&b| hz < band_edge(b + 1)).unwrap()
    }

    #[test]
    fn a_sine_lands_in_its_band() {
        for hz in [60.0, 110.0, 440.0, 1000.0, 3150.0, 10_000.0] {
            let a = sine(hz, 0.5);
            let s = spectrum(&a.ring, 48_000.0);
            let peak = (0..BANDS).max_by(|&x, &y| s[x].total_cmp(&s[y])).unwrap();
            // The bass bands are narrower than an FFT bin, so allow the neighbour there.
            let slack = usize::from(hz < 300.0);
            assert!(peak.abs_diff(band_of(hz)) <= slack, "{hz} Hz: band {peak}, expected {}", band_of(hz));
            assert!(s[peak] > 0.3, "{hz} Hz: {}", s[peak]);
        }
    }

    #[test]
    fn silence_stops_after_the_bars_fall_and_sound_restarts() {
        let mut a = Analyser::new();
        assert!(a.frame(48_000.0).is_none());
        let mut a = sine(440.0, 0.5);
        let first = a.frame(48_000.0).unwrap();
        assert!(first.level > 0.0 && first.bins[band_of(440.0)] > 0.5);
        a.ring.fill(0.0);
        let mut frames = 0;
        let mut last = first;
        while let Some(f) = a.frame(48_000.0) {
            last = f;
            frames += 1;
            assert!(frames < 100);
        }
        assert!(frames > 5, "decay should take a while");
        assert!(last.bins.iter().all(|&v| v == 0.0) && last.level == 0.0);
        for i in 0..FFT {
            a.push((i as f32 * 0.1).sin());
        }
        assert!(a.frame(48_000.0).is_some());
    }

    #[test]
    fn bass_is_the_low_end() {
        let low = sine(80.0, 0.8).frame(48_000.0).unwrap();
        let high = sine(5000.0, 0.8).frame(48_000.0).unwrap();
        assert!(low.bass > 0.3 && high.bass < 0.1);
    }

    #[test]
    fn pcm_formats_decode() {
        assert_eq!(Sample::I16.read(&[0, 0x40]), 0.5);
        assert_eq!(Sample::I24.read(&[0, 0, 0xC0]), -0.5);
        assert_eq!(Sample::I32.read(&[0, 0, 0, 0x40]), 0.5);
    }
}
