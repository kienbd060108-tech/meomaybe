use mm_core::model::{Aura, AuraFlow, AuraShape, AuraSides};
use mm_paint::{motifs, AuraFx};
use std::path::Path;

fn data() -> std::path::PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../data/aura")
}

fn sum(fx: &mut AuraFx, ms: u64) -> u64 {
    fx.step(ms, 0.5, &[0.5; 48]);
    let mut total = 0;
    for s in fx.strips() {
        let mut buf = vec![7u8; s.2 * s.3 * 4];
        assert!(fx.paint(&mut buf, s));
        for p in buf.chunks(4) {
            assert!(p[..3].iter().all(|c| *c <= p[3].saturating_add(1)), "not premultiplied: {p:?}");
            total += p[3] as u64;
        }
        assert!(!fx.paint(&mut buf[4..], s), "a buffer too small is refused");
    }
    total
}

#[test]
fn every_shape_moves_every_way_on_odd_screens() {
    let known = motifs(&data());
    assert!(known.len() >= 40);
    for (i, shape) in AuraShape::ALL.iter().enumerate() {
        for (j, flow) in AuraFlow::ALL.iter().enumerate() {
            let sides = AuraSides::ALL[(i + j) % AuraSides::ALL.len()];
            let look = Aura { enabled: true, shape: *shape, flow: *flow, sides, width: 40.0, motif: known[(i * 8 + j) % known.len()].id.clone(), ..Default::default() };
            let mut fx = AuraFx::new(&look, &known, 641, 363, 1.25).unwrap();
            for ms in [0, 700, 7_199_990] {
                assert!(sum(&mut fx, ms) > 0, "{shape:?} {flow:?} {sides:?} is empty at {ms}");
            }
        }
    }
}

#[test]
fn a_silent_edge_stays_empty() {
    for (sides, lit) in [(AuraSides::Top, 0), (AuraSides::Bottom, 1)] {
        let mut fx = AuraFx::new(&Aura { enabled: true, sides, shape: AuraShape::Petals, flow: AuraFlow::Still, ..Default::default() }, &[], 640, 360, 1.0).unwrap();
        assert_eq!((fx.strips().len(), fx.fps()), (1, 0));
        fx.step(0, 0.0, &[]);
        let s = fx.strips()[0];
        let mut buf = vec![0; s.2 * s.3 * 4];
        fx.paint(&mut buf, s);
        // The corners belong to the edge that is lit: no notch.
        let row = if lit == 0 { 0 } else { s.3 - 1 };
        assert!((0..s.2).all(|x| buf[(row * s.2 + x) * 4 + 3] > 50), "{sides:?}");
    }
    assert!(AuraFx::new(&Aura::default(), &[], 1920, 1080, 1.0).is_none());
}

#[test]
fn the_shipped_presets_are_whole() {
    let known = motifs(&data());
    let list: Vec<serde_json::Value> = serde_json::from_slice(&std::fs::read(data().join("aura.json")).unwrap()).unwrap();
    assert!(list.len() >= 100);
    for v in list {
        let a: Aura = serde_json::from_value(v.clone()).unwrap_or_else(|e| panic!("{}: {e}", v["id"]));
        assert!(a.motif.is_empty() || known.iter().any(|m| m.id == a.motif && !m.paths.is_empty()), "{}", v["id"]);
        assert!(data().join(format!("thumbs/{}.webp", v["id"].as_str().unwrap())).is_file(), "{}", v["id"]);
    }
}
