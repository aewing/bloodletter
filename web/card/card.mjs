// Draws `public/card.png` from `card.html`. Run it after changing the page. It needs Playwright, which
// the interface itself doesn't, so it isn't among the dependencies.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(new URL('card.html', import.meta.url).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: fileURLToPath(new URL('../public/card.png', import.meta.url)) });
await browser.close();
