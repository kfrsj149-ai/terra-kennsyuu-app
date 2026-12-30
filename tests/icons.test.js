import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LUCIDE, ORIGINAL } from '../src/js/icons.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = (d) => readdirSync(join(ROOT, d)).flatMap((n) => {
  const p = join(d, n);
  return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p];
});
const FILES = ['index.html', ...['src', 'office', 'ops', 'voice-sample'].flatMap(walk)].filter((f) => /\.(html|js|css)$/.test(f));
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
// 説明の書き込み（コメント）は対象外。画面に出る所だけを見る
const withoutComments = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

test('画面に、絵文字や記号のアイコンが混ざっていない（線画アイコンにそろえる）', () => {
  for (const f of FILES) {
    const hit = withoutComments(read(f)).match(/\p{Extended_Pictographic}|[☰✓✕▲●○]|>▼<|textContent = '[×＋]'/u);
    assert.equal(hit, null, `${f} に「${hit?.[0]}」がある。src/js/icons.js のアイコンを使う`);
  }
});

test('使っているアイコンの名前は、全部 icons.js にある', () => {
  const known = new Set([...Object.keys(LUCIDE), ...Object.keys(ORIGINAL)]);
  const used = new Set();
  for (const f of FILES.filter((x) => !x.endsWith('icons.js'))) {
    const s = read(f);
    for (const m of s.matchAll(/data-icon="([^"]+)"/g)) used.add(m[1]);
    for (const m of s.matchAll(/\b(?:icon|setIcon)\(([^;]*)/g)) {
      for (const q of m[1].split(')')[0].matchAll(/'([a-z][a-z-]*)'/g)) if (!['is-end', 'synced'].includes(q[1])) used.add(q[1]);
    }
  }
  assert.ok(used.size >= 15, `見つけたのは ${used.size} 個`);
  for (const n of used) assert.ok(known.has(n), `アイコン ${n} が icons.js に無い`);
});

test('自作のアイコンの名前が、Lucide の名前と重なっていない。Lucide の著作権の表示がある', () => {
  for (const n of Object.keys(ORIGINAL)) assert.ok(!(n in LUCIDE), n);
  const lic = read('icons/LICENSE-lucide.txt');
  assert.match(lic, /ISC License/);
  assert.match(lic, /Cole Bemis/);
});

test('アイコンの部品は、圏外でも出るように Service Worker の一覧に入っている', () => {
  const sw = read('sw.js');
  for (const f of ['./src/js/icons.js', './src/css/icons.css']) assert.ok(sw.includes(`'${f}'`), f);
});

test('アプリ本体が読み込む JS は、全部 Service Worker の一覧に入っている（1つでも欠けると、圏外で開かないことがある）', () => {
  const sw = read('sw.js');
  const seen = new Set();
  const visit = (f) => {
    if (seen.has(f)) return;
    seen.add(f);
    for (const m of read(f).matchAll(/^\s*(?:import|export)[^;]*?from '(\.[^']+)'/gm)) visit(join(dirname(f), m[1]));
  };
  visit('src/js/app.js');
  assert.ok(seen.size > 20);
  for (const f of seen) assert.ok(sw.includes(`'./${f}'`), `${f} が sw.js の一覧に無い`);
});
