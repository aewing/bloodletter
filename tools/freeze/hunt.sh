#!/bin/bash
# hunt.sh LABEL "DOCKER ARGS" ARGS...: repeats the visit in Playwright's image and traces each hung page process.
label=$1; extra=$2; shift 2
cd "$(dirname "$0")/../.."
out=$PWD/out/freeze; mkdir -p "$out"; chmod 777 "$out"
version=$(node -p "require('./web/node_modules/playwright/package.json').version")
docker run --rm --init --ipc=host --user "$(id -u)" -e HOME=/tmp $extra -v "$PWD:$PWD" -w "$PWD/web" \
	"mcr.microsoft.com/playwright:v$version-noble" node ../tools/freeze/repro.mjs --label "$label" --trace "$out" "$@" &
main=$!
while kill -0 $main 2>/dev/null; do
	for want in "$out"/want-*; do
		[ -f "$want" ] || continue
		n=${want##*-}
		if [ "$n" -le 3 ]; then
			# The page's process is the one that is older than the others of this browser's, so take them all.
			for pid in $(pgrep -f WPEWebProcess); do
				[ "$(sudo readlink "/proc/$pid/exe" | grep -c WPEWebProcess)" = 1 ] || continue
				{
					echo "### $label hang $n at: $(cat "$want"), pid $pid"
					top -H -b -n 1 -p "$pid" | sed -n '7,16p'
					grep -E 'r-xp.*WPEWebKit|r-xp.*libc.so' "/proc/$pid/maps" 2>/dev/null || sudo grep -E 'r-xp.*WPEWebKit' "/proc/$pid/maps"
					sudo gdb -p "$pid" -batch -ex 'set pagination off' -ex "set sysroot /proc/$pid/root" -ex 'thread apply all -s bt 60' 2>&1 | grep -vE '^\[|^warning|^$'
				} > "$out/trace-$label-$n-$pid.txt" 2>&1
				if [ "$n" = 1 ] && [ "$label" = base1 ]; then sudo gdb -p "$pid" -batch -ex "generate-core-file $out/core-$pid" >/dev/null 2>&1; sudo zstd -q --rm -T0 "$out/core-$pid"; fi
			done
		fi
		sudo rm -f "$want"
	done
	sleep 1
done
wait $main
sudo chmod -R a+r "$out"; ls -la "$out"
