//! Vietnamese lunar calendar at UTC+7, after Hồ Ngọc Đức's algorithm (astronomical new moons and solar longitude).
use serde::Serialize;
use std::f64::consts::PI;

const TZ: f64 = 7.0;

pub fn jd_from_date(d: i64, m: i64, y: i64) -> i64 {
    let a = (14 - m) / 12;
    let y = y + 4800 - a;
    let m = m + 12 * a - 3;
    d + (153 * m + 2) / 5 + 365 * y + y / 4 - y / 100 + y / 400 - 32045
}

/// Julian day (with fraction, UT) of the k-th new moon since 1900-01-01.
fn new_moon(k: f64) -> f64 {
    let t = k / 1236.85;
    let (t2, t3) = (t * t, t * t * t);
    let dr = PI / 180.0;
    let jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * t2 - 0.000000155 * t3
        + 0.00033 * ((166.56 + 132.87 * t - 0.009173 * t2) * dr).sin();
    let m = (359.2242 + 29.10535608 * k - 0.0000333 * t2 - 0.00000347 * t3) * dr;
    let mpr = (306.0253 + 385.81691806 * k + 0.0107306 * t2 + 0.00001236 * t3) * dr;
    let f = (21.2964 + 390.67050646 * k - 0.0016528 * t2 - 0.00000239 * t3) * dr;
    let c1 = (0.1734 - 0.000393 * t) * m.sin() + 0.0021 * (2.0 * m).sin() - 0.4068 * mpr.sin() + 0.0161 * (2.0 * mpr).sin()
        - 0.0004 * (3.0 * mpr).sin()
        + 0.0104 * (2.0 * f).sin()
        - 0.0051 * (m + mpr).sin()
        - 0.0074 * (m - mpr).sin()
        + 0.0004 * (2.0 * f + m).sin()
        - 0.0004 * (2.0 * f - m).sin()
        - 0.0006 * (2.0 * f + mpr).sin()
        + 0.0010 * (2.0 * f - mpr).sin()
        + 0.0005 * (2.0 * mpr + m).sin();
    let delta = if t < -11.0 {
        0.001 + 0.000839 * t + 0.0002261 * t2 - 0.00000845 * t3 - 0.000000081 * t * t3
    } else {
        -0.000278 + 0.000265 * t + 0.000262 * t2
    };
    jd1 + c1 - delta
}

/// Sun's ecliptic longitude in radians, 0..2π.
fn sun_longitude(jdn: f64) -> f64 {
    let t = (jdn - 2451545.0) / 36525.0;
    let t2 = t * t;
    let dr = PI / 180.0;
    let m = (357.52910 + 35999.05030 * t - 0.0001559 * t2 - 0.00000048 * t * t2) * dr;
    let l0 = 280.46645 + 36000.76983 * t + 0.0003032 * t2;
    let dl = (1.914600 - 0.004817 * t - 0.000014 * t2) * m.sin()
        + (0.019993 - 0.000101 * t) * (2.0 * m).sin()
        + 0.000290 * (3.0 * m).sin();
    ((l0 + dl) * dr).rem_euclid(2.0 * PI)
}

fn new_moon_day(k: i64) -> i64 {
    (new_moon(k as f64) + 0.5 + TZ / 24.0).floor() as i64
}

/// Which twelfth-of-a-half-turn the sun is in at local midnight starting `day`.
fn solar_term(day: i64) -> i64 {
    (sun_longitude(day as f64 - 0.5 - TZ / 24.0) / PI * 6.0).floor() as i64
}

/// First day of the lunar month holding the winter solstice of year `y`.
fn month11(y: i64) -> i64 {
    let off = jd_from_date(31, 12, y) - 2415021;
    let k = (off as f64 / 29.530588853).floor() as i64;
    let nm = new_moon_day(k);
    if solar_term(nm) >= 9 {
        new_moon_day(k - 1)
    } else {
        nm
    }
}

fn leap_offset(a11: i64) -> i64 {
    let k = ((a11 as f64 - 2415021.076998695) / 29.530588853 + 0.5).floor() as i64;
    let mut i = 1;
    let mut arc = solar_term(new_moon_day(k + i));
    loop {
        let last = arc;
        i += 1;
        arc = solar_term(new_moon_day(k + i));
        if arc == last || i >= 14 {
            break;
        }
    }
    i - 1
}

/// Solar date to (day, month, year, is leap month).
pub fn solar_to_lunar(d: i64, m: i64, y: i64) -> (i64, i64, i64, bool) {
    let day = jd_from_date(d, m, y);
    let k = ((day as f64 - 2415021.076998695) / 29.530588853).floor() as i64;
    let mut start = new_moon_day(k + 1);
    if start > day {
        start = new_moon_day(k);
    }
    let mut a11 = month11(y);
    let mut b11 = a11;
    let mut year;
    if a11 >= start {
        year = y;
        a11 = month11(y - 1);
    } else {
        year = y + 1;
        b11 = month11(y + 1);
    }
    let diff = (start - a11) / 29;
    let mut month = diff + 11;
    let mut leap = false;
    if b11 - a11 > 365 {
        let off = leap_offset(a11);
        if diff >= off {
            month = diff + 10;
            leap = diff == off;
        }
    }
    if month > 12 {
        month -= 12;
    }
    if month >= 11 && diff < 4 {
        year -= 1;
    }
    (day - start + 1, month, year, leap)
}

const CAN: [&str; 10] = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
const CHI: [&str; 12] = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];

fn can_chi(can: i64, chi: i64) -> String {
    format!("{} {}", CAN[can.rem_euclid(10) as usize], CHI[chi.rem_euclid(12) as usize])
}

#[derive(Serialize, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Lunar {
    pub day: i64,
    pub month: i64,
    pub year: i64,
    pub leap: bool,
    pub day_name: String,
    pub month_name: String,
    pub year_name: String,
    pub holidays: Vec<&'static str>,
    /// Ready to set: "mùng 4 tháng Mười một".
    pub text: String,
}

const MONTHS: [&str; 12] =
    ["Giêng", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy", "Tám", "Chín", "Mười", "Mười một", "Chạp"];

pub fn lunar(y: i64, m: i64, d: i64) -> Lunar {
    let (day, month, year, leap) = solar_to_lunar(d, m, y);
    let jd = jd_from_date(d, m, y);
    let mut holidays = Vec::new();
    let solar = [
        (1, 1, "Tết Dương lịch"),
        (14, 2, "Lễ Tình nhân"),
        (8, 3, "Quốc tế Phụ nữ"),
        (30, 4, "Ngày Giải phóng miền Nam"),
        (1, 5, "Quốc tế Lao động"),
        (1, 6, "Quốc tế Thiếu nhi"),
        (2, 9, "Quốc khánh"),
        (20, 10, "Ngày Phụ nữ Việt Nam"),
        (20, 11, "Ngày Nhà giáo Việt Nam"),
        (24, 12, "Đêm Giáng sinh"),
        (25, 12, "Lễ Giáng sinh"),
    ];
    holidays.extend(solar.iter().filter(|h| h.0 == d && h.1 == m).map(|h| h.2));
    if !leap {
        let by_moon = [
            (1, 1, "Tết Nguyên đán"),
            (2, 1, "Mùng 2 Tết"),
            (3, 1, "Mùng 3 Tết"),
            (15, 1, "Rằm tháng Giêng"),
            (10, 3, "Giỗ Tổ Hùng Vương"),
            (15, 4, "Lễ Phật Đản"),
            (5, 5, "Tết Đoan Ngọ"),
            (15, 7, "Lễ Vu Lan"),
            (15, 8, "Tết Trung Thu"),
            (23, 12, "Ông Công, Ông Táo"),
        ];
        holidays.extend(by_moon.iter().filter(|h| h.0 == day && h.1 == month).map(|h| h.2));
    }
    // New Year's Eve is whatever day comes before lunar 1/1: month 12 has 29 or 30 days.
    let next = crate::util::civil_from_days(jd + 1 - 2440588);
    if month == 12 && solar_to_lunar(i64::from(next.2), i64::from(next.1), next.0).0 == 1 {
        holidays.push("Giao thừa");
    }
    let prefix = if day <= 10 { "mùng " } else { "ngày " };
    let month_word = MONTHS[(month - 1).clamp(0, 11) as usize];
    Lunar {
        day,
        month,
        year,
        leap,
        day_name: can_chi(jd + 9, jd + 1),
        month_name: can_chi(year * 12 + month + 3, month + 1),
        year_name: can_chi(year + 6, year + 8),
        holidays,
        text: format!("{prefix}{day} tháng {month_word}{}", if leap { " nhuận" } else { "" }),
    }
}

/// `YYYY-MM-DD` of a day counted from 1970-01-01.
pub fn iso_date(day: u64) -> String {
    let (y, m, d) = crate::util::civil_from_days(day.min(1 << 30) as i64);
    format!("{y:04}-{m:02}-{d:02}")
}

/// `YYYY-MM-DD` within the range the formulas are good for.
pub fn parse_date(s: &str) -> Option<(i64, i64, i64)> {
    let mut parts = s.split('-').map(|p| p.parse::<i64>().ok());
    let (y, m, d) = (parts.next()??, parts.next()??, parts.next()??);
    let ok = (1800..=2199).contains(&y) && (1..=12).contains(&m) && (1..=31).contains(&d);
    let back = crate::util::civil_from_days(jd_from_date(d, m, y) - 2440588);
    (ok && parts.next().is_none() && back == (y, m as u32, d as u32)).then_some((y, m, d))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(s: &str) -> Lunar {
        let (y, m, d) = parse_date(s).unwrap();
        lunar(y, m, d)
    }

    #[test]
    fn known_days() {
        // Tết of several years, a leap month, and Trung Thu.
        for (date, year_name) in [("2024-02-10", "Giáp Thìn"), ("2025-01-29", "Ất Tỵ"), ("2026-02-17", "Bính Ngọ"), ("2027-02-06", "Đinh Mùi")] {
            let l = at(date);
            assert_eq!((l.day, l.month, l.year_name.as_str()), (1, 1, year_name), "{date}");
            assert!(l.holidays.contains(&"Tết Nguyên đán"));
        }
        // 2007 and 1985: Vietnam's Tết differs from China's.
        assert_eq!((at("2007-02-17").day, at("2007-02-17").month), (1, 1));
        assert_eq!((at("1985-01-21").day, at("1985-01-21").month), (1, 1));
        let leap = at("2025-07-25");
        assert_eq!((leap.day, leap.month, leap.leap), (1, 6, true));
        assert_eq!(at("2026-09-25").holidays, ["Tết Trung Thu"]);
        assert!(at("2026-02-16").holidays.contains(&"Giao thừa"));
        assert_eq!(at("2026-12-12").text, "mùng 4 tháng Mười một");
        assert_eq!(at("2024-01-01").day_name, "Giáp Tý");
        assert_eq!(parse_date("2026-02-30"), None);
        assert_eq!(parse_date("x"), None);
    }
}
