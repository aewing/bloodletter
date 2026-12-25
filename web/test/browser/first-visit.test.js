// A first visit in each browser engine: see what this is, read, get it wrong, solve it, come back without a connection.
// `npm run build` has to run first. `BROWSERS=chromium` tries only that one.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as playwright from 'playwright';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4180, strictPort: true, host: '127.0.0.1' } });
const home = 'http://127.0.0.1:4180/';

test('the site keeps itself for later visits, but leaves the compiler to blood-web', async () => {
	const worker = await (await fetch(`${home}offline.js`)).text();
	assert.match(worker, /assets\/index-/);
	assert.doesNotMatch(worker, /\.zst"/);
});

for (const engine of (process.env.BROWSERS ?? 'chromium,firefox,webkit').split(',')) {
	test(`a first visit in ${engine}`, { timeout: 180_000 }, async () => {
		const browser = await playwright[engine].launch();
		try {
			const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
			const page = await context.newPage();
			const errors = [];
			page.on('pageerror', (error) => errors.push(error.message));

			await page.goto(home);
			await page.getByRole('heading', { level: 1, name: 'Learn the Blood programming language' }).waitFor();
			await page.getByRole('link', { name: 'Start the first lesson' }).click();
			await page.getByRole('heading', { level: 1, name: 'Functions and return values' }).waitFor();
			// An engine that refuses a font file shows another font and says nothing.
			const refused = await page.evaluate(async () => {
				await Promise.allSettled([...document.fonts].map((font) => font.load()));
				return [...document.fonts].filter((font) => font.status !== 'loaded').map((font) => `${font.family} ${font.weight} ${font.style}`);
			});
			assert.deepEqual(refused, []);

			// The button stays where it is when the answer appears, so that a second click doesn't miss it.
			const place = () => page.getByRole('button', { name: 'Check my code' }).boundingBox();
			const before = await place();
			await page.getByRole('button', { name: 'Check my code' }).click();
			await page.getByText("It doesn't compile yet").waitFor({ timeout: 90_000 });
			assert.deepEqual(await place(), before);
			await page.getByText('You have changed the code since this check.').waitFor({ state: 'detached' });

			await page.locator('.monaco-editor .view-line', { hasText: 'let total' }).click();
			await page.keyboard.press('End');
			await page.keyboard.press('Enter');
			await page.keyboard.type('total');
			await page.getByText('You have changed the code since this check.').waitFor();
			await page.getByRole('button', { name: 'Check my code' }).click();
			await page.getByText('Passed', { exact: true }).waitFor({ timeout: 30_000 });
			await page.getByRole('button', { name: 'Next: Area of a frame' }).waitFor();

			await page.getByRole('link', { name: 'Manual', exact: true }).click();
			await page.getByPlaceholder('Search the manual').fill('trim');
			await page.getByRole('link', { name: 'text.trim' }).click();
			await page.getByText('Removes the spaces and line breaks at both ends.').waitFor();
			await page.getByPlaceholder('Search the manual').fill('neovim');
			await page.getByRole('link', { name: 'Neovim', exact: true }).click();
			await page.getByRole('heading', { level: 1, name: 'Editors' }).waitFor();
			await page.waitForFunction(() => [...document.querySelectorAll('h2')].some((h) => h.textContent === 'Neovim' && h.getBoundingClientRect().top >= 0 && h.getBoundingClientRect().bottom <= innerHeight));
			await page.getByRole('link', { name: 'files and instructions for Neovim' }).waitFor();

			// The bare address now leads back to the exercise that is left, and the name in the corner to the home page.
			await page.goto(home);
			await page.getByRole('heading', { level: 2, name: 'Area of a frame' }).waitFor();
			await page.getByRole('link', { name: 'Bloodletter', exact: true }).click();
			await page.getByRole('link', { name: 'Continue: Functions and return values' }).waitFor();

			// Someone who looked at the solution can still go on to the next lesson.
			await page.goto(`${home}#/learn/numbers`);
			await page.getByRole('button', { name: 'Show the solution' }).click();
			await page.getByRole('button', { name: 'Show it' }).click();
			await page.getByRole('tab', { name: 'Your code' }).click();
			await page.locator('.monaco-editor .view-line', { hasText: 'load + kilos' }).click();
			await page.keyboard.press('End');
			await page.keyboard.type('.to_u64()');
			await page.getByRole('button', { name: 'Check my code' }).click();
			await page.getByRole('link', { name: 'Next: Functions and return values' }).waitFor({ timeout: 30_000 });

			// The service worker needs a moment to keep the page. Playwright can't take WebKit offline with it.
			if (engine !== 'webkit') {
				await page.evaluate(() => navigator.serviceWorker.ready);
				await context.setOffline(true);
				await page.goto(`${home}#/learn/functions`);
				await page.reload();
				await page.getByText('Partly solved, review tomorrow').waitFor();
			}
			assert.deepEqual(errors, []);
		} finally {
			await browser.close();
		}
	});
}

// Playwright's Firefox can't be a phone.
for (const [engine, device] of [['chromium', 'Pixel 7'], ['webkit', 'iPhone SE']]) {
	if (!(process.env.BROWSERS ?? engine).split(',').includes(engine)) continue;
	test(`a first visit on a phone in ${engine}`, { timeout: 180_000 }, async () => {
		const browser = await playwright[engine].launch();
		try {
			const page = await (await browser.newContext(playwright.devices[device])).newPage();
			const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is wider than the phone');

			await page.goto(home);
			await page.getByRole('link', { name: 'Start the first lesson' }).tap();
			await page.getByRole('button', { name: 'Check my code' }).tap();
			await page.getByText("It doesn't compile yet").waitFor({ timeout: 90_000 });
			await fits();
			// Safari zooms in on a field with smaller letters.
			const small = await page.evaluate(() => [...document.querySelectorAll('input, textarea')].filter((field) => parseFloat(getComputedStyle(field).fontSize) < 16).length);
			assert.equal(small, 0);
			// Monaco shows this button on iPhones only.
			const button = page.locator('.iPadShowKeyboard');
			if (await button.count()) {
				const [top, code] = [(await button.boundingBox()).y, await page.locator('.monaco-editor .view-line', { hasText: '}' }).last().boundingBox()];
				assert.ok(code.y + code.height <= top, 'the keyboard button lies on the code');
			}

			await page.locator('.monaco-editor .view-line', { hasText: 'let total' }).tap();
			await page.keyboard.press('End');
			await page.keyboard.press('Enter');
			await page.keyboard.type('total');
			await page.getByRole('button', { name: 'Check my code' }).tap();
			await page.getByText('Passed', { exact: true }).waitFor({ timeout: 30_000 });
			await fits();
		} finally {
			await browser.close();
		}
	});
}

test.after(() => server.close());
