// 日本語の字形の見張り（TERRA 共通）。決まり：terra-common の rules/日本語フォントのルール（制作物すべて）.md
//
// 何をするか：
//   スクリーンショット・PDF を撮る直前に、次の2つを機械で確かめる。だめなら、撮らずに止まる（エラー）。
//     1. 作業環境：漢字「直骨令刃海角」が日本語フォントで描かれる設定か。中国語・韓国語のフォントが使える状態でないか
//     2. そのページ：<html lang="ja"> か。日本語の文字を、実際にどのフォントで描いたか（ブラウザに聞く）
//
// 使い方（Playwright）：
//   import { chromium as base } from "playwright";
//   import { guardChromium } from "./ja-font-guard.mjs";
//   const chromium = guardChromium(base);          // あとは今までどおり。page.screenshot() / page.pdf() / locator.screenshot() の前に自動で確かめる
//   await assertJaFonts(page);                     // 動画のコマ・canvas の書き出しなど、上の3つを通らないものは、自分で呼ぶ
//
// コマンド：
//   node ja-font-guard.mjs check            … 作業環境だけ確かめる
//   node ja-font-guard.mjs proof 出力.png    … 「直骨令刃海角」の見本画像を作る（目で見る確認用。Playwright が要る）
//
// 止める方法は用意していない（「今回だけ見逃す」をなくすため）。だめなときは setup-ja-fonts.sh を流す。
import { execFileSync } from "node:child_process";

// 日本語フォントとして認めるもの
export const JP_FONT = /^(Noto (Sans|Serif)( Mono)?( CJK)? JP|IPA(ex)?P?(Gothic|Mincho)|IPA.*ゴシック|IPA.*明朝|Hiragino .*|ヒラギノ.*|Yu ?Gothic.*|游ゴシック.*|Yu ?Mincho.*|游明朝.*|Meiryo.*|メイリオ|BIZ UD.*|Source Han (Sans|Serif)(?! (SC|TC|HC|K|CN|TW|HK|KR)\b)|源ノ.*|M PLUS .*|Zen (Kaku|Maru|Old|Antique).*|Kosugi.*|Sawarabi.*|TakaoP?(Gothic|Mincho)|VL P?Gothic|MS P?(Gothic|Mincho)|ＭＳ.*|Unifont-JP)( |$)/i;
// 中国語・韓国語のフォント（これで描かれていたら止める）
export const NON_JP_CJK_FONT = /WenQuanYi|文泉|Droid Sans Fallback|AR PL U|(Noto (Sans|Serif)( Mono)?( CJK)? (SC|TC|HK|KR)\b)|(Source Han (Sans|Serif) (SC|TC|HC|K|CN|TW|HK|KR)\b)|SimSun|SimHei|Microsoft (YaHei|JhengHei)|PingFang|Heiti|Songti|STHeiti|STSong|STKaiti|STFangsong|KaiTi|FangSong|MingLiU|DFKai|Malgun|Nanum|Gulim|Batang|Dotum|Apple SD Gothic|UnDotum|UnBatang|Baekmuk|^Unifont(?!-JP)/i;

const PROOF = "直骨令刃海角";
const PROOF_CHARSET = "76f4 9aa8 4ee4 5203 6d77 89d2";
const HOWTO = "直し方：terra-common の shared-code/ja-fonts/setup-ja-fonts.sh を流してから、やり直す（bash setup-ja-fonts.sh）。決まり：rules/日本語フォントのルール（制作物すべて）.md";

export class JaFontError extends Error {
  constructor(lines) {
    super(["", "■ 日本語の字形の見張り：ここで止めました（画像・PDF は作っていません）", ...lines.map((l) => "  ・" + l), "  " + HOWTO, ""].join("\n"));
    this.name = "JaFontError";
  }
}

function fc(cmd, args) {
  try { return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { return null; }
}

let envResult = null;
/** 作業環境を確かめる。問題の一覧を返す（空なら OK）。fontconfig が無い環境（Mac・Windows など）は null */
export function checkEnvironment() {
  if (envResult !== null) return envResult.value;
  const list = fc("fc-list", [":", "family"]);
  if (list === null) { envResult = { value: null }; return null; }
  const problems = [];
  const families = [...new Set(list.split("\n").flatMap((l) => l.split(",")).map((s) => s.trim().replace(/\\-/g, "-")).filter(Boolean))];
  const bad = families.filter((f) => NON_JP_CJK_FONT.test(f));
  if (bad.length) problems.push(`中国語・韓国語のフォントが使える状態です：${bad.slice(0, 6).join("、")}`);
  if (!families.some((f) => JP_FONT.test(f))) problems.push("日本語フォントが入っていません");
  for (const pat of ["sans-serif", "serif", "monospace", "system-ui", "sans-serif:lang=ja", "serif:lang=ja", "monospace:lang=ja", "sans-serif:lang=zh-cn"]) {
    const fam = (fc("fc-match", ["-f", "%{family[0]}", `${pat}:charset=${PROOF_CHARSET}`]) || "").trim();
    if (!JP_FONT.test(fam)) problems.push(`フォント指定「${pat}」のとき、漢字「${PROOF}」が「${fam || "不明"}」で描かれます（日本語フォントではありません）`);
  }
  envResult = { value: problems };
  return problems;
}

/** 作業環境がだめなら止まる */
export function assertEnvironment() {
  const problems = checkEnvironment();
  if (problems && problems.length) throw new JaFontError(problems);
}

// ページの中で動かす：日本語の文字（かな・漢字）をじかに持つ、見えている要素を集める
const COLLECT = `(() => {
  const CJK = /[\\u3040-\\u30ff\\u3400-\\u9fff\\uf900-\\ufaff]/;
  const KANA = /[\\u3040-\\u30ff]/;
  const out = []; let kana = false;
  const walk = (root) => {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.nodeValue; if (!t || !CJK.test(t)) continue;
      const el = n.parentElement; if (!el || seen.has(el)) continue;
      const tag = el.tagName; if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "TEMPLATE" || tag === "TITLE") continue;
      const r = el.getClientRects(); if (!r.length) continue;
      seen.add(el); if (KANA.test(t)) kana = true; out.push(el);
    }
  };
  walk(document.documentElement);
  for (const host of document.querySelectorAll("*")) if (host.shadowRoot) walk(host.shadowRoot);
  return { els: out.slice(0, 4000), kana, lang: document.documentElement.getAttribute("lang") || "", total: out.length };
})()`;

/** そのページの日本語の文字が、日本語フォントで描かれているか確かめる。問題の一覧を返す（空なら OK） */
export async function checkPage(page) {
  const problems = [];
  const client = await page.context().newCDPSession(page);
  try {
    await client.send("DOM.enable"); await client.send("CSS.enable"); await client.send("DOM.getDocument", { depth: 0 });
    await page.evaluate(() => (document.fonts && document.fonts.ready) || null).catch(() => {});
    const { result } = await client.send("Runtime.evaluate", { expression: COLLECT, returnByValue: false });
    const props = (await client.send("Runtime.getProperties", { objectId: result.objectId, ownProperties: true })).result;
    const get = (k) => props.find((p) => p.name === k)?.value;
    const kana = get("kana")?.value, lang = get("lang")?.value || "", total = get("total")?.value || 0;
    if (kana && !/^ja\b/i.test(lang)) problems.push(`日本語のページなのに <html lang="ja"> がありません（今は lang="${lang}"）。ページの先頭を <html lang="ja"> にする`);
    const els = (await client.send("Runtime.getProperties", { objectId: get("els").objectId, ownProperties: true })).result.filter((p) => /^\d+$/.test(p.name));
    const badFonts = new Map(); let noJp = 0, noJpSample = "";
    for (const p of els) {
      let fonts;
      try {
        const { nodeId } = await client.send("DOM.requestNode", { objectId: p.value.objectId });
        fonts = (await client.send("CSS.getPlatformFontsForNode", { nodeId })).fonts || [];
      } catch { continue; }
      if (!fonts.length) continue;
      const names = fonts.map((f) => f.familyName);
      for (const n of names) if (NON_JP_CJK_FONT.test(n)) badFonts.set(n, (badFonts.get(n) || 0) + 1);
      if (!names.some((n) => JP_FONT.test(n))) { noJp++; if (!noJpSample) noJpSample = names.join("、"); }
    }
    for (const [n, c] of badFonts) problems.push(`このページの文字が、中国語・韓国語のフォント「${n}」で描かれています（${c} か所）`);
    if (noJp) problems.push(`日本語の文字なのに、日本語フォントで描かれていない所が ${noJp} か所あります（使われたフォント：${noJpSample}）`);
    if (total > 4000) console.warn(`[ja-font-guard] 文字のある要素が多いので、最初の 4000 か所だけ確かめました（全 ${total}）`);
  } finally { await client.detach().catch(() => {}); }
  return problems;
}

/** 環境とページの両方を確かめ、だめなら止まる。動画のコマや canvas の書き出しの前は、これを自分で呼ぶ */
export async function assertJaFonts(page) {
  const env = checkEnvironment() || [];
  const pg = await checkPage(page);
  if (env.length || pg.length) throw new JaFontError([...env, ...pg]);
}

const guarded = new WeakSet();
let locatorPatched = false;
function guardPage(page) {
  if (guarded.has(page)) return page;
  guarded.add(page);
  for (const m of ["screenshot", "pdf"]) {
    const orig = page[m].bind(page);
    page[m] = async (...a) => { await assertJaFonts(page); return orig(...a); };
  }
  if (!locatorPatched) {
    try {
      const proto = Object.getPrototypeOf(page.locator("html"));
      const orig = proto.screenshot;
      proto.screenshot = async function (...a) { const p = this.page(); if (guarded.has(p)) await assertJaFonts(p); return orig.apply(this, a); };
      locatorPatched = true;
    } catch { /* 古い Playwright など */ }
  }
  return page;
}
function guardContext(ctx) {
  for (const p of ctx.pages()) guardPage(p);
  ctx.on("page", guardPage);
  const orig = ctx.newPage.bind(ctx);
  ctx.newPage = async (...a) => guardPage(await orig(...a));
  return ctx;
}
/** ブラウザに見張りを付ける。このブラウザで開いたページは、撮る前に必ず確かめる */
export function guardBrowser(browser) {
  for (const c of browser.contexts()) guardContext(c);
  const nc = browser.newContext.bind(browser), np = browser.newPage.bind(browser);
  browser.newContext = async (...a) => guardContext(await nc(...a));
  browser.newPage = async (...a) => { const p = await np(...a); guardContext(p.context()); return guardPage(p); };
  return browser;
}
/** Playwright の chromium（firefox・webkit は対象外）に見張りを付けたものを返す */
export function guardChromium(chromium) {
  return new Proxy(chromium, {
    get(t, k) {
      if (k === "launch") return async (...a) => guardBrowser(await t.launch(...a));
      if (k === "launchPersistentContext") return async (...a) => guardContext(await t.launchPersistentContext(...a));
      if (k === "connect" || k === "connectOverCDP") return async (...a) => guardBrowser(await t[k](...a));
      const v = t[k]; return typeof v === "function" ? v.bind(t) : v;
    },
  });
}

/** 「直骨令刃海角」の見本画像を作る（目で見る確認用）。フォント指定なし・ゴシック・明朝・等幅・太字を並べる */
export async function writeProof(chromiumBase, outPath, launchOptions = {}) {
  const browser = await guardChromium(chromiumBase).launch(launchOptions);
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 560 }, deviceScaleFactor: 2 });
    const row = (label, style) => `<tr><th>${label}</th><td style="${style}">${PROOF} 選練習記録 あア</td></tr>`;
    await page.setContent(`<!doctype html><html lang="ja"><meta charset="utf-8"><style>body{margin:24px;background:#fff;color:#111}table{border-collapse:collapse}th{font:14px sans-serif;text-align:left;padding:6px 18px 6px 0;color:#555;font-weight:400}td{font-size:44px;padding:6px 0}</style>
      <table>${row("指定なし", "")}${row("sans-serif", "font-family:sans-serif")}${row("system-ui", "font-family:system-ui")}${row("serif", "font-family:serif")}${row("monospace", "font-family:monospace")}${row("太字", "font-family:sans-serif;font-weight:700")}${row("アプリの指定", 'font-family:"Hiragino Sans","Noto Sans JP","Yu Gothic",system-ui,sans-serif')}</table></html>`);
    await page.screenshot({ path: outPath });
  } finally { await browser.close(); }
}

// コマンドとして呼ばれたとき
if (import.meta.url === `file://${process.argv[1]}`) {
  const cmd = process.argv[2] || "check";
  try {
    if (cmd === "check") {
      const p = checkEnvironment();
      if (p === null) console.log("[ja-font-guard] この環境には fontconfig がありません。作業環境の確認はとばします（ページごとの確認は行われます）。");
      else { assertEnvironment(); console.log("[ja-font-guard] OK：作業環境は、漢字を日本語フォントで描く設定です。"); }
    } else if (cmd === "proof") {
      const out = process.argv[3]; if (!out) throw new Error("出力先を書いてください： node ja-font-guard.mjs proof 出力.png");
      const { chromium } = await import("playwright");
      const exe = process.env.PLAYWRIGHT_CHROMIUM || undefined;
      await writeProof(chromium, out, exe ? { executablePath: exe } : {});
      console.log(`[ja-font-guard] 見本を作りました：${out}（「直骨令刃海角」が日本の字形か、目で見て確かめる）`);
    } else throw new Error("使い方： node ja-font-guard.mjs check ／ node ja-font-guard.mjs proof 出力.png");
  } catch (e) { console.error(e.message || e); process.exit(1); }
}
