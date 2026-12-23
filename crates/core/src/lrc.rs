//! LRC lyrics: `[mm:ss.xx]` lines, several stamps per line, `[offset:ms]`, enhanced word stamps removed.
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Line {
    /// Milliseconds from the start of the track.
    pub t: i64,
    pub text: String,
}

fn stamp(s: &str) -> Option<i64> {
    let (m, s) = s.split_once(':')?;
    let m: i64 = m.trim().parse().ok()?;
    let secs: f64 = s.trim().replace(':', ".").parse().ok()?;
    ((0..1000).contains(&m) && (0.0..60.0).contains(&secs)).then(|| m * 60_000 + (secs * 1000.0).round() as i64)
}

fn strip_words(s: &str) -> String {
    let mut out = String::new();
    let mut rest = s;
    while let Some(open) = rest.find('<') {
        let (head, tail) = rest.split_at(open);
        out.push_str(head);
        match tail.find('>').filter(|&end| stamp(&tail[1..end]).is_some()) {
            Some(end) => rest = &tail[end + 1..],
            None => {
                out.push('<');
                rest = &tail[1..];
            }
        }
    }
    out.push_str(rest);
    out.split_whitespace().collect::<Vec<_>>().join(" ")
}

pub fn parse(src: &str) -> Vec<Line> {
    let mut offset = 0i64;
    let mut lines = Vec::new();
    for raw in src.lines().take(5000) {
        let mut rest = raw.trim().trim_start_matches('\u{feff}');
        let mut times = Vec::new();
        while let Some(body) = rest.strip_prefix('[') {
            let Some(end) = body.find(']') else { break };
            let tag = &body[..end];
            if let Some(t) = stamp(tag) {
                times.push(t);
            } else if let Some(v) = tag.strip_prefix("offset:") {
                offset = v.trim().parse().unwrap_or(0);
            } else if !tag.contains(':') {
                break;
            }
            rest = &body[end + 1..];
        }
        let text = strip_words(rest);
        lines.extend(times.into_iter().map(|t| Line { t, text: text.clone() }));
    }
    // A positive offset makes lyrics appear sooner.
    for l in &mut lines {
        l.t = (l.t - offset).max(0);
    }
    lines.sort_by_key(|l| l.t);
    lines
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stamps_offset_and_words() {
        let got = parse("[ar:x]\n[offset:500]\n[00:12.50][01:00]<00:12.60>Đèn <00:13.00>khuya a<b\n[00:01.00]\nplain\n");
        let want = [(500, ""), (12_000, "Đèn khuya a<b"), (59_500, "Đèn khuya a<b")];
        assert_eq!(got, want.map(|(t, s)| Line { t, text: s.into() }));
    }
}
