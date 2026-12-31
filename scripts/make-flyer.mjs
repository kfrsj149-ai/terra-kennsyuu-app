// LOG-RA のチラシ（A4・PDF）を作る。lp/log-ra/flyer/flyer.html → lp/log-ra/log-ra-flyer.pdf（と見本の PNG）と、og.html → lp/log-ra/og-image.jpg
// 使い方：npm run fonts のあと、node scripts/make-flyer.mjs
// Playwright は日本語の字形の見張り付き（scripts/ja-fonts/playwright.mjs）から読む。決まり：terra-common rules/日本語フォントのルール（制作物すべて）.md
import { chromium } from './ja-fonts/playwright.mjs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const src = 'file://' + join(ROOT, 'lp/log-ra/flyer/flyer.html');
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
await p.goto(src, { waitUntil: 'load' });
await p.waitForTimeout(500);
await p.pdf({ path: join(ROOT, 'lp/log-ra/log-ra-flyer.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
await p.screenshot({ path: process.env.PREVIEW || '/tmp/flyer-preview.png' });
// SNS で共有したときの画像（1200×630）
const o = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await o.goto('file://' + join(ROOT, 'lp/log-ra/flyer/og.html'), { waitUntil: 'load' });
await o.waitForTimeout(500);
await o.screenshot({ path: join(ROOT, 'lp/log-ra/og-image.jpg'), type: 'jpeg', quality: 90 });
await b.close();
console.log('チラシを作りました：lp/log-ra/log-ra-flyer.pdf と og-image.jpg');
