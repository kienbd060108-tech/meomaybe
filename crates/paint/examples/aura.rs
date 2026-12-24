//! Contact sheet and timing: `cargo run --release --example aura -- <out dir> [data/aura]`.
use mm_core::model::{Aura, AuraFlow, AuraShape};
use mm_paint::{motifs, AuraFx};
use std::time::Instant;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let dir = std::path::PathBuf::from(a.get(1).cloned().unwrap_or("/tmp/aura".into()));
    std::fs::create_dir_all(&dir).unwrap();
    let data = std::path::PathBuf::from(a.get(2).cloned().unwrap_or("data/aura".into()));
    let known = motifs(&data);
    let file: Vec<serde_json::Value> = std::fs::read(data.join("aura.json")).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default();
    let list: Vec<(String, Aura)> = if a.len() > 2 && !file.is_empty() {
        file.iter().map(|v| (v["id"].as_str().unwrap().to_string(), Aura { enabled: true, ..serde_json::from_value(v.clone()).unwrap() })).collect()
    } else {
        AuraShape::ALL.iter().map(|s| (format!("{s:?}"), Aura { enabled: true, shape: *s, flow: AuraFlow::Run, width: 90.0, strength: 1.0, colors: ["#ff5a3c", "#ffb84d", "#c24bff", "#38b6ff"].map(String::from).to_vec(), ..Default::default() })).collect()
    };
    let (w, h) = (1920usize, 1080usize);
    let bins: Vec<f32> = (0..48).map(|i| (i as f32 * 0.7).sin().abs() * (1.0 - i as f32 / 60.0)).collect();
    for (name, look) in list {
        let mut fx = AuraFx::new(&look, &known, w as u32, h as u32, 1.0).unwrap();
        let mut buf = vec![0u8; w * h * 4];
        let begin = Instant::now();
        for f in 0..5 {
            fx.step(9000 + f * 40, 0.7, &bins);
            for s in fx.strips() { fx.paint(&mut buf, s); }
        }
        let took = begin.elapsed().as_secs_f32() * 200.0;
        println!("{name:26} {took:5.1} ms  {} fps", fx.fps());
        let mut img = image::RgbaImage::new(w as u32, h as u32);
        for s in fx.strips() {
            fx.paint(&mut buf, s);
            for y in 0..s.3 { for x in 0..s.2 { let o = (y * s.2 + x) * 4; let p = &buf[o..o + 4]; let un = |v: u8| if p[3] == 0 { 0 } else { (v as u32 * 255 / p[3] as u32).min(255) as u8 }; img.put_pixel((s.0 + x) as u32, (s.1 + y) as u32, image::Rgba([un(p[2]), un(p[1]), un(p[0]), p[3]])); } }
        }
        img.save(dir.join(format!("{name}.png"))).unwrap();
    }
}
