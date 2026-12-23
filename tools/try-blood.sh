#!/bin/sh
# try-blood.sh VERSION PROGRAM REPORT
# Finds out what another version of Blood would change. PROGRAM is Bloodletter, built with the pinned
# version, so the lessons can be judged even if our own code doesn't build with the other one.
# Writes what it found to REPORT as Markdown. The new version is installed in out/, not for the user.
set -eu

version=$1
program=$(realpath "$2")
report=$(realpath -m "$3")
cd "$(dirname "$0")/.."
echo "$version" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+$' || { echo "try-blood: not a version: $version" >&2; exit 1; }

home=$PWD/out/try-blood/home
mkdir -p "$home"
blood=$home/.blood/toolchains/v$version/blood
if [ ! -x "$blood" ]; then
	curl -fsSL --retry 3 -o out/try-blood/install.sh "https://raw.githubusercontent.com/anomalyco/blood/v$version/tools/install/install.sh"
	HOME=$home sh out/try-blood/install.sh --version "$version"
fi

# Keeps a step's output, and says how it ended.
step() {
	name=$1
	shift
	if "$@" >"out/try-blood/$name.txt" 2>&1; then echo passes; else echo "**fails**"; fi
}

lessons=$(BLOODLETTER_BLOOD=$blood step lessons "$program" verify)

# Our own code, in a copy with the other version pinned.
copy=$PWD/out/try-blood/copy
[ -d "$copy" ] || git clone -q --local . "$copy"
sed -i "s/^\( *toolchain: \)\".*\"$/\1\"$version\"/" "$copy/workspace.blood"
(cd "$copy" && HOME=$home "$blood" pkg lock) >out/try-blood/lock.txt 2>&1 || true
check=$(cd "$copy" && mkdir -p out/try-blood && HOME=$home step check "$blood" check)
tests=$(cd "$copy" && HOME=$home step test "$blood" test)

{
	echo "What Blood $version would change here:"
	echo
	echo "- The lessons: $lessons"
	echo "- Our code, \`blood check\`: $check"
	echo "- Our tests, \`blood test\`: $tests"
	for part in "lessons:$lessons:out/try-blood" "check:$check:$copy/out/try-blood" "test:$tests:$copy/out/try-blood"; do
		name=${part%%:*}
		rest=${part#*:}
		[ "${rest%%:*}" != passes ] || continue
		printf '\n<details><summary>%s</summary>\n\n~~~~text\n' "$name"
		grep -v '^ok ' "${rest#*:}/$name.txt" | head -c 12000
		printf '\n~~~~\n\n</details>\n'
	done
} >"$report"
