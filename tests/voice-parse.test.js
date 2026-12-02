/**
 * 音声入力：続けて読み上げた径級を、全部取り出して入れる
 * 「18、22、22、24」と読み上げたら、4本を順番に入れる。範囲外は入れず、知らせる。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDiameter, parseDiameters, matchDiameter, matchDiameters, bestReading, MAX_PER_UTTERANCE } from '../src/js/voice-parse.js';
import { diameterRange } from '../src/js/jas.js';
import ja from '../src/js/locales/ja.js';

const ALLOWED = diameterRange(18, 50);

test('1つだけ読み上げたときは、これまでどおり1つ取り出す', () => {
  assert.equal(parseDiameter('24'), 24);
  assert.equal(parseDiameter('24センチ'), 24);
  assert.equal(parseDiameter('２４'), 24);
  assert.equal(parseDiameter('二十四'), 24);
  assert.equal(parseDiameter('十八'), 18);
  assert.equal(parseDiameter(''), null);
  assert.equal(parseDiameter('こんにちは'), null);
});

test('続けて読み上げた数を、読み上げた順に全部取り出す', () => {
  assert.deepEqual(parseDiameters('18 22 22 24'), [18, 22, 22, 24]);
  assert.deepEqual(parseDiameters('18、22、22、24'), [18, 22, 22, 24]);
  assert.deepEqual(parseDiameters('18,22,22,24'), [18, 22, 22, 24]);
  assert.deepEqual(parseDiameters('十八 二十二 二十二 二十四'), [18, 22, 22, 24]);
  assert.deepEqual(parseDiameters('１８ ２２'), [18, 22]);
  assert.deepEqual(parseDiameters('18センチ 22センチ'), [18, 22]);
});

test('くっついて聞き取られた数字は、2桁ずつに分けられるときだけ分ける', () => {
  assert.deepEqual(parseDiameters('1822'), [18, 22]);
  assert.deepEqual(parseDiameters('182224'), [18, 22, 24]);
  // 3桁・5桁は、分け方が決められない。間違って入れないよう null（入れない）にする
  assert.deepEqual(parseDiameters('222'), [null]);
  assert.deepEqual(parseDiameters('18222'), [null]);
});

test('同じ径級が続いても、そのまま本数として数える（22が2本）', () => {
  const { hits, misses } = matchDiameters(parseDiameters('18 22 22 24'), ALLOWED);
  assert.deepEqual(hits, [18, 22, 22, 24]);
  assert.deepEqual(misses, []);
});

test('範囲外・読めなかった数は入れず、入れなかった数として返す（入れられる分は入れる）', () => {
  const { hits, misses } = matchDiameters([18, 60, 22, null, 6], ALLOWED);
  assert.deepEqual(hits, [18, 22]);
  assert.deepEqual(misses, [60, null, 6]);
  assert.equal(matchDiameter(null, ALLOWED), null);
  assert.equal(matchDiameter(20, []), null);
});

test('2cm刻みの径級は、読み上げた奇数を偶数に寄せる（19→20）', () => {
  assert.deepEqual(matchDiameters([19, 21], ALLOWED).hits, [20, 22]);
});

test('1回の読み上げで入れる数に上限がある（雑音で何十本も入らない）', () => {
  const many = Array.from({ length: MAX_PER_UTTERANCE + 5 }, () => 20);
  const { hits, misses } = matchDiameters(many, ALLOWED);
  assert.equal(hits.length, MAX_PER_UTTERANCE);
  assert.equal(misses.length, 5);
});

test('認識エンジンの候補が複数あるとき、いちばん多く入れられる候補を使う。同点なら先頭の候補', () => {
  // 先頭の候補は「1822」を2桁に分けて2本、2番目は「18 22 22」で3本
  const r = bestReading(['1822', '18 22 22', '18'], ALLOWED);
  assert.deepEqual(r.hits, [18, 22, 22]);
  assert.equal(r.raw, '18 22 22');
  // 同点なら先頭
  assert.equal(bestReading(['20', '22'], ALLOWED).raw, '20');
  // 1つも入れられなければ、hits は空
  assert.deepEqual(bestReading(['こんにちは', '60'], ALLOWED).hits, []);
  assert.deepEqual(bestReading([], ALLOWED), { raw: '', hits: [], misses: [] });
});

test('文言：入れた本数と入れなかった数を知らせる文言がある', () => {
  assert.match(ja['measure.voiceBatch'], /\{count\}.*\{list\}/);
  assert.match(ja['measure.voiceSkipped'], /\{count\}.*\{list\}.*\{skipped\}/);
});

/* ---- ひらがな・カタカナの読み（言い方の辞書）---- */
test('読み（ひらがな）を数にする：「にじゅうよん」「じゅうはち」など', () => {
  assert.deepEqual(parseDiameters('じゅうはち'), [18]);
  assert.deepEqual(parseDiameters('にじゅうよん'), [24]);
  assert.deepEqual(parseDiameters('にじゅうに'), [22]);
  assert.deepEqual(parseDiameters('ろくじゅう'), [60]);
  assert.deepEqual(parseDiameters('ななじゅうに'), [72]);
  assert.deepEqual(parseDiameters('じゅうろく'), [16]);
  assert.deepEqual(parseDiameters('じゅう'), [10]);
  assert.deepEqual(parseDiameters('よんじゅう'), [40]);
});

test('言い方の揺れ（訛り）を、同じ数として受ける：なな／しち／ひち、よん／し／よ、きゅう／く、ふた／に', () => {
  for (const s of ['にじゅうなな', 'にじゅうしち', 'にじゅうひち']) assert.deepEqual(parseDiameters(s), [27], s);
  for (const s of ['にじゅうよん', 'にじゅうし', 'にじゅうよ', 'ふたじゅうよん', 'ふたじゅうし']) assert.deepEqual(parseDiameters(s), [24], s);
  for (const s of ['にじゅうきゅう', 'にじゅうく', 'にじゅうきゅー']) assert.deepEqual(parseDiameters(s), [29], s);
});

test('伸ばす音とカタカナ、数字を2つ並べる言い方：「にーよん」「いちはち」「にまる」「ニジュウニ」', () => {
  assert.deepEqual(parseDiameters('にーよん'), [24]);
  assert.deepEqual(parseDiameters('にいよん'.replace('にい', 'にー')), [24]);
  assert.deepEqual(parseDiameters('いちはち'), [18]);
  assert.deepEqual(parseDiameters('にまる'), [20]);
  assert.deepEqual(parseDiameters('ごーまる'), [50]);
  assert.deepEqual(parseDiameters('ニジュウニ'), [22]);
  assert.deepEqual(parseDiameters('ジュウハチ'), [18]);
  assert.deepEqual(parseDiameters('ニーニ'), [22]);
});

test('読みを続けて読み上げたとき：区切りがあっても、くっついていても、順に取り出す', () => {
  assert.deepEqual(parseDiameters('じゅうはち にじゅうに にじゅうよん'), [18, 22, 24]);
  assert.deepEqual(parseDiameters('じゅうはち、にじゅうに、にじゅうよん'), [18, 22, 24]);
  assert.deepEqual(parseDiameters('じゅうはちにじゅうににじゅうよん'), [18, 22, 24]);
  assert.deepEqual(parseDiameters('18 にじゅうに 二十四'), [18, 22, 24]);
});

test('読みでない文字は、雑音として捨てる（誤って数にしない）', () => {
  assert.deepEqual(parseDiameters('えーと'), []);
  assert.deepEqual(parseDiameters('こんにちは'), []);
  assert.deepEqual(parseDiameters('はい'), []);
  assert.deepEqual(parseDiameters('にじゅうよんです'), []);   // 「です」が読めないので、全体を捨てる（誤取り込みを避ける）
  assert.equal(parseDiameter('こんにちは'), null);
});

test('読み上げ（speak.js）で読んだ言葉を、聞き取り側が、同じ数に戻せる（6〜99の全部）', async () => {
  const { readNumberJa, readNumbersJa } = await import('../src/js/speak.js');
  assert.equal(readNumberJa(24), 'にじゅうよん');
  assert.equal(readNumberJa(18), 'じゅうはち');
  assert.equal(readNumberJa(10), 'じゅう');
  assert.equal(readNumberJa(7), 'なな');         // 「しち」ではなく「なな」（聞き間違えを避ける）
  assert.equal(readNumberJa(4), 'よん');
  assert.equal(readNumberJa(9), 'きゅう');
  assert.equal(readNumberJa(72), 'ななじゅうに');
  assert.equal(readNumbersJa([18, 22, 24]), 'じゅうはち、にじゅうに、にじゅうよん');
  for (let n = 1; n <= 99; n++) assert.deepEqual(parseDiameters(readNumberJa(n)), [n], `n=${n}`);
});
