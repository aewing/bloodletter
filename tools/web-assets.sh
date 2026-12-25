#!/bin/sh
# Builds what the interface needs before Vite runs: the Svelte compiler written in Blood, our own
# WebAssembly module, and the manual of the pinned Blood version.
set -eu

runes_commit=33ce0e3438576b250955388dd76262576487419f

cd "$(dirname "$0")/.."
root=$PWD
export PATH="$HOME/.blood/bin:$PATH"

runes=${BLOOD_RUNES:-$root/out/blood-runes}
if [ -z "${BLOOD_RUNES:-}" ] && [ "$(git -C "$runes" rev-parse HEAD 2>/dev/null)" != "$runes_commit" ]; then
	rm -rf "$root/out/blood-runes"
	git init -q "$runes"
	git -C "$runes" fetch -q --depth 1 https://github.com/aewing/blood-runes.git "$runes_commit"
	git -C "$runes" checkout -q FETCH_HEAD
fi
# It is built with the Blood version it pins, which may be older than ours. Blood fetches that version,
# but only without asking if BLOOD_TOOLCHAIN_AUTO is 1.
runes_blood=$(sed -n 's/^ *toolchain: "\(.*\)"$/\1/p' "$runes/workspace.blood")
[ -f "$runes/npm/dist/runes.wasm" ] || (cd "$runes" && BLOOD_TOOLCHAIN=$runes_blood BLOOD_TOOLCHAIN_AUTO=1 sh tools/build-wasm.sh)

made=web/src/generated
mkdir -p "$made"
BLOOD_WASM_LD="$runes/npm/tools/wasm-ld" blood build bloodletter.web --release --target wasm32-unknown-unknown --emit cdylib -o "$made/study.wasm"
node tools/manual.mjs > "$made/manual.json"
printf 'export { compile, compileModule } from %s;\n' "'$runes/npm/src/index.js'" > "$made/svelte-compiler.js"
