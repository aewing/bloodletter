// Reads `web/manual/library.txt`. A page starts with `=== id | name | lessons`, and an entry with `--- name`,
// or `--- call = name` when it is called on a value. `--- given` is code that every example of a page starts with.
// `--- provide LAYERS` runs the examples with those services. `--- native` is for pages that
// Blood's interpreter can't run. Lines that start with `> ` are the example.

export function readLibrary(text) {
	return text.split(/^=== /m).slice(1).map((part) => {
		const [head, ...blocks] = part.split(/^--- /m);
		const [title, ...about] = head.split('\n');
		const [id, name, lessons] = title.split('|').map((word) => word.trim());
		if (!id || !name || !lessons) throw Error(`This page needs an id, a name and lessons: ${title}`);
		const page = { id: `std-${id}`, name, lessons: lessons.split(/,\s*/), about: about.join('\n').trim(), given: '', provide: '', native: false, entries: [] };
		for (const block of blocks) {
			const [line, ...rest] = block.trimEnd().split('\n');
			if (line === 'given') {
				page.given = rest.join('\n');
				continue;
			}
			if (line.startsWith('provide ')) {
				page.provide = line.slice(8);
				continue;
			}
			if (line === 'native') {
				page.native = true;
				continue;
			}
			const [call, symbol = call] = line.split(' = ');
			const example = rest.filter((row) => row.startsWith('> ')).map((row) => row.slice(2)).join('\n');
			page.entries.push({ call, symbol, about: rest.filter((row) => !row.startsWith('> ')).join('\n'), example });
		}
		if (page.entries.some((entry) => !entry.about)) throw Error(`A function in ${name} has no description.`);
		return page;
	});
}

/** Splits at commas that aren't inside brackets. `->` isn't a bracket. */
function split(text) {
	const parts = [''];
	let depth = 0;
	for (const [i, c] of [...text].entries()) {
		if ('<([{'.includes(c)) depth++;
		if (')]}'.includes(c) || (c === '>' && text[i - 1] !== '-')) depth--;
		if (c === ',' && !depth) parts.push('');
		else parts[parts.length - 1] += c;
	}
	return parts.map((part) => part.trim()).filter(Boolean);
}

/** How to call a function, what it returns, and what it fails with and needs. */
export function readSignature({ call, symbol }, signature) {
	const name = symbol.split('.').at(-1);
	const found = signature.match(/^fn ([\w.]+)(<.*?>)?\((.*)$/);
	if (found?.[1].split('.').at(-1) !== name) throw Error(`Expected the signature of ${symbol}, not: ${signature}`);
	const rest = found[3];
	let end = 0;
	for (let depth = 1; depth; end++) depth += rest[end] === '(' ? 1 : rest[end] === ')' ? -1 : 0;
	const short = (text) => text.replace(/\bstd\.(Vec|Option|Map|Set|Ordering|Result|NotFound)\b/g, '$1');
	const given = split(rest.slice(0, end - 1)).map((param) => short(param.replace(/ from \{.*?\}/, '').replace(/ fails E$/, '')));
	const after = rest.slice(end).replace(/ requires .*$/, '').replace(/ = @intrinsic.*$/, '');
	const list = (word) => split(after.match(new RegExp(`${word} \\{(.*?)\\}`))?.[1] ?? '').map(short);
	const returns = after.match(/^ -> (.+?)(?= needs \{| fails | from \{|$)/)?.[1];
	const service = symbol.match(/^(std\.sys\.(?:Fs|Stdio|Env))\./)?.[1];
	return {
		// A call on a value, such as `list.push`, has its first argument before the dot.
		usage: `${call}(${(/^(std\.|[A-Z])/.test(call) ? given : given.slice(1)).join(', ')})${returns ? ` -> ${short(returns)}` : ''}`,
		fails: list('fails').map((type) => (type === 'IoError' ? 'std.sys.IoError' : type)),
		needs: list('needs').map((type) => (type === 'Tasks' ? 'std.tasks.Tasks' : type)).concat(service ?? [])
	};
}

export function testsOf(library) {
	const tests = library.flatMap((page) => page.entries.filter((entry) => entry.example).map((entry) => {
		const body = [page.given, entry.example].filter(Boolean).join('\n').replaceAll(/^/gm, '    ');
		if (page.provide) return `test "${page.id} ${entry.symbol}" {\n    provide { ${page.provide} } {\n${body}\n    }\n}\n`;
		return `test "${page.id} ${entry.symbol}" {\n${body}\n}\n`;
	}));
	return `namespace library\n\n${tests.join('\n')}`;
}
