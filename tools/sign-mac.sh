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
# The inner program first: the signature of the app covers it.
codesign --force --options runtime --timestamp --sign "$identity" "$app/Contents/Resources/lib/bloodletter/blood"
codesign --force --options runtime --timestamp --sign "$identity" "$app"
codesign --verify --deep --strict "$app"
rm -f "$out"
hdiutil create -quiet -volname Bloodletter -srcfolder "$work/new" -format UDZO "$out"
codesign --timestamp --sign "$identity" "$out"
if [ -n "$profile" ]; then
	xcrun notarytool submit "$out" --keychain-profile "$profile" --wait
	xcrun stapler staple "$out"
	spctl --assess --type open --context context:primary-signature --verbose "$out"
fi
shasum -a 256 "$out"
