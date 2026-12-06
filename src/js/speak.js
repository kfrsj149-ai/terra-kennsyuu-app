/**
 * 数字の読み上げ（音声での復唱）の部品。
 * 聞き取った径級を、声で言い返して確かめるために使う（競合アプリにもある機能）。
 *
 * ・readNumberJa … 数を、ひらがなの読みにする（純粋な関数。単体でテストできる）。
 *     4 は「よん」、7 は「なな」、9 は「きゅう」で読む（「し」「しち」「く」は聞き間違えやすいため）。
 * ・speak … ブラウザの読み上げ（speechSynthesis）で声に出す。端末の中の声があれば、圏外でも使える。
 *
 * アプリでは、メニューの「声で読み上げる」をオンにした日本語の画面だけで使う（初期はオフ）。
 * 診断ページ tools/voice-test/ でも試せる。
 */

const ONES = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];

/**
 * 0〜99 の整数を、読みのひらがなにする。範囲外は、数字の文字のまま返す。
 * @param {number} n
 * @returns {string}
 */
export function readNumberJa(n) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v) || v < 0 || v > 99) return String(n);
  if (v === 0) return 'ぜろ';
  const tens = Math.floor(v / 10);
  const ones = v % 10;
  let s = '';
  if (tens >= 1) s += (tens === 1 ? '' : ONES[tens]) + 'じゅう';
  s += ONES[ones];
  return s;
}

/**
 * 径級の並びを、続けて読み上げる文にする（例：[18,22,24] → 「じゅうはち、にじゅうに、にじゅうよん」）。
 * @param {number[]} values
 */
export function readNumbersJa(values) {
  return values.map(readNumberJa).join('、');
}

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

/**
 * 日本語の声を、端末の中にあるもの（圏外でも使える）を優先して選ぶ。
 * @param {SpeechSynthesisVoice[]} voices
 */
export function pickJapaneseVoice(voices) {
  const ja = (voices || []).filter((v) => /^ja/i.test(v.lang));
  return ja.find((v) => v.localService) || ja[0] || null;
}

/**
 * 声に出す。前の読み上げは止める。終わったら解決する。読み上げが使えない端末では、すぐ解決する（動作は止めない）。
 * @param {string} text
 * @param {{rate?:number, voice?:SpeechSynthesisVoice|null}} [opts]
 * @returns {Promise<void>}
 */
export function speak(text, opts = {}) {
  return new Promise((resolve) => {
    if (!isSpeechSupported() || !text) { resolve(); return; }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP';
      u.rate = opts.rate ?? 1.1;
      const voice = opts.voice ?? pickJapaneseVoice(window.speechSynthesis.getVoices());
      if (voice) u.voice = voice;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      window.speechSynthesis.speak(u);
    } catch {
      resolve();
    }
  });
}
