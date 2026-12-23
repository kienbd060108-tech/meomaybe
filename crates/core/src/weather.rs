//! Open-Meteo: URLs and parsing. No key needed.
use serde_json::{json, Value};

/// WMO weather code to Vietnamese words and an icon key.
pub fn wmo(code: i64, day: bool) -> (&'static str, &'static str) {
    let (text, icon) = match code {
        0 => ("Trời quang", "clear"),
        1 => ("Ít mây", "clear"),
        2 => ("Mây rải rác", "partly"),
        3 => ("Nhiều mây", "cloudy"),
        45 => ("Sương mù", "fog"),
        48 => ("Sương mù đóng băng", "fog"),
        51 => ("Mưa phùn nhẹ", "drizzle"),
        53 => ("Mưa phùn", "drizzle"),
        55 => ("Mưa phùn dày", "drizzle"),
        56 => ("Mưa phùn lạnh buốt", "sleet"),
        57 => ("Mưa phùn đóng băng", "sleet"),
        61 => ("Mưa nhỏ", "rain"),
        63 => ("Mưa vừa", "rain"),
        65 => ("Mưa to", "rain"),
        66 => ("Mưa lạnh đóng băng", "sleet"),
        67 => ("Mưa to đóng băng", "sleet"),
        71 => ("Tuyết nhẹ", "snow"),
        73 => ("Tuyết vừa", "snow"),
        75 => ("Tuyết dày", "snow"),
        77 => ("Hạt tuyết", "snow"),
        80 => ("Mưa rào nhẹ", "showers"),
        81 => ("Mưa rào", "showers"),
        82 => ("Mưa rào rất to", "showers"),
        85 => ("Mưa tuyết nhẹ", "snow"),
        86 => ("Mưa tuyết to", "snow"),
        95 => ("Dông", "storm"),
        96 => ("Dông kèm mưa đá", "storm"),
        99 => ("Dông kèm mưa đá to", "storm"),
        _ => ("Chưa rõ", "unknown"),
    };
    let icon = match (icon, day) {
        ("clear", false) => "clear-night",
        ("partly", false) => "partly-night",
        _ => icon,
    };
    (text, icon)
}

pub fn forecast_url(lat: f64, lon: f64, fahrenheit: bool) -> String {
    format!(
        "https://api.open-meteo.com/v1/forecast?latitude={lat:.4}&longitude={lon:.4}\
         &current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day\
         &hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset\
         &timezone=auto&forecast_days=7{}",
        if fahrenheit { "&temperature_unit=fahrenheit" } else { "" }
    )
}

/// The `weather` event payload (without `stale`) and the place's UTC offset in seconds.
pub fn parse_forecast(city: &str, body: &[u8]) -> Option<(Value, i64)> {
    let v: Value = serde_json::from_slice(body).ok()?;
    let c = v.get("current")?;
    let code = c.get("weather_code")?.as_i64()?;
    let (text, icon) = wmo(code, c.get("is_day").and_then(Value::as_i64) != Some(0));
    let at = |section: &str, key: &str, i: usize| v[section][key].get(i).cloned().unwrap_or(Value::Null);
    let days: Vec<Value> = (0..v["daily"]["time"].as_array().map_or(0, Vec::len).min(7))
        .map(|i| {
            json!({"date": at("daily", "time", i), "min": at("daily", "temperature_2m_min", i),
                "max": at("daily", "temperature_2m_max", i), "code": at("daily", "weather_code", i)})
        })
        .collect();
    // ISO local times compare as text; start at the current hour.
    let now_hour = c.get("time").and_then(Value::as_str).and_then(|t| t.get(..13)).unwrap_or("");
    let times = v["hourly"]["time"].as_array().cloned().unwrap_or_default();
    let hours: Vec<Value> = times
        .iter()
        .enumerate()
        .filter_map(|(i, t)| {
            let t = t.as_str()?;
            (t.get(..13)? >= now_hour).then(|| {
                let h: u32 = t.get(11..13).and_then(|h| h.parse().ok()).unwrap_or(0);
                json!({"h": h, "temp": at("hourly", "temperature_2m", i), "code": at("hourly", "weather_code", i)})
            })
        })
        .take(24)
        .collect();
    let out = json!({
        "city": city, "temp": c["temperature_2m"], "feels": c["apparent_temperature"], "code": code,
        "text": text, "icon": icon, "wind": c["wind_speed_10m"], "humidity": c["relative_humidity_2m"],
        "sunrise": at("daily", "sunrise", 0), "sunset": at("daily", "sunset", 0), "days": days, "hours": hours,
    });
    Some((out, v["utc_offset_seconds"].as_i64().unwrap_or(7 * 3600)))
}

pub fn geocode_url(q: &str) -> String {
    format!("https://geocoding-api.open-meteo.com/v1/search?name={}&count=8&language=vi", crate::util::url_encode(q))
}

pub fn parse_geocode(body: &[u8]) -> Option<Vec<Value>> {
    let v: Value = serde_json::from_slice(body).ok()?;
    let list = v.get("results").and_then(Value::as_array).cloned().unwrap_or_default();
    Some(
        list.iter()
            .filter_map(|r| {
                Some(json!({"name": r.get("name")?.as_str()?, "admin": r["admin1"].as_str().unwrap_or(""),
                    "country": r["country"].as_str().unwrap_or(""), "lat": r.get("latitude")?.as_f64()?, "lon": r.get("longitude")?.as_f64()?}))
            })
            .collect(),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    const FIXTURE: &str = r#"{"utc_offset_seconds":25200,"current":{"time":"2026-12-23T14:15","temperature_2m":22.4,
      "apparent_temperature":23.0,"relative_humidity_2m":68,"wind_speed_10m":7.2,"weather_code":61,"is_day":1},
      "hourly":{"time":["2026-12-23T13:00","2026-12-23T14:00","2026-12-23T15:00"],"temperature_2m":[21,22,23],"weather_code":[3,61,0]},
      "daily":{"time":["2026-12-23","2026-12-24"],"weather_code":[61,3],"temperature_2m_max":[24,25],"temperature_2m_min":[18,19],
      "sunrise":["2026-12-23T06:31","2026-12-24T06:31"],"sunset":["2026-12-23T17:21","2026-12-24T17:22"]}}"#;

    #[test]
    fn forecast_shape() {
        let (w, off) = parse_forecast("Hà Nội", FIXTURE.as_bytes()).unwrap();
        assert_eq!(off, 25200);
        assert_eq!((w["text"].as_str(), w["icon"].as_str()), (Some("Mưa nhỏ"), Some("rain")));
        assert_eq!(w["hours"].as_array().unwrap().len(), 2);
        assert_eq!(w["hours"][0]["h"], 14);
        assert_eq!(w["days"][1]["max"], 25);
        assert_eq!(w["sunset"], "2026-12-23T17:21");
        assert!(parse_forecast("x", b"{}").is_none());
    }

    #[test]
    fn every_wmo_code_has_words() {
        for c in [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99] {
            assert_ne!(wmo(c, true).1, "unknown", "{c}");
        }
        assert_eq!(wmo(0, false).1, "clear-night");
    }

    #[test]
    fn geocoding() {
        let got = parse_geocode(r#"{"results":[{"name":"Đà Lạt","latitude":11.9,"longitude":108.4,"country":"Việt Nam","admin1":"Lâm Đồng"}]}"#.as_bytes()).unwrap();
        assert_eq!(got[0]["admin"], "Lâm Đồng");
        assert_eq!(parse_geocode(b"{}").unwrap().len(), 0);
        assert!(geocode_url("Đà Lạt").contains("name=%C4%90%C3%A0%20L"));
    }
}
