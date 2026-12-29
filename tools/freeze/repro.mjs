// node repro.mjs --dist DIR --port N --workers W --seconds S [--hold] [--block-sw] [--steps full|type]
// Repeats the part of the first visit up to the second check. A page that doesn't answer for 8 s has hung.
import { createRequire } from 'node:module';
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
const web = new URL('../../web/', import.meta.url).pathname;
const require = createRequire(`${web}package.json`);
const playwright = require('playwright');
const { preview } = await import(require.resolve('vite').replace(/index\.cjs$/, 'dist/node/index.js'));
const arg = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at < 0 ? or : (process.argv[at + 1]?.startsWith('--') || process.argv[at + 1] === undefined ? true : process.argv[at + 1]); };
const dist = arg('dist', `${web}dist`), port = +arg('port', 4300), workers = +arg('workers', 3), seconds = +arg('seconds', 50);
const engine = arg('engine', 'webkit'), label = arg('label', 'base'), log = arg('log', '');
const server = await preview({ configFile: false, root: web, build: { outDir: dist }, preview: { port, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' });
const home = `http://127.0.0.1:${port}/`;
const until = Date.now() + seconds * 1000;
const tally = { runs: 0, hung: 0, other: 0 };
const init = arg('init', '');
const patience = +arg('patience', 8000);

async function once(n) {
	const browser = await playwright[engine].launch();
	let where = 'start'; const t0 = Date.now(); const marks = [];
	const mark = (name) => { where = name; marks.push(`${name}@${Date.now() - t0}`); };
	try {
		const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...(arg('block-sw') ? { serviceWorkers: 'block' } : {}) });
		const page = await context.newPage();
		page.on('pageerror', (error) => console.log(`${label}: page error ${error.message}`));
		if (init) await page.addInitScript({ path: init });
		if (arg('console')) page.on('console', (m) => console.log(`  [${n}]`, m.text()));
		await page.goto(home + (arg('direct') ? '#/learn/functions' : ''));
		if (!arg('direct')) await page.getByRole('link', { name: 'Start the first lesson' }).click();
		const place = () => page.getByRole('button', { name: 'Check my code' }).boundingBox();
		if (!arg('nofonts')) {
			await page.getByRole('heading', { level: 1, name: 'Functions and return values' }).waitFor();
			await page.evaluate(async () => { await Promise.allSettled([...document.fonts].map((font) => font.load())); return [...document.fonts].filter((font) => font.status !== 'loaded').length; });
			await place();
		}
		mark('first check');
		await page.getByRole('button', { name: 'Check my code' }).click();
		await page.getByText("It doesn't compile yet").waitFor({ timeout: 15_000 });
		if (!arg('nofonts')) { await place(); await page.getByText('You have changed the code since this check.').waitFor({ state: 'detached' }); }
		page.setDefaultTimeout(patience);
		mark('click the line');
		await page.locator('.monaco-editor .view-line', { hasText: 'let total' }).click();
		await page.keyboard.press('End');
		await page.keyboard.press('Enter');
		mark('type');
		await page.keyboard.type('total');
		mark('changed notice');
		await page.getByText('You have changed the code since this check.').waitFor();
		mark('second click');
		await page.getByRole('button', { name: 'Check my code' }).click();
		if (arg('short')) {
			mark('after the click');
			for (let k = 0; k < 8; k++) { await Promise.race([page.evaluate(() => new Promise((done) => setTimeout(done, 60))), new Promise((_, no) => setTimeout(() => no(Error('evaluate got no answer')), patience))]); }
			tally.runs++; tally.typed = (tally.typed ?? 0) + 1;
			return;
		}
		mark('passed');
		await page.getByText('Passed', { exact: true }).waitFor({ timeout: 30_000 });
		mark('done');
		tally.runs++; tally.typed = (tally.typed ?? 0) + 1;
		if (arg('times')) console.log(marks.join(' '));
		for (let again = 1; again < +arg('cycles', 1) && Date.now() < until; again++) {
			marks.length = 0;
			await page.getByRole('button', { name: 'Start over' }).click();
			mark(`first check ${again}`);
			await page.getByRole('button', { name: 'Check my code' }).click();
			await page.getByText("It doesn't compile yet").waitFor();
			mark(`click the line ${again}`);
			await page.locator('.monaco-editor .view-line', { hasText: 'let total' }).click();
			await page.keyboard.press('End');
			await page.keyboard.press('Enter');
			mark(`type ${again}`);
			await page.keyboard.type('total');
			mark(`changed notice ${again}`);
			await page.getByText('You have changed the code since this check.').waitFor();
			mark(`second click ${again}`);
			await page.getByRole('button', { name: 'Check my code' }).click();
			mark(`passed ${again}`);
			await page.getByText('Passed', { exact: true }).waitFor({ timeout: 30_000 });
			tally.typed++;
		}
	} catch (error) {
		if (marks.at(-1)?.startsWith('done') || !/ \d+$/.test(where)) tally.runs++;
		const alive = await Promise.race([browser.contexts()[0]?.pages()[0]?.evaluate(() => 1).catch(() => 0), new Promise((done) => setTimeout(() => done('no answer'), 4000))]);
		if (alive === 'no answer') tally.hung++; else tally.other++;
		console.log(`${label} run ${n}: ${alive === 'no answer' ? 'HUNG' : 'failed'} at "${where}": ${error.message.split('\n')[0]}`);
		if (alive === 'no answer' && arg('trace')) {
			// The host sees this file, takes stack traces and removes it.
			const want = `${arg('trace')}/want-${tally.hung}`;
			writeFileSync(want, where);
			for (let k = 0; k < 90 && existsSync(want); k++) await new Promise((done) => setTimeout(done, 1000));
		}
	} finally {
		// A hung page makes close() wait for half a minute, so don't wait for it.
		await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 1500))]);
	}
}
let n = 0;
setInterval(() => console.log(`${label}: so far ${tally.runs} runs, ${tally.hung} hung`), 30_000);
await Promise.all(Array.from({ length: workers }, async () => { while (Date.now() < until) await once(++n); }));
const line = `${label}: ${tally.hung} hung, ${tally.other} other failures, of ${tally.runs} pages and ${tally.typed ?? 0} typings that passed (${workers} at a time)`;
console.log(line);
if (log) appendFileSync(log, line + '\n');
process.exit(0);
