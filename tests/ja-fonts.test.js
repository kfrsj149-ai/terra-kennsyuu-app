// 日本語の字形の見張り（terra-common shared-code/ja-fonts、決定 2026-12-18）をよけるファイルが無いことを確かめる
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const SKIP = new Set(['node_modules', '.git', '.vercel']);
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const files = walk(ROOT);

test('Playwright は、見張り付きの scripts/ja-fonts/playwright.mjs からだけ読む', () => {
  const bad = files.filter((f) => /\.(m?js|cjs)$/.test(f))
    .filter((f) => !f.endsWith(join('scripts', 'ja-fonts', 'playwright.mjs')) && !f.endsWith(join('scripts', 'ja-fonts', 'ja-font-guard.mjs')) && !f.endsWith(join('tests', 'ja-fonts.test.js')))
    .filter((f) => /(from\s+['"]playwright['"]|require\(\s*['"]playwright['"]\s*\))/.test(readFileSync(f, 'utf8')))
    .map((f) => relative(ROOT, f));
  assert.deepEqual(bad, []);
});

test('LP とチラシの HTML は lang="ja" で、日本語フォントを名前で先頭に書いている', () => {
  for (const f of ['lp/log-ra/index.html', 'lp/log-ra/flyer/flyer.html']) {
    const s = readFileSync(join(ROOT, f), 'utf8');
    assert.match(s, /<html lang="ja">/, f);
    assert.match(s, /(font-family|--font):\s*"Noto Sans JP"/, f);
  }
});

test('見張りの道具は terra-common からそのまま写したもの（先頭のコメントがある）', () => {
  for (const f of ['scripts/ja-fonts/ja-font-guard.mjs', 'scripts/ja-fonts/setup-ja-fonts.sh']) {
    assert.match(readFileSync(join(ROOT, f), 'utf8'), /terra-common/, f);
  }
});
