#!/usr/bin/env node
/**
 * 初年度の特典の期限（日本時間）を、全部の場所で、いっぺんに変える。
 *
 *   node scripts/set-early-until.mjs 2027-01-31          … 変える
 *   node scripts/set-early-until.mjs 2027-01-31 --dry    … 変えずに、何か所変わるかだけ見る
 *
 * 変える場所：アプリ（config.js・pricing.js の注釈）、LP（本文・JS・コメント）、チラシの元（flyer.html）、特商法、利用規約、LP の README。
 * 「期限の日」と「その翌日（通常価格が始まる日）」の、次の書き方を、いっぺんに置き換える：
 *   2026-12-31 ／ 2026年12月31日 ／ 12月31日（期限の日のみ） ／ 2027-01-01 ／ 2027年1月1日（翌日）
 * チラシの PDF は作り直しが要る（`npm run fonts` → `npm run flyer`）。
 * 変えたあと、`npm test` を流す（日付と文面が合っているか、テストが確かめる）。
 * Stripe の価格の名前「初年度特典（2026年12月末まで）」は、Stripe の管理画面の名前なので、このコマンドでは変わらない（お客さんには見えない。直す場合は管理画面で）。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = [
  'src/js/config.js',
  'src/js/pricing.js',
  'lp/log-ra/index.html',
  'lp/log-ra/flyer/flyer.html',
  'lp/README.md',
  'legal/tokushoho/index.html',
  'legal/terms/index.html',
];

const [, , toArg, flag] = process.argv;
const dry = flag === '--dry';
if (!/^\d{4}-\d{2}-\d{2}$/.test(toArg || '') || Number.isNaN(Date.parse(`${toArg}T00:00:00Z`))) {
  console.error('使い方: node scripts/set-early-until.mjs 2027-01-31 [--dry]');
  process.exit(1);
}

const pad = (n) => String(n).padStart(2, '0');
function parts(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { iso, y, m, d, ja: `${y}年${m}月${d}日`, md: `${m}月${d}日` };
}
function nextDay(iso) {
  const t = new Date(`${iso}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + 1);
  return parts(`${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`);
}

const cfg = readFileSync(join(root, 'src/js/config.js'), 'utf8');
const m = cfg.match(/earlyUntil:\s*'(\d{4}-\d{2}-\d{2})'/);
if (!m) { console.error('config.js に earlyUntil が見つかりません'); process.exit(1); }
const cur = parts(m[1]);
const next = parts(toArg);
if (cur.iso === next.iso) { console.log('いまと同じ日付です。変更なし。'); process.exit(0); }
if (Date.parse(`${next.iso}T00:00:00Z`) < Date.parse(`${cur.iso}T00:00:00Z`)) {
  console.warn('注意：いまの期限より、前の日付です（短くする変更）。');
}
const curNext = nextDay(cur.iso);
const nextNext = nextDay(next.iso);

// 長いものから先に当てて、1回の置き換えで済ませる（二重に置き換わらない）
const MAP = new Map([
  [cur.ja, next.ja], [curNext.ja, nextNext.ja],
  [cur.iso, next.iso], [curNext.iso, nextNext.iso],
  [cur.md, next.md],
]);
const re = new RegExp([...MAP.keys()].sort((a, b) => b.length - a.length).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');

let total = 0;
for (const f of FILES) {
  const path = join(root, f);
  const before = readFileSync(path, 'utf8');
  let count = 0;
  const after = before.replace(re, (s) => { count += 1; return MAP.get(s); });
  total += count;
  console.log(`${count === 0 ? '⚠ ' : '  '}${f}：${count}か所`);
  if (!dry && after !== before) writeFileSync(path, after, 'utf8');
}
console.log(`${cur.iso}（${cur.ja}）→ ${next.iso}（${next.ja}）／ 通常価格は ${nextNext.ja} から。合計 ${total}か所${dry ? '（変更はしていません）' : ''}`);
if (!dry) console.log('次に：npm run fonts と npm run flyer でチラシの PDF を作り直し、npm test を流して、日付と文面が合っているか確認してください。');
