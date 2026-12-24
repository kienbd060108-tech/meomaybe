#!/bin/sh
# Builds the hook DLL on Linux and pins its hash in protocol.rs. Needs clang, lld and mingw-w64.
set -e
cd "$(dirname "$0")"
cc="clang++ --target=x86_64-w64-mingw32 -std=c++17 -O2 -DUNICODE -D_UNICODE -D_WIN32_WINNT=0x0A00 -fms-extensions -fno-rtti -fno-exceptions -Wall -Wno-ignored-pragmas -Wno-unknown-pragmas -Wno-pragma-pack"
tmp=$(mktemp -d)
$cc -c meomaybe-hook.cpp -o "$tmp/hook.o"
# Only here: these are the __try blocks around plain memory reads, and clang 18 crashes on the other file with it.
$cc -fasync-exceptions -c protocol_info.cpp -o "$tmp/info.o"
# uuid first: liboleacc also has an IID_IAccessible, and that one is a jump stub.
$cc -fuse-ld=lld -shared -static -s -Wl,--no-insert-timestamp -Wl,--subsystem,windows -o meomaybe-hook.dll "$tmp/hook.o" "$tmp/info.o" \
  -luuid -luser32 -lgdi32 -lcomctl32 -ldwmapi -luxtheme -loleacc -loleaut32 -lole32 -lmsimg32 -lshlwapi
rm -r "$tmp"
sha=$(sha256sum meomaybe-hook.dll | cut -d' ' -f1)
sed -i "s/DLL_SHA256: &str = \"[0-9a-f]*\"/DLL_SHA256: \&str = \"$sha\"/" ../crates/win/src/taskbar/protocol.rs
echo "$sha"
# The Start key's own little DLL, in Rust.
cd ..
cargo build -q --release -p mm-startkey --target x86_64-pc-windows-gnu
cp "${CARGO_TARGET_DIR:-target}/x86_64-pc-windows-gnu/release/mm_startkey.dll" hook/meomaybe-start.dll
