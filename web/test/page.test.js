import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = (path) => readFileSync(new URL(path, import.meta.url));

test('a shared link shows a picture that exists, with the size the page gives', () => {
	const html = file('../index.html').toString();
	const content = (name) => html.match(new RegExp(`(?:property|name)="${name}" content="([^"]+)"`))?.[1];
	const home = html.match(/rel="canonical" href="([^"]+)"/)[1];
	assert.equal(content('og:url'), home);
	assert.ok(content('og:image').startsWith(home));
	const picture = file(`../public/${content('og:image').slice(home.length)}`);
	assert.equal(String(picture.readUInt32BE(16)), content('og:image:width'));
	assert.equal(String(picture.readUInt32BE(20)), content('og:image:height'));
	assert.ok(content('description').length <= 160);
});
