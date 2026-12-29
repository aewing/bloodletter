#!/bin/sh
# Builds the site as it is, and once without each suspect. Temporary: for finding the freeze in WebKit.
set -eu
cd "$(dirname "$0")/../../web"
build() { npx vite build --logLevel error --outDir "$1" >/dev/null 2>&1; test -f "$1/index.html"; }
fast() { # A stand-in for the compiler that answers at once.
	cp src/lib/checker.svelte.js /tmp/checker.svelte.js
	python3 - <<'PY'
p = 'src/lib/checker.svelte.js'
s = open(p).read()
s = s.replace("import { Blood } from 'blood-web';", "class Blood { load() { return Promise.resolve(); } }")
at = s.index("\t\tthis.start();\n\t\tconst { ok")
s = s[:at] + "\t\tawait new Promise((done) => setTimeout(done, 50));\n\t\treturn { state: 'refused', errors: [], report: 'error: a stand-in for the compiler' };\n\t}\n" + s[s.index("\n\t/** After a crash"):]
open(p, 'w').write(s)
PY
	build "$1"; cp /tmp/checker.svelte.js src/lib/checker.svelte.js
}
build dist-after
fast dist-after-fast
cp src/app.css /tmp/app.css
sed -i 's/transition: border-color 120ms, color 120ms;/transition: border-color 120ms, filter 120ms, color 120ms;/' src/app.css
grep -q 'filter 120ms' src/app.css
build dist-before
fast dist-before-fast
cp /tmp/app.css src/app.css
git diff --stat
