// A first visit in each browser engine: read, get it wrong, solve it, come back without a connection.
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
			await page.getByRole('heading', { level: 1, name: 'Functions and return values' }).waitFor();
			// An engine that refuses a font file shows another font and says nothing.
			const refused = await page.evaluate(async () => {
				await Promise.allSettled([...document.fonts].map((font) => font.load()));
				return [...document.fonts].filter((font) => font.status !== 'loaded').map((font) => `${font.family} ${font.weight} ${font.style}`);
			});
			assert.deepEqual(refused, []);

			await page.getByRole('button', { name: 'Check my code' }).click();
			await page.getByText("It doesn't compile yet").waitFor({ timeout: 90_000 });

			await page.locator('.monaco-editor .view-line', { hasText: 'let total' }).click();
			await page.keyboard.press('End');
			await page.keyboard.press('Enter');
			await page.keyboard.type('total');
			await page.getByRole('button', { name: 'Check my code' }).click();
			await page.getByText('Passed', { exact: true }).waitFor({ timeout: 30_000 });

			await page.getByRole('link', { name: 'Manual', exact: true }).click();
			await page.getByPlaceholder('Search the manual').fill('trim');
			await page.getByRole('link', { name: 'text.trim' }).click();
			await page.getByText('Removes the spaces and line breaks at both ends.').waitFor();

			// The service worker needs a moment to keep the page. Playwright can't take WebKit offline with it.
			if (engine !== 'webkit') {
				await page.evaluate(() => navigator.serviceWorker.ready);
				await context.setOffline(true);
				await page.goto(`${home}#/learn/functions`);
				await page.reload();
				await page.getByText('Solved alone, review tomorrow').waitFor();
			}
			assert.deepEqual(errors, []);
		} finally {
			await browser.close();
		}
	});
}

test.after(() => server.close());
