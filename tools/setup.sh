#!/bin/sh
# Installs the Blood version pinned in workspace.blood, then fetches the packages in package.lock.
# The installer verifies the archive's SHA-256, and Blood verifies each package's hash.
set -eu

cd "$(dirname "$0")/.."
version=$(sed -n 's/^ *toolchain: "\(.*\)"$/\1/p' workspace.blood)
[ -n "$version" ] || { echo "setup: no toolchain version in workspace.blood" >&2; exit 1; }

if [ ! -x "$HOME/.blood/toolchains/v$version/blood" ]; then
	installer=$(mktemp)
	trap 'rm -f "$installer"' EXIT
	curl -fsSL --retry 3 -o "$installer" "https://raw.githubusercontent.com/anomalyco/blood/v$version/tools/install/install.sh"
	sh "$installer" --version "$version"
fi
"$HOME/.blood/toolchains/v$version/blood" --version
"$HOME/.blood/toolchains/v$version/blood" pkg fetch
