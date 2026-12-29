// wd.mjs PAGES HTML: opens the page PAGES times through WebDriver, and counts the pages whose process dies.
// DRIVER is safaridriver or WebKitWebDriver.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const [,, pages, file] = process.argv;
const html = readFileSync(file, 'utf8').replace("MODE = 'enter'", "MODE = 'leave'");
createServer((_, answer) => answer.setHeader('content-type', 'text/html').end(html)).listen(4600, '127.0.0.1');
const safari = process.env.DRIVER === 'safaridriver';
const driver = spawn(process.env.DRIVER, safari ? ['-p', '4601'] : ['--port=4601'], { stdio: 'inherit' });
await new Promise((done) => setTimeout(done, 1500));
const call = async (method, path, body, ms = 30_000) => {
	const { value } = await (await fetch(`http://127.0.0.1:4601${path}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) })).json();
	if (value?.error) throw Error(`${value.error}: ${value.message}`);
	return value;
};
let died = 0, survived = 0, starts = 0, version;
for (let k = 0; k < pages; k++) {
	const { sessionId, capabilities } = await call('POST', '/session', { capabilities: { alwaysMatch: safari ? { browserName: 'safari' } : { 'webkitgtk:browserOptions': { binary: process.env.BROWSER, args: ['--automation'] } } } });
	version = `${capabilities.browserName} ${capabilities.browserVersion}`;
	const at = `/session/${sessionId}`;
	try {
		await call('POST', `${at}/url`, { url: 'http://127.0.0.1:4600/' });
		for (const end = Date.now() + 25_000; ;) {
			const [title, count] = await call('POST', `${at}/execute/sync`, { script: 'return [document.title, window.starts]', args: [] }, 8000);
			if (title === 'survived') { survived++; starts += count; break; }
			if (Date.now() > end) throw Error(`still at "${title}" after ${count} transitions`);
			await new Promise((done) => setTimeout(done, 300));
		}
	} catch (error) { died++; console.log(`page ${k + 1}: ${error.message.slice(0, 160)}`); }
	await call('DELETE', at, undefined, 5000).catch(() => {});
}
console.log(`${version}: ${died} died, ${survived} survived with ${starts} transitions to none, of ${pages} pages`);
driver.kill(); process.exit(0);
