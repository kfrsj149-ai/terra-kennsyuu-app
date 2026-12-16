import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/js/config.js';
import { jstDate, isEarlyPeriod, checkoutUrl, priceLabel } from '../src/js/pricing.js';

const at = (iso) => Date.parse(iso);
/** 先行価格のリンクを止めている間（空）も、期間の切り替えを確かめられるよう、仮のリンクを入れた設定 */
const EC = { ...CONFIG.stripe, earlyCheckoutUrl: CONFIG.stripe.earlyCheckoutUrl || 'https://example.test/early' };

/** 期限の日（config.js の earlyUntil）の、日本時間の終わりと、翌日の始まり。期限を変えても、テストを書き換えなくてよい */
const UNTIL = CONFIG.stripe.earlyUntil;
const endOfUntilJst = Date.parse(`${UNTIL}T23:59:59+09:00`);
const startOfNextJst = Date.parse(`${UNTIL}T23:59:59+09:00`) + 1000;

test('日付は日本時間で数える。期限の日の終わりまでは特典のリンク、翌日（日本時間 0:00）からは通常のリンク', () => {
  assert.equal(jstDate(endOfUntilJst), UNTIL);                       // 日本時間 23:59:59
  assert.notEqual(jstDate(startOfNextJst), UNTIL);                    // 日本時間 0:00（翌日）
  assert.equal(isEarlyPeriod(endOfUntilJst, EC), true);
  assert.equal(isEarlyPeriod(startOfNextJst, EC), false);
  assert.equal(checkoutUrl(Date.parse('2026-11-12T00:00:00Z'), EC), EC.earlyCheckoutUrl);
  assert.equal(checkoutUrl(startOfNextJst + 3600_000, EC), EC.checkoutUrl);
});

test('特典の期限の日付が、特商法・利用規約・LP の文面と、合っている（期限を変えて、書き忘れた所があれば、ここで落ちる）', () => {
  const [y, m, d] = UNTIL.split('-').map(Number);
  const ja = `${y}年${m}月${d}日`;
  for (const rel of ['../legal/tokushoho/index.html', '../legal/terms/index.html', '../lp/log-ra/index.html']) {
    const html = readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.ok(html.includes(ja), `${rel} に「${ja}」がありません（node scripts/set-early-until.mjs で、期限を揃えてください）`);
  }
  const lp = readFileSync(new URL('../lp/log-ra/index.html', import.meta.url), 'utf8');
  assert.ok(lp.includes(`var EARLY_UNTIL = '${UNTIL}'`), 'LP の JS の期限が、config.js と違います');
});

test('特典のリンクが無い設定なら、いつでも通常のリンク', () => {
  const cfg = { ...CONFIG.stripe, earlyCheckoutUrl: '' };
  assert.equal(checkoutUrl(at('2026-11-12T00:00:00Z'), cfg), cfg.checkoutUrl);
});

test('アプリ内の価格表示は、特商法の金額と一致している（1台目9,800円・2台目から7,500円／先行価格は先着10社・1台目から5,000円・すべて税込）', () => {
  const law = readFileSync(new URL('../legal/tokushoho/index.html', import.meta.url), 'utf8');
  for (const amount of ['9,800円', '7,500円', '5,000円', '150,000円']) assert.ok(law.includes(amount), amount);
  assert.match(priceLabel(at('2027-02-01T00:00:00Z'), EC), /9,800円.*7,500円.*税込/);
  assert.match(priceLabel(at('2026-11-12T00:00:00Z'), EC), /先着10社.*5,000円.*1台目から.*初年度のみ.*税込/);
  assert.doesNotMatch(priceLabel(at('2026-11-12T00:00:00Z'), EC), /9,800円/);   // 先行価格は1台目も5,000円（2026-12-11 決定）
  for (const rel of ['../legal/tokushoho/index.html', '../legal/terms/index.html', '../lp/log-ra/index.html']) {
    const html = readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.ok(html.includes('先着10社'), `${rel} に「先着10社」がありません`);
    assert.ok(/1台目から1台ごとに(年額)?5,000円/.test(html.replace(/<[^>]+>|\s/g, '')), `${rel} に「1台目から1台ごとに5,000円」がありません`);
  }
  assert.notEqual(priceLabel(at('2026-11-12T00:00:00Z'), EC), priceLabel(at('2027-02-01T00:00:00Z'), EC));
});

test('通常価格のリンクが未設定なら、その期間の購入リンクは空になる（アプリは購入ボタンを隠して「準備中」と出す）', () => {
  const cfg = { ...CONFIG.stripe, checkoutUrl: '' };
  assert.equal(checkoutUrl(at('2027-02-01T00:00:00Z'), cfg), '');
  assert.equal(checkoutUrl(at('2026-11-12T00:00:00Z'), cfg), cfg.earlyCheckoutUrl);   // 特典の期間は、特典のリンクのまま
});

