//! Which programs meomaybe must leave alone.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Protection {
    Free,
    /// Never opened by default; the user may opt in after a warning.
    Game,
    /// Anti-cheat processes: blocked for good, opt-in or not.
    AntiCheat,
}

/// Name prefixes, lower case.
const ANTI_CHEAT: [&str; 10] = [
    "vgc", "vgtray", "vgk", "vanguard", "easyanticheat", "beservice", "bedaisy", "faceit", "eac_launcher", "start_protected_game",
];

const GAMES: [&str; 37] = [
    "league of legends", "leagueclient", "leagueclientux", "leagueclientuxrender", "riotclientservices", "riotclientux",
    "valorant", "valorant-win64-shipping", "fortniteclient-win64-shipping", "cs2", "csgo", "dota2", "r5apex", "r5apex_dx12",
    "tslgame", "overwatch", "gta5", "gtav", "rdr2", "eldenring", "genshinimpact", "starrail", "zenlesszonezero",
    "rainbowsix", "rainbowsix_vulkan", "robloxplayerbeta", "minecraft.windows", "javaw", "rocketleague", "destiny2",
    "riotclientuxrender", "riotclientcrashhandler", "yuanshen", "escapefromtarkov", "cod", "modernwarfare", "crossfire",
];

/// `exe` may be a bare name or a full path.
pub fn protection(exe: &str) -> Protection {
    let name = exe.rsplit(['\\', '/']).next().unwrap_or(exe).trim().to_ascii_lowercase();
    let name = name.strip_suffix(".exe").unwrap_or(&name);
    if ANTI_CHEAT.iter().any(|p| name.starts_with(p)) {
        Protection::AntiCheat
    } else if GAMES.contains(&name) || name.ends_with("-win64-shipping") {
        Protection::Game
    } else {
        Protection::Free
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classes() {
        for a in ["vgc.exe", "VGTRAY.EXE", "BEService.exe", "faceitclient.exe", r"C:\x\EasyAntiCheat_EOS.exe"] {
            assert_eq!(protection(a), Protection::AntiCheat, "{a}");
        }
        for g in ["League of Legends.exe", "VALORANT-Win64-Shipping.exe", "cs2.exe", "Foo-Win64-Shipping.exe"] {
            assert_eq!(protection(g), Protection::Game, "{g}");
        }
        for f in ["chrome.exe", "Code.exe", "codium.exe", "explorer.exe", "spotify.exe"] {
            assert_eq!(protection(f), Protection::Free, "{f}");
        }
    }
}
