#!/bin/sh
# Signs a disk image that `tools/package.sh` made, so that it opens on other Macs. Needs a Mac with a
# "Developer ID Application" certificate.
#   tools/sign-mac.sh IMAGE OUT [PROFILE]
# With PROFILE, a login saved by `xcrun notarytool store-credentials`, Apple also checks the image.
set -eu

image=$1
out=$2
profile=${3:-}
identity=$(security find-identity -v -p codesigning | sed -n 's/.*\([0-9A-F]\{40\}\) "Developer ID Application: .*/\1/p' | sort -u)
[ "$(printf '%s\n' "$identity" | grep -c .)" = 1 ] || { echo "sign-mac: expected one Developer ID Application certificate" >&2; exit 1; }

work=$(mktemp -d)
trap 'hdiutil detach -quiet "$work/in" 2>/dev/null || true; rm -rf "$work"' EXIT
mkdir "$work/in" "$work/new"
hdiutil attach -quiet -nobrowse -readonly -mountpoint "$work/in" "$image"
cp -R "$work/in/Bloodletter.app" "$work/new/"
hdiutil detach -quiet "$work/in"
ln -s /Applications "$work/new/Applications"
app=$work/new/Bloodletter.app

# Blood accepts its library only if its own file is the one that the library was made with. It ignores
# what a signature says but not how much room it takes, so the new one has to be as big as the old one.
blood=$app/Contents/Resources/lib/bloodletter/blood
room() { otool -l "$blood" | awk '$2 == "LC_CODE_SIGNATURE" { found = 1 } found && $1 == "datasize" { print $2; exit }'; }
sign_blood() { codesign --force --options runtime --timestamp --pagesize 4096 --signature-size "$1" --sign "$identity" "$blood"; }
want=$(room)
sign_blood 18000
got=$(room)
[ "$got" = "$want" ] || sign_blood $((18000 + want - got))
[ "$(room)" = "$want" ] || { echo "sign-mac: the signature takes $(room) bytes instead of $want" >&2; exit 1; }

# The app last: its signature covers the program inside.
codesign --force --options runtime --timestamp --sign "$identity" "$app"
codesign --verify --deep --strict "$app"
mkdir "$work/home"
env -i HOME="$work/home" PATH=/usr/bin:/bin "$app/Contents/MacOS/bloodletter" verify > "$work/verify" || { tail -5 "$work/verify" >&2; exit 1; }
! grep -q '^FAIL' "$work/verify" || { grep -A2 '^FAIL' "$work/verify" | head >&2; exit 1; }
echo "$(grep -c '^ok' "$work/verify") checks passed after signing"
rm -f "$out"
hdiutil create -quiet -volname Bloodletter -srcfolder "$work/new" -format UDZO "$out"
codesign --timestamp --sign "$identity" "$out"
if [ -n "$profile" ]; then
	xcrun notarytool submit "$out" --keychain-profile "$profile" --wait
	xcrun stapler staple "$out"
	spctl --assess --type open --context context:primary-signature --verbose "$out"
fi
shasum -a 256 "$out"
