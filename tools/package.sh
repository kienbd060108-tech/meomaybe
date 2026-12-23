#!/bin/sh
# Builds the UI and the Windows program, then writes a clean ZIP. Usage: tools/package.sh <out.zip>
set -e
cd "$(dirname "$0")/.."
OUT=$(realpath -m "${1:-meomaybe-7.zip}")
T=${CARGO_TARGET_DIR:-target}
(cd ui && npx vite build --logLevel error)
# No trace of the machine that built it.
export RUSTFLAGS="--remap-path-prefix=$HOME/.cargo/registry/src=crates --remap-path-prefix=$PWD=meomaybe"
touch app/build.rs # the pages are embedded at compile time
CARGO_TARGET_DIR=$T cargo build --release -p meomaybe --target x86_64-pc-windows-gnu -j1
S=$(mktemp -d); D="$S/meomaybe"; mkdir "$D"
cp "$T/x86_64-pc-windows-gnu/release/meomaybe.exe" "$T/x86_64-pc-windows-gnu/release/WebView2Loader.dll" tools/dist/* "$D"
cp -r data "$D/data"
rm -f "$D/data/wallpapers/scenes-old.json" "$D/data/live/_kit/check.py"
rm -f "$OUT"; (cd "$S" && zip -qr9 "$OUT" meomaybe)
rm -rf "$S"
ls -la "$OUT"
