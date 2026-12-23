use mm_core::model::*;
use mm_paint::*;
use std::path::{Path, PathBuf};

fn data() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../data")
}
fn skin(tb: &Taskbar) -> Skin {
    Skin::new(tb, &Palette::default(), &data().join("taskbar"))
}
/// Three islands along the bar with gaps between them.
fn bar(edge: Edge, thick: u32, scale: f32) -> Bar {
    let (long, t) = (640u32, thick as f32 - 4.0);
    let up = matches!(edge, Edge::Left | Edge::Right);
    let islands = [(6.0, 120.0), (140.5, 330.0), (480.0, 152.5)].map(|(a, l)| if up { Rect::new(2.0, a, t, l) } else { Rect::new(a, 2.0, l, t) });
    let (width, height) = if up { (thick, long) } else { (long, thick) };
    Bar { width, height, scale, edge, quiet: vec![islands[2]], islands: islands.to_vec() }
}
fn render(tb: &Taskbar, b: &Bar, ms: u64) -> Vec<u8> {
    let stride = b.width as usize * 4 + 12;
    let mut out = vec![0u8; stride * b.height as usize];
    let bins = [0.8f32; 48];
    let marks = [Mark { rect: b.islands[1], focus: 1.0 }, Mark { rect: b.islands[0], focus: 0.0 }];
    let c = Clock { ms, pointer: Some((300.0, -40.0)), bins: &bins, hover: Some(b.islands[0]), marks: &marks };
    assert!(skin(tb).paint(b, &c, &mut out, stride));
    check(&out, b, stride);
    out
}
/// Nothing outside the islands, colour never above alpha, padding untouched.
fn check(out: &[u8], b: &Bar, stride: usize) {
    for (y, row) in out.chunks(stride).enumerate() {
        for (x, p) in row.chunks_exact(4).enumerate() {
            let (fx, fy) = (x as f32 + 0.5, y as f32 + 0.5);
            let inside = x < b.width as usize && b.islands.iter().any(|r| fx > r.x - 1.0 && fx < r.x + r.w + 1.0 && fy > r.y - 1.0 && fy < r.y + r.h + 1.0);
            assert!(inside || p == [0; 4], "paint outside the islands at {x},{y}: {p:?}");
            assert!(p[0].max(p[1]).max(p[2]) <= p[3], "not premultiplied at {x},{y}: {p:?}");
        }
    }
}
fn loud() -> Taskbar {
    Taskbar {
        shape: Shape::Islands,
        visualizer: 0.8,
        rim: Rim { glow: 0.7, opacity: 1.0, ..Default::default() },
        indicator: Indicator { style: IndicatorStyle::Glow, color: "#ff8800".into() },
        ..Default::default()
    }
}

#[test]
fn every_shape_rim_and_material_at_every_size() {
    let sizes = [(24, 1.0), (40, 1.0), (72, 1.5), (128, 2.5)];
    for (i, &shape) in Shape::ALL.iter().enumerate() {
        for (j, &style) in RimStyle::ALL.iter().enumerate() {
            let mut tb = loud();
            (tb.shape, tb.rim.style) = (shape, style);
            tb.material.kind = [MaterialKind::Clear, MaterialKind::Glass, MaterialKind::Acrylic, MaterialKind::Tint][(i + j) % 4];
            tb.indicator.style = IndicatorStyle::ALL[j % IndicatorStyle::ALL.len()];
            for k in 0..2 {
                let (t, s) = sizes[(i + j * 2 + k * 2) % 4];
                render(&tb, &bar(Edge::ALL[(i + j + k) % 4], t, s), 900);
            }
        }
    }
}

#[test]
fn every_ornament_moves_or_stays_as_announced() {
    assert_eq!(ORNAMENTS.len(), 20);
    for (i, id) in ORNAMENTS.iter().enumerate() {
        let mut tb = Taskbar { shape: Shape::Islands, ..Default::default() };
        tb.ornament = Ornament { kind: id.to_string(), opacity: 1.0, ..Default::default() };
        for (t, s) in [(24, 1.0), (128, 2.5)] {
            render(&tb, &bar(Edge::ALL[(i + t as usize / 64) % 4], t, s), 5000);
        }
        let b = Bar { quiet: vec![], islands: vec![Rect::new(0.0, 0.0, 640.0, 48.0)], ..bar(Edge::Bottom, 48, 1.0) };
        let plain = render_one(&Taskbar::default(), &b, 0);
        assert_ne!(plain, render_one(&tb, &b, 0), "{id} paints nothing");
        let seen = [600, 1700, 2900, 4100, 5300].iter().any(|&ms| render_one(&tb, &b, ms) != render_one(&tb, &b, 0));
        assert_eq!(seen, skin(&tb).animated().is_some(), "{id}");
    }
    assert_eq!(skin(&Taskbar { ornament: Ornament { kind: "no-such".into(), ..Default::default() }, ..Default::default() }).animated(), None);
}
fn render_one(tb: &Taskbar, b: &Bar, ms: u64) -> Vec<u8> {
    let mut out = vec![0u8; (b.width * b.height * 4) as usize];
    assert!(skin(tb).paint(b, &Clock { ms, ..Default::default() }, &mut out, b.width as usize * 4));
    out
}

#[test]
fn quiet_areas_hush_ornaments() {
    let mut tb = Taskbar { shape: Shape::Rounded, ..Default::default() };
    let whole = Rect::new(0.0, 0.0, 640.0, 48.0);
    let mut b = Bar { quiet: vec![], islands: vec![whole], ..bar(Edge::Bottom, 48, 1.0) };
    let plain = render_one(&tb, &b, 0);
    for id in ["carbon", "chequer"] {
        tb.ornament = Ornament { kind: id.into(), opacity: 1.0, ..Default::default() };
        let diff = |a: &[u8]| a.iter().zip(&plain).map(|(a, b)| a.abs_diff(*b) as u64).sum::<u64>();
        b.quiet = vec![];
        let full = diff(&render_one(&tb, &b, 0));
        b.quiet = vec![whole];
        let soft = diff(&render_one(&tb, &b, 0));
        assert!(soft * 100 < full * 40, "{id}: {soft} of {full}");
    }
}

#[test]
fn eyes_pictures_and_animations() {
    assert_eq!(EYES.len(), 8);
    for (i, id) in EYES.iter().enumerate() {
        let mut tb = loud();
        tb.material = Material { kind: MaterialKind::Eyes, art: format!("eyes:{id}"), pos_x: i as f32 / 7.0, ..Default::default() };
        assert!(skin(&tb).animated().is_some());
        for (e, t, s) in [(Edge::Bottom, 48, 1.0), (Edge::Left, 62, 1.0), (Edge::Top, [24, 128][i % 2], 2.0)] {
            render(&tb, &bar(e, t, s), 3000);
        }
    }
    let mut tb = loud();
    (tb.visualizer, tb.material.kind) = (0.0, MaterialKind::Image);
    for (i, &fit) in Fit::ALL.iter().enumerate() {
        for (art, zoom) in [("art:tb-anime-01", 1.0), ("tb-dark-04", 0.3), ("art:../../secret", 1.0), ("file:/no/such.png", 2.0)] {
            tb.material = Material { kind: MaterialKind::Image, art: art.into(), fit, zoom, pos_x: 0.9, ..Default::default() };
            render(&tb, &bar(Edge::ALL[i % 4], 48, 1.0), 0);
        }
    }
    assert_eq!(skin(&tb).animated(), None);
    tb.material = Material { kind: MaterialKind::Anim, art: "anim:anim-tb-11".into(), ..Default::default() };
    let fps = skin(&tb).animated().expect("a GIF moves");
    assert!((5..=30).contains(&fps));
    let b = bar(Edge::Bottom, 48, 1.0);
    assert_ne!(render_one(&tb, &b, 0), render_one(&tb, &b, 700));
}

#[test]
fn a_picture_without_its_black_border() {
    // The right end of this file carries a leftover black bar.
    let mut tb = Taskbar { shape: Shape::Full, rim: Rim { style: RimStyle::None, ..Default::default() }, ..Default::default() };
    tb.material = Material { kind: MaterialKind::Image, art: "art:tb-anime-01".into(), ..Default::default() };
    let b = Bar { width: 960, height: 48, scale: 1.0, edge: Edge::Bottom, islands: vec![Rect::new(0.0, 0.0, 960.0, 48.0)], quiet: vec![] };
    let out = render_one(&tb, &b, 0);
    let last = &out[(24 * 960 + 955) * 4..][..3];
    assert!(last.iter().any(|&v| v > 40), "{last:?}");
}

#[test]
fn gaze_follows_the_pointer() {
    let mut tb = Taskbar { shape: Shape::Rounded, ..Default::default() };
    tb.material = Material { kind: MaterialKind::Eyes, art: "eyes:azure".into(), ..Default::default() };
    let b = Bar { quiet: vec![], islands: vec![Rect::new(0.0, 0.0, 640.0, 48.0)], ..bar(Edge::Bottom, 48, 1.0) };
    let look = |x: f32| {
        let mut s = skin(&tb);
        let mut out = vec![0u8; 640 * 48 * 4];
        for i in 0..25 {
            s.paint(&b, &Clock { ms: i * 33, pointer: Some((x, 24.0)), ..Default::default() }, &mut out, 640 * 4);
        }
        // Mean x of saturated blue pixels: the irises (B over R by far, and bright).
        let hit: Vec<f32> = out.chunks_exact(4).enumerate().filter(|(_, p)| p[0] as i32 - p[2] as i32 > 110).map(|(i, _)| (i % 640) as f32).collect();
        assert!(hit.len() > 50);
        hit.iter().sum::<f32>() / hit.len() as f32
    };
    assert!(look(3000.0) - look(-3000.0) > 6.0);
}

#[test]
fn blinks_are_short_uneven_and_never_stop() {
    let mut b = Blink::new(3);
    let (mut starts, mut shut, mut longest, mut was) = (Vec::new(), 0.0f32, 0.0f32, false);
    for i in 0..60_000 {
        let c = b.at(i as f32 * 0.01);
        assert!((0.0..=1.0).contains(&c));
        if c > 0.0 && !was {
            starts.push(i as f32 * 0.01);
        }
        was = c > 0.0;
        shut = if was { shut + 0.01 } else { 0.0 };
        longest = longest.max(shut);
    }
    assert!(longest <= Blink::DOWN + Blink::HOLD + Blink::UP + 0.03, "{longest}");
    let gaps: Vec<f32> = starts.windows(2).map(|w| w[1] - w[0]).collect();
    assert!(gaps.iter().all(|g| (0.2..7.5).contains(g)), "{gaps:?}");
    assert!(gaps.iter().any(|&g| g < 0.6) && gaps.iter().any(|&g| g > 5.0));
    // The clock may jump, forwards after sleep or back to zero.
    for t in [90_000.0, 0.0] {
        assert!((0..1000).any(|i| b.at(t + i as f32 * 0.01) > 0.9));
    }
}

#[test]
fn bad_input_is_refused() {
    let mut s = skin(&Taskbar::default());
    let good = bar(Edge::Bottom, 48, 1.0);
    let mut out = vec![7u8; 640 * 48 * 4];
    let c = Clock::default();
    assert!(!s.paint(&good, &c, &mut out[1..], 640 * 4));
    assert!(!s.paint(&good, &c, &mut out, 100));
    assert!(!s.paint(&Bar { width: 0, ..good.clone() }, &c, &mut out, 640 * 4));
    assert!(!s.paint(&Bar { scale: f32::NAN, ..good.clone() }, &c, &mut out, 640 * 4));
    assert!(out.iter().all(|&b| b == 7));
    // Odd islands: off the surface, empty, not a number. Nothing breaks.
    let odd = vec![Rect::new(-50.0, -9.0, 90.0, 99.0), Rect::new(600.0, 3.0, 200.0, 90.0), Rect::new(f32::NAN, 0.0, 9.0, 9.0), Rect::default()];
    for id in ORNAMENTS {
        let mut tb = loud();
        tb.ornament.kind = id.to_string();
        assert!(skin(&tb).paint(&Bar { islands: odd.clone(), ..good.clone() }, &c, &mut out, 640 * 4));
    }
    assert!(s.paint(&Bar { islands: vec![], ..good }, &c, &mut out, 640 * 4));
    assert!(out.iter().all(|&b| b == 0));
}

#[test]
fn chibi_stay_on_the_floor_and_apart() {
    let ids: Vec<String> = ["anime", "../x", "missing", "pochita-pup", "miku-idol"].map(String::from).into();
    let cast = |seed| Chibis::new(&ids, &data().join("chibi"), 64, 1.0, seed);
    let mut c = cast(1);
    assert_eq!(c.sprites.len(), 3);
    let w: Vec<i32> = c.sprites.iter().map(|s| s.width as i32).collect();
    let (mut hops, mut turned, mut faces) = (0, false, Vec::new());
    for i in 0..9000 {
        let p = c.step(0.033, 900.0, 90).to_vec();
        for q in &p {
            assert!(q.x >= 0 && q.x + w[q.sprite] <= 900 && q.y <= 26 && q.frame < 4);
            hops += (q.y < 26) as u32;
        }
        turned |= i > 0 && faces != p.iter().map(|q| q.flip).collect::<Vec<_>>();
        faces = p.iter().map(|q| q.flip).collect();
        let mut mid: Vec<(i32, i32)> = p.iter().map(|q| (q.x + w[q.sprite] / 2, w[q.sprite])).collect();
        mid.sort();
        assert!(mid.windows(2).all(|m| m[1].0 - m[0].0 >= (m[0].1 + m[1].1) / 4), "walkers inside each other: {mid:?}");
    }
    assert!(hops > 0 && turned);
    let (mut a, mut b) = (cast(5), cast(5));
    assert!((0..500).all(|_| a.step(0.033, 500.0, 80) == b.step(0.033, 500.0, 80)));
    let mut out = vec![9u8; 500 * 80 * 4];
    assert!(a.paint(&mut out, 500, 80, 2000));
    assert!(out.chunks_exact(4).all(|p| p[..3].iter().all(|v| *v <= p[3])) && out.iter().any(|v| *v > 0));
    // A bar narrower than a sprite must not panic.
    a.step(0.033, 10.0, 80);
    assert!(a.paint(&mut out, 10, 80, 40));
}

#[test]
fn trails_settle_after_the_pointer_stops() {
    for k in TRAILS {
        for (color, scale) in [("", 1.0), ("#ff0066", 2.5)] {
            let t = Trail { kind: k.to_string(), amount: 1.0, color: color.into(), ..Default::default() };
            let mut fx = TrailFx::new(&t, &Palette::default(), scale).expect(k);
            assert!(fx.settled() && fx.side() <= MAX_TILE);
            let n = fx.side() as usize;
            let mut out = vec![0u8; n * n * 4];
            for i in 0..24 {
                fx.step((500.0 + i as f32 * 22.0, 400.0 + (i as f32 * 0.4).sin() * 50.0), 0.016);
            }
            assert!(fx.paint(&mut out, n * 4) && !fx.settled(), "{k}");
            assert!(out.chunks_exact(4).all(|p| p[..3].iter().all(|v| *v <= p[3])), "{k} not premultiplied");
            assert!(out.iter().any(|v| *v > 30), "{k} paints nothing");
            assert!((0..n).all(|i| out[i * 4 + 3] == 0 && out[i * n * 4 + 3] == 0), "{k} is cut at the tile border");
            let rest = (0..400).find(|_| {
                fx.step((1006.0, 400.0), 0.016);
                fx.settled()
            });
            assert!(rest.is_some(), "{k} never settles");
        }
    }
    assert!(TrailFx::new(&Trail::default(), &Palette::default(), 1.0).is_none());
}
