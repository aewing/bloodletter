#!/bin/sh
# Puts the desktop app together as it is installed: the program, the interface, and Blood's compiler
# with the part of its library that a check needs. Run `tools/web-assets.sh` and build `web` first.
#   out/app            the installed tree, with bin, lib and share
#   out/*.deb          the same as a package that opens with a double-click
set -eu

cd "$(dirname "$0")/.."
export PATH="$HOME/.blood/bin:$PATH"
blood_version=$(sed -n 's/^ *toolchain: "\(.*\)"$/\1/p' workspace.blood)
version=$(sed -n 's/^pub const VERSION: str = "\(.*\)"$/\1/p' pkg/app/src/mcp.blood)
[ -n "$version" ] || { echo "package: no version in pkg/app/src/mcp.blood" >&2; exit 1; }
toolchain=$HOME/.blood/toolchains/v$blood_version
app=out/app

rm -rf "$app"
mkdir -p "$app/bin" "$app/lib/bloodletter/std-store" "$app/share/applications" "$app/share/icons/hicolor/scalable/apps" "$app/share/icons/hicolor/512x512/apps" "$app/share/doc/bloodletter"
# Blood packs relocations in a way that glibc can load only since 2.36, and Ubuntu 22.04 has 2.35.
BLOOD_NO_RELR=1 blood build pkg/desktop --release -o "$app/bin/bloodletter"

cp "$toolchain/blood" "$app/lib/bloodletter/"
cp "$toolchain/std-store/sysroot.k2" "$app/lib/bloodletter/std-store/"
# `proofs` would more than double the download. Blood makes them itself the first time, and the app
# sees to that while the learner reads. `std-archive` is for building programs.
(cd "$toolchain/std-store" && find k2-std -type f ! -path '*/proofs/*' ! -path '*/std-archive/*') | while read -r file; do
	mkdir -p "$app/lib/bloodletter/std-store/$(dirname "$file")"
	cp "$toolchain/std-store/$file" "$app/lib/bloodletter/std-store/$file"
done

# The page has its own compiler only on the website.
cp -R web/dist "$app/lib/bloodletter/pages"
rm -f "$app/lib/bloodletter/pages/assets/"*.zst "$app/lib/bloodletter/pages/offline.js"

cp pkg/desktop/linux/bloodletter.desktop "$app/share/applications/"
cp web/public/icon.svg "$app/share/icons/hicolor/scalable/apps/bloodletter.svg"
cp web/public/icon-512.png "$app/share/icons/hicolor/512x512/apps/bloodletter.png"
cat LICENSE "$toolchain/LICENSE" "$toolchain/THIRD-PARTY-NOTICES.md" "$toolchain/UNICODE-LICENSE.txt" web/dist/licenses.txt > "$app/share/doc/bloodletter/copyright"
chmod -R u+w,a+rX "$app"

# A .deb is an archive of two archives, so it needs no Debian tools.
case $(uname -m) in
	x86_64) arch=amd64 ;;
	aarch64) arch=arm64 ;;
	*) echo "package: no package for $(uname -m)" >&2; exit 1 ;;
esac
work=out/deb
rm -rf "$work"
mkdir -p "$work/control" "$work/data"
cp -R "$app" "$work/data/usr"
glibc=$(objdump -T "$app/bin/bloodletter" "$app/lib/bloodletter/blood" | grep -oE 'GLIBC_[0-9.]+' | sort -Vu | tail -1)
[ -n "$glibc" ] || { echo "package: can't tell which system library the programs need" >&2; exit 1; }
# This one has no number, so the line above doesn't see it.
if readelf -V "$app/bin/bloodletter" "$app/lib/bloodletter/blood" | grep -q GLIBC_ABI_DT_RELR; then
	echo "package: a program needs packed relocations, which glibc has only since 2.36" >&2; exit 1
fi
cat > "$work/control/control" <<END
Package: bloodletter
Version: $version
Architecture: $arch
Maintainer: Bloodletter <aewing@users.noreply.github.com>
Installed-Size: $(du -sk "$app" | cut -f1)
Depends: libc6 (>= ${glibc#GLIBC_}), libgtk-3-0t64 | libgtk-3-0, libwebkit2gtk-4.1-0
Section: education
Priority: optional
Homepage: https://github.com/aewing/bloodletter
Description: Learn to write Blood
 Lessons, exercises checked by the real compiler, the manual and an AI tutor.
END
printf '2.0\n' > "$work/debian-binary"
tar -C "$work/control" --owner=0 --group=0 -cJf "$work/control.tar.xz" .
tar -C "$work/data" --owner=0 --group=0 -c . | xz -T0 -6 > "$work/data.tar.xz"
rm -f "out/bloodletter_${version}_$arch.deb"
(cd "$work" && ar rc "../bloodletter_${version}_$arch.deb" debian-binary control.tar.xz data.tar.xz)
rm -rf "$work"
du -sh "$app" "out/bloodletter_${version}_$arch.deb"
