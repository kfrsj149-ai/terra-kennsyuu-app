/**
 * 音声認識の結果（文字）から、径級の数値を取り出す部分。
 * ブラウザの音声認識（window）に触らないので、単体でテストできる。
 *
 * 「18、22、22、24」のように続けて読み上げたときは、全部を順番に取り出す。
 */
import { normalizeDiameter } from './jas.js';

const KANJI_DIGITS = { 〇: 0, 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

/*
 * ひらがな・カタカナの「読み」を数にする（「にじゅうよん」「ふたじゅうし」「にーよん」「いちはち」「にまる」）。
 * ブラウザの音声認識は、ふつう「24」と数字で返すが、端末の中だけで動く認識エンジンや、
 * 数字専用のモデルは、読みのままの文字で返すことがある。そのときのための「言い方の辞書」。
 * 訛り・言い方の揺れ（なな／しち／ひち、よん／し／よ、きゅう／く、ふた／に）を、同じ数として受ける。
 */
const DIGIT_WORDS = [
  ['ぜろ', 0], ['れい', 0], ['まる', 0],
  ['いち', 1],
  ['に', 2], ['ふた', 2],
  ['さん', 3],
  ['よん', 4], ['し', 4], ['よ', 4],
  ['ご', 5],
  ['ろく', 6],
  ['なな', 7], ['しち', 7], ['ひち', 7],
  ['はち', 8],
  ['きゅう', 9], ['きゅ', 9], ['く', 9],
];
const TEN_WORDS = ['じゅう', 'じゅ'];

/** カタカナ→ひらがな。伸ばす音「ー」は取る（「にー」→「に」） */
function toHiragana(str) {
  return str.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/ー/g, '');
}

function digitsAt(str, i, allowZero) {
  const out = [];
  for (const [w, v] of DIGIT_WORDS) {
    if (!allowZero && v === 0) continue;
    if (str.startsWith(w, i)) out.push({ end: i + w.length, value: v });
  }
  return out;
}

function tenAt(str, i) {
  for (const w of TEN_WORDS) if (str.startsWith(w, i)) return i + w.length;
  return -1;
}

/** i から始まる「数」の読み方の候補（長いものから） */
function numberCandidates(str, i) {
  const c = [];
  for (const d of digitsAt(str, i, false)) {                      // 「にじゅう」「にじゅうよん」
    const t = tenAt(str, d.end);
    if (t < 0) continue;
    for (const u of digitsAt(str, t, false)) c.push({ end: u.end, value: d.value * 10 + u.value });
    c.push({ end: t, value: d.value * 10 });
  }
  const t0 = tenAt(str, i);                                       // 「じゅう」「じゅうはち」
  if (t0 > 0) {
    for (const u of digitsAt(str, t0, false)) c.push({ end: u.end, value: 10 + u.value });
    c.push({ end: t0, value: 10 });
  }
  for (const a of digitsAt(str, i, false)) {                      // 「にーよん」「いちはち」「にまる」（数字を2つ並べる言い方）
    for (const b of digitsAt(str, a.end, true)) c.push({ end: b.end, value: a.value * 10 + b.value });
  }
  for (const a of digitsAt(str, i, true)) c.push({ end: a.end, value: a.value });   // 1桁
  return c.sort((x, y) => y.end - x.end);
}

/**
 * ひらがな・カタカナだけの文字列を、数の並びにする。全部を読めたときだけ返す（読めない文字が混ざれば null）。
 * 区切りなしでくっついた「じゅうはちにじゅうに」も、長く読める順に分ける（→ 18, 22）。
 * @param {string} run
 * @returns {number[]|null}
 */
export function parseKanaNumbers(run) {
  const str = toHiragana(String(run || ''));
  if (!str) return null;
  const memo = new Map();
  const go = (i) => {
    if (i === str.length) return [];
    if (memo.has(i)) return memo.get(i);
    let result = null;
    for (const cand of numberCandidates(str, i)) {
      const rest = go(cand.end);
      if (rest) { result = [cand.value, ...rest]; break; }
    }
    memo.set(i, result);
    return result;
  };
  return go(0);
}

/** 1回の読み上げで受け付ける最大の数。これを超えるときは雑音とみなし、超えた分は取り込まない */
export const MAX_PER_UTTERANCE = 20;

/** 漢数字（十の位まで対応すれば径級6〜99cmは網羅できる） */
function kanjiValue(k) {
  if (k.includes('十')) {
    const [tens, ones] = k.split('十');
    const t = tens === '' ? 1 : KANJI_DIGITS[tens] ?? 0;
    const o = ones ? KANJI_DIGITS[ones] ?? 0 : 0;
    return t * 10 + o;
  }
  let n = 0;
  for (const ch of k) n = n * 10 + (KANJI_DIGITS[ch] ?? 0);
  return n || null;
}

/**
 * 認識結果から、数値を出てくる順にすべて取り出す。
 * 「にじゅうよん」「24」「二十四」「24センチ」「18 22 22 24」「18、22、22、24」に対応。
 * くっついて聞き取られた「1822」のような数字は、2桁ずつに分けられるときだけ分ける。
 * 分けられない数字（3桁・5桁など）は、間違って入れないよう null にして、あとで「聞き取れず」と知らせる。
 * @param {string} text
 * @returns {Array<number|null>}
 */
export function parseDiameters(text) {
  if (!text) return [];
  let s = String(text).trim();
  s = s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));   // 全角数字→半角
  s = s.replace(/(センチ|せんち|cm|ｃｍ|の|本|ほん|ミリ)/gi, '');                       // 単位・助詞などのノイズ
  // ひらがな・カタカナの読み（「にじゅうよん」など）を、数字にしてから取り出す。読めない文字は、雑音として捨てる
  s = s.replace(/[ぁ-んァ-ヶー]+/g, (run) => { const nums = parseKanaNumbers(run); return nums ? ` ${nums.join(' ')} ` : ' '; });
  const out = [];
  for (const m of s.matchAll(/\d+|[〇零一二三四五六七八九十]+/g)) {
    const token = m[0];
    if (/^\d+$/.test(token)) {
      if (token.length <= 2) out.push(Number(token));
      else if (token.length % 2 === 0) for (let i = 0; i < token.length; i += 2) out.push(Number(token.slice(i, i + 2)));
      else out.push(null);
    } else {
      out.push(kanjiValue(token));
    }
  }
  return out;
}

/**
 * 認識結果から、最初の数値を取り出す（1つだけ読み上げたとき用）。
 * @param {string} text
 * @returns {number|null}
 */
export function parseDiameter(text) {
  return parseDiameters(text)[0] ?? null;
}

/**
 * 認識した数値を、対象範囲内の有効な径級へ寄せる。範囲外は null。
 * @param {number|null} value
 * @param {number[]} allowed 表示中の径級一覧
 */
export function matchDiameter(value, allowed) {
  if (value == null || !allowed.length) return null;
  const n = normalizeDiameter(value);
  if (allowed.includes(n)) return n;
  return null;
}

/**
 * 取り出した数値を、入れられるもの（hits）と、入れないもの（misses）に分ける。
 * 順番は読み上げた順のまま。同じ径級が続いても、そのまま本数として数える。
 * @param {Array<number|null>} values
 * @param {number[]} allowed
 * @returns {{hits:number[], misses:Array<number|null>}}
 */
export function matchDiameters(values, allowed) {
  const hits = [];
  const misses = [];
  values.forEach((v, i) => {
    if (i >= MAX_PER_UTTERANCE) { misses.push(v); return; }
    const hit = matchDiameter(v, allowed);
    if (hit == null) misses.push(v);
    else hits.push(hit);
  });
  return { hits, misses };
}

/**
 * 認識エンジンが返す候補（最大3つ）のうち、いちばん多く入れられるものを選ぶ。
 * 同点なら、エンジンが最も確からしいとした先頭の候補を使う。
 * @param {string[]} transcripts
 * @param {number[]} allowed
 * @returns {{raw:string, hits:number[], misses:Array<number|null>}}
 */
export function bestReading(transcripts, allowed) {
  let best = null;
  for (const raw of transcripts) {
    const { hits, misses } = matchDiameters(parseDiameters(raw), allowed);
    const score = hits.length * 2 - misses.length;
    if (!best || score > best.score) best = { raw, hits, misses, score };
  }
  return best ? { raw: best.raw, hits: best.hits, misses: best.misses } : { raw: '', hits: [], misses: [] };
}
