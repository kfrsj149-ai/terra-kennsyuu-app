/**
 * 画面の中の線画アイコン（ここが1か所の元。画面・事務所・運営者コンソールが全部ここから使う）。
 *
 * - LUCIDE：フリーの線画アイコン集「Lucide」v1.96.0 の形を、そのまま写したもの（ISC ライセンス。一部は Feather 由来で MIT）。
 *   著作権の表示は /icons/LICENSE-lucide.txt。消さないこと。
 * - ORIGINAL：Lucide に無いので、同じ描き方で自作したもの。
 *   描き方：24×24 のマス、線の太さ 2、線の端と角は丸、塗りなし。斜線で「使えない」を表すときは、
 *   Lucide の mic-off などと同じく (2,2)→(22,22) の斜線を引き、線が重なる所は少し空ける。
 *
 * 増やすときは、まず共通フォルダ（Google ドライブの「TERRA_自作アイコン（全アプリ）」）を見る。無ければ https://lucide.dev で探し、
 * それも無ければ ORIGINAL に描いて、共通フォルダにも入れる（terra-common の rules/アイコンの決まり.md）。絵文字は使わない（端末ごとに絵が変わるため。tests/icons.test.js が止める）。
 * ホーム画面のアイコンとロゴは、ここの対象ではない（terra-common の rules/ロゴの決まり.md）。
 */
export const LUCIDE = {
  'menu': [['path', { d: 'M4 5h16' }], ['path', { d: 'M4 12h16' }], ['path', { d: 'M4 19h16' }]],
  'x': [['path', { d: 'M18 6 6 18' }], ['path', { d: 'm6 6 12 12' }]],
  'plus': [['path', { d: 'M5 12h14' }], ['path', { d: 'M12 5v14' }]],
  'signal': [['path', { d: 'M2 20h.01' }], ['path', { d: 'M7 20v-4' }], ['path', { d: 'M12 20v-8' }], ['path', { d: 'M17 20V8' }], ['path', { d: 'M22 4v16' }]],
  'mic': [['path', { d: 'M12 19v3' }], ['path', { d: 'M19 10v2a7 7 0 0 1-14 0v-2' }], ['rect', { x: '9', y: '2', width: '6', height: '13', rx: '3' }]],
  'mic-off': [['path', { d: 'M12 19v3' }], ['path', { d: 'M15 9.34V5a3 3 0 0 0-5.68-1.33' }], ['path', { d: 'M16.95 16.95A7 7 0 0 1 5 12v-2' }], ['path', { d: 'M18.89 13.23A7 7 0 0 0 19 12v-2' }], ['path', { d: 'm2 2 20 20' }], ['path', { d: 'M9 9v3a3 3 0 0 0 5.12 2.12' }]],
  'chevron-up': [['path', { d: 'm18 15-6-6-6 6' }]],
  'chevron-down': [['path', { d: 'm6 9 6 6 6-6' }]],
  'cloud-check': [['path', { d: 'm17 15-5.5 5.5L9 18' }], ['path', { d: 'M5.516 16.07A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 3.501 7.327' }]],
  'cloud-upload': [['path', { d: 'M12 13v8' }], ['path', { d: 'M5 16.75A7 7 0 1 1 15.71 9h1.79a4.5 4.5 0 0 1 1.5 8.742' }], ['path', { d: 'm9 16 3-3 3 3' }]],
  'triangle-alert': [['path', { d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3' }], ['path', { d: 'M12 9v4' }], ['path', { d: 'M12 17h.01' }]],
  'check': [['path', { d: 'M20 6 9 17l-5-5' }]],
  'circle-check': [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'm16 9-5.5 5.5L8 12' }]],
  'circle-x': [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'm15 9-6 6' }], ['path', { d: 'm9 9 6 6' }]],
  'paperclip': [['path', { d: 'm16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551' }]],
  'camera': [['path', { d: 'M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z' }], ['circle', { cx: '12', cy: '13', r: '3' }]],
  'arrow-left': [['path', { d: 'm12 19-7-7 7-7' }], ['path', { d: 'M19 12H5' }]],
  'arrow-right': [['path', { d: 'M5 12h14' }], ['path', { d: 'm12 5 7 7-7 7' }]],
};

export const ORIGINAL = {
  // 圏外：Lucide の signal に斜線
  'signal-off': [['path', { d: 'M2 20h.01' }], ['path', { d: 'M7 20v-4' }], ['path', { d: 'M12 20v-3' }], ['path', { d: 'M17 8v3.5' }], ['path', { d: 'M22 4v12' }], ['path', { d: 'm2 2 20 20' }]],
};

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * アイコンの要素を作る。大きさは文字の大きさ（1em）、色は文字の色にそろう。
 * 絵だけで意味を伝えるときは、親のボタンに aria-label を付ける。
 * @param {string} name
 * @param {string} [className] 追加のクラス
 * @returns {SVGElement}
 */
export function icon(name, className = '') {
  const shapes = LUCIDE[name] ?? ORIGINAL[name];
  if (!shapes) throw new Error(`アイコンがありません: ${name}`);
  const svg = document.createElementNS(SVG_NS, 'svg');
  const attrs = {
    class: `ic ${className}`.trim(), viewBox: '0 0 24 24', width: '1em', height: '1em', fill: 'none',
    stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v);
  for (const [tag, a] of shapes) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(a)) el.setAttribute(k, v);
    svg.appendChild(el);
  }
  return svg;
}

/** 要素の中身を、アイコン1つに入れ替える */
export function setIcon(el, name) {
  el.replaceChildren(icon(name));
}

/** HTML に書いた data-icon="名前" の所に、アイコンを入れる（起動のときに1回） */
export function fillIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => setIcon(el, el.dataset.icon));
}
