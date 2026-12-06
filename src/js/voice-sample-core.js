/**
 * 声のサンプルの提供（任意）の、画面に依存しない部分。
 * 目的：LOG-RA の音声入力を、圏外の端末の中だけで動くようにするための、学習・評価用の声を集める。
 * 録音は提供する人の端末の中にだけ保存し、自動では送らない（提供する人が、ファイルにして渡す）。
 * 文面を変えたら、必ず VOICE_SAMPLE_CONSENT_VERSION を新しい日付にする（同意の記録に入る）。
 */
import { diameterRange } from './jas.js';

export const VOICE_SAMPLE_CONSENT_VERSION = '2026-12-06';

/** 読み上げてもらう径級（6〜72cm。14cm未満は1cm刻み、14cm以上は2cm刻み） */
export const SAMPLE_DIAMETERS = diameterRange(6, 72);

/** 配列を、乱数で並べ替える（rand は 0以上1未満を返す関数。テストでは固定にできる） */
export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 読み上げてもらう順番を作る。
 * ・単独：全径級を1回ずつ、順番を変えて rounds 回
 * ・続けて：「18、22、22、24」のように、現場で続けて言う形を sequences 個（3〜4個の径級。同じ数が続くこともある）
 * @returns {{kind:'single'|'seq', values:number[]}[]}
 */
export function buildPrompts({ rounds = 2, sequences = 10, rand = Math.random } = {}) {
  const prompts = [];
  for (let r = 0; r < rounds; r++) {
    for (const d of shuffle(SAMPLE_DIAMETERS, rand)) prompts.push({ kind: 'single', values: [d] });
  }
  for (let s = 0; s < sequences; s++) {
    const n = 3 + Math.floor(rand() * 2);
    const values = [];
    for (let i = 0; i < n; i++) {
      // 現場では同じ径級が続くことが多いので、ときどき、直前と同じ数にする
      if (i > 0 && rand() < 0.3) values.push(values[i - 1]);
      else values.push(SAMPLE_DIAMETERS[Math.floor(rand() * SAMPLE_DIAMETERS.length)]);
    }
    prompts.push({ kind: 'seq', values });
  }
  return prompts;
}

/** 画面に大きく出す文字 */
export function promptText(prompt) {
  return prompt.values.join('　');
}

const EXT = { 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/aac': 'aac' };

export function extensionFor(mime) {
  const base = String(mime || '').split(';')[0].trim().toLowerCase();
  return EXT[base] || 'bin';
}

/** ZIP の中のファイル名（例：clips/0007_single_24.webm） */
export function clipFileName(index, clip) {
  const no = String(index + 1).padStart(4, '0');
  return `clips/${no}_${clip.kind}_${clip.values.join('-')}.${extensionFor(clip.mime)}`;
}

/** 同意の記録と、録音の一覧（個人を特定する項目は入れない。地方は任意で、粗い区分だけ） */
export function buildManifest({ consentAt, region, clips, appVersion, now = new Date() }) {
  return {
    format: 'log-ra-voice-samples/1',
    consentVersion: VOICE_SAMPLE_CONSENT_VERSION,
    consentAt,
    region: region || null,
    appVersion: appVersion || null,
    exportedAt: now.toISOString(),
    clips: clips.map((c, i) => ({
      file: clipFileName(i, c),
      kind: c.kind,
      values: c.values,
      mime: c.mime,
      ms: c.ms ?? null,
    })),
  };
}
