//! Frame times of every animated skin at 1920 x 48: `cargo run --release -p mm-paint --example bench`.
use mm_core::model::*;
use mm_paint::*;
use std::{path::Path, time::Instant};

fn main() {
    let data = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../data");
    let bar = Bar { width: 1920, height: 48, scale: 1.0, edge: Edge::Bottom, islands: vec![Rect::new(8.0, 0.0, 1904.0, 48.0)], quiet: vec![Rect::new(1780.0, 0.0, 130.0, 48.0)] };
    let bins = [0.5f32; 48];
    let mut cases: Vec<(String, Taskbar)> = ORNAMENTS
        .iter()
        .map(|o| (o.to_string(), Taskbar { ornament: Ornament { kind: o.to_string(), opacity: 1.0, ..Default::default() }, ..Default::default() }))
        .collect();
    let art = |kind, art: &str| Taskbar { material: Material { kind, art: art.into(), ..Default::default() }, ..Default::default() };
    cases.push(("eyes".into(), art(MaterialKind::Eyes, "eyes:violet-star")));
    cases.push(("anim".into(), art(MaterialKind::Anim, "anim:anim-tb-11")));
    cases.push(("visualizer".into(), Taskbar { visualizer: 0.7, ..Default::default() }));
    let mut out = vec![0u8; 1920 * 48 * 4];
    println!("{:<16}{:>9}{:>9}{:>9}", "", "build ms", "best ms", "median");
    for (name, tb) in cases {
        let mut skin = Skin::new(&tb, &Palette::default(), &data.join("taskbar"));
        let mut paint = |i: u64| {
            let t = Instant::now();
            assert!(skin.paint(&bar, &Clock { ms: i * 33, pointer: Some((i as f32 * 5.0, -200.0)), bins: &bins, ..Default::default() }, &mut out, 1920 * 4));
            t.elapsed().as_secs_f64() * 1000.0
        };
        let first = paint(0);
        // Two rounds of a GIF, so its frames are resampled before the clock starts.
        (1..120).for_each(|i| drop(vec![paint(i)]));
        let mut v: Vec<f64> = (120..520).map(paint).collect();
        // The machine is shared: the median tells more than the mean.
        v.sort_by(f64::total_cmp);
        println!("{name:<16}{first:>9.1}{:>9.2}{:>9.2}", v[0], v[v.len() / 2]);
    }
    for k in TRAILS {
        let mut fx = TrailFx::new(&Trail { kind: k.to_string(), amount: 1.0, ..Default::default() }, &Palette::default(), 1.3).unwrap();
        let mut buf = vec![0u8; (fx.side() * fx.side() * 4) as usize];
        let mut v = Vec::new();
        for i in 0..300 {
            let a = i as f32 * 0.1;
            let t = Instant::now();
            fx.step((900.0 + a.cos() * 160.0, 500.0 + a.sin() * 160.0), 0.016);
            fx.paint(&mut buf, fx.side() as usize * 4);
            v.push(t.elapsed().as_secs_f64() * 1000.0);
        }
        v.sort_by(f64::total_cmp);
        println!("trail {k:<12}{:>16.2}{:>9.2}", v[0], v[150]);
    }
}
