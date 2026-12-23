#!/bin/sh
# Builds Blood's own compiler as WebAssembly, so the website can check exercises without a server,
# and puts it in web/public/checker with the library it checks against. Takes a few minutes, so it
# only runs again when the Blood version or one of the files below changes.
set -eu

cd "$(dirname "$0")/.."
root=$PWD
export PATH="$HOME/.blood/bin:$PATH"
version=$(sed -n 's/^ *toolchain: "\(.*\)"$/\1/p' workspace.blood)
toolchain=$HOME/.blood/toolchains/v$version
out=$root/web/public/checker
made=$(cat "$0" tools/checker-pack.mjs checker/* | sha256sum | cut -c1-16)-$version

list=web/src/generated/checker.json
if [ -f "$out/checker.wasm.zst" ] && grep -q "\"made\":\"$made\"" "$list" 2>/dev/null; then
	exit 0
fi

# The compiler's sources, with our few changes. The library and the module get a workspace each: one
# that has just built a library takes that for its own and no longer sees the finished one.
work=$root/out/checker
src=$work/src
if [ ! -d "$src/.git" ]; then
	git init -q "$src"
	git -C "$src" sparse-checkout set --no-cone /compiler/ /std/ /pkg/binfmt/ /pkg/core/ /pkg/diff/ /pkg/verify/
fi
git -C "$src" fetch -q --depth 1 --filter=blob:none https://github.com/anomalyco/blood.git "refs/tags/v$version"
# The same commit that Blood checked its own packages against.
locked=$(sed -n 's/^ *commit: "\(.*\)"$/\1/p' package.lock | sort -u)
[ "$(git -C "$src" rev-parse FETCH_HEAD)" = "$locked" ] || { echo "checker: v$version isn't commit $locked, which package.lock names" >&2; exit 1; }
git -C "$src" checkout -q -f FETCH_HEAD
git -C "$src" apply "$root/checker/blood.patch"
[ ! -d "$work/std" ] || chmod -R u+w "$work/std"
rm -rf "$work/library" "$work/module" "$work/std"
mkdir "$work/library" "$work/module"
mv "$src/std" "$work/library/"
mv "$src/compiler" "$src/pkg" "$work/module/"
mkdir -p "$work/module/compiler/web" "$work/module/checker"
cp checker/check.blood "$work/module/compiler/web/"
cp checker/abi.blood checker/package.blood "$work/module/checker/"
echo 'Workspace { members: ["std"] }' > "$work/library/workspace.blood"
echo 'Workspace { members: ["compiler", "pkg/**", "checker"] }' > "$work/module/workspace.blood"

# Native functions a check never calls stay imports, which the page answers.
runes=${BLOOD_RUNES:-$root/.blood/blood-runes}
printf '#!/bin/sh\nexec "%s" "$@" --allow-undefined\n' "$runes/npm/tools/wasm-ld" > "$work/ld"
chmod +x "$work/ld"

# The module is compiled with the changed library, but checks exercises against the released one.
(cd "$work/library" && blood build --std-store "$work/std")
(cd "$work/module" && BLOOD_STD_STORE=$work/std BLOOD_WASM_LD=$work/ld BLOOD_OBJ_CACHE=0 \
	blood build checker --target wasm32-unknown-unknown --emit cdylib -o "$work/checker.wasm")

node tools/checker-pack.mjs "$work/checker.wasm" "$toolchain/std-store" "$version" "$made"
cat "$toolchain/LICENSE" "$toolchain/THIRD-PARTY-NOTICES.md" "$toolchain/UNICODE-LICENSE.txt" > "$out/licenses.txt"
