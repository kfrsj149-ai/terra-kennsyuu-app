/**
 * 声のサンプルの提供ページ（/voice-sample/）。
 * 通信は一切しない。録音は、この端末のブラウザの中（IndexedDB）にだけ置き、
 * 提供する人が「ファイルにして送る」を押したときだけ、1つの ZIP にして、共有画面かダウンロードで渡す。
 */
import { DICT } from './locales/voice-sample.js';
import { detectLocale } from './i18n.js';
import { createZip } from './zip.js';
import { CONFIG } from './config.js';
import { icon } from './icons.js';
import {
  buildPrompts, promptText, buildManifest, clipFileName, VOICE_SAMPLE_CONSENT_VERSION,
} from './voice-sample-core.js';

const $ = (id) => document.getElementById(id);

/* ---------- 端末の中の保存（このページ専用のデータベース） ---------- */
function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('terra-voice-samples', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore('meta');
      db.createObjectStore('clips', { keyPath: 'index' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
const wrap = (req) => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
let dbp = null;
const db = () => (dbp ??= openDb());
async function metaGet(key, fallback = null) { const d = await db(); const v = await wrap(d.transaction('meta').objectStore('meta').get(key)); return v ?? fallback; }
async function metaSet(key, value) { const d = await db(); await wrap(d.transaction('meta', 'readwrite').objectStore('meta').put(value, key)); }
async function clipPut(clip) { const d = await db(); await wrap(d.transaction('clips', 'readwrite').objectStore('clips').put(clip)); }
async function clipsAll() { const d = await db(); const all = await wrap(d.transaction('clips').objectStore('clips').getAll()); return all.sort((a, b) => a.index - b.index); }
async function clearAll() {
  const d = await db();
  await wrap(d.transaction('clips', 'readwrite').objectStore('clips').clear());
  await wrap(d.transaction('meta', 'readwrite').objectStore('meta').clear());
}

/* ---------- 文言 ---------- */
let lang = 'ja';
const tr = (key) => DICT[lang]?.[key] ?? DICT.ja[key] ?? key;
function applyText() {
  document.documentElement.lang = lang;
  document.title = tr('title');
  const map = {
    'title': 't-title', 'intro': 't-intro', 'consentHead': 't-consentHead', 'c1': 't-c1', 'c2': 't-c2', 'c3': 't-c3', 'c4': 't-c4', 'c5': 't-c5',
    'agree': 't-agree', 'region': 't-region', 'regionNone': 't-regionNone', 'agreeFirst': 't-agreeFirst', 'resume': 't-resume',
    'instruction': 't-instruction', 'done': 't-done', 'language': 't-language',
  };
  for (const [k, id] of Object.entries(map)) $(id).textContent = tr(k);
  $('btn-start').textContent = tr('start');
  $('btn-export').textContent = tr('export');
  $('btn-export-now').textContent = tr('exportNow');
  $('btn-delete').textContent = tr('deleteAll');
  $('btn-delete2').textContent = tr('deleteAll');
  renderRecordButtons();
}

/* ---------- 状態 ---------- */
const state = { prompts: [], cursor: 0, clips: new Map(), recorder: null, stream: null, recording: false, timer: null };

function showErr(msg) { $('err').textContent = msg; $('err').hidden = !msg; }
function show(section) {
  for (const id of ['sec-consent', 'sec-record', 'sec-done']) $(id).hidden = id !== section;
}

function currentClip() { return state.clips.get(state.cursor); }

function renderRecordButtons() {
  const clip = currentClip();
  const btn = $('btn-rec');
  btn.textContent = state.recording ? tr('stop') : clip ? tr('redo') : tr('rec');
  $('btn-next').textContent = tr('next');
  $('btn-next').disabled = state.recording || !clip;
  $('btn-export-now').disabled = state.recording || state.clips.size === 0;
  const status = $('status');
  status.classList.toggle('is-rec', state.recording);
  status.classList.toggle('is-ok', !state.recording && Boolean(clip));
  status.replaceChildren(...(state.recording ? [tr('recording')] : clip ? [icon('check'), ` ${tr('recorded')}`] : []));
}

function renderPrompt() {
  const p = state.prompts[state.cursor];
  $('progress').textContent = `${state.cursor + 1} / ${state.prompts.length}`;
  $('prompt').textContent = promptText(p);
  $('prompt').classList.toggle('seq', p.kind === 'seq');
  renderRecordButtons();
}

/* ---------- 録音 ---------- */
function pickMime() {
  const list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return list.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
}

async function ensureStream() {
  if (state.stream && state.stream.getTracks().some((t) => t.readyState === 'live')) return state.stream;
  state.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
  return state.stream;
}
function releaseStream() {
  state.stream?.getTracks().forEach((t) => t.stop());
  state.stream = null;
}

async function toggleRecord() {
  showErr('');
  if (state.recording) { state.recorder?.stop(); return; }
  let stream;
  try { stream = await ensureStream(); } catch { showErr(tr('micDenied')); return; }
  const mime = pickMime();
  const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  const chunks = [];
  const started = Date.now();
  const index = state.cursor;
  const p = state.prompts[index];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.onstop = async () => {
    clearTimeout(state.timer);
    state.recording = false;
    const type = rec.mimeType || mime || 'audio/webm';
    const blob = new Blob(chunks, { type });
    if (blob.size > 0) {
      const clip = { index, kind: p.kind, values: p.values, mime: type, ms: Date.now() - started, at: new Date().toISOString(), blob };
      await clipPut(clip);
      state.clips.set(index, clip);
    }
    renderRecordButtons();
  };
  state.recorder = rec;
  rec.start();
  state.recording = true;
  renderRecordButtons();
  // 単独は3秒、続けて読むものは7秒で、自動で止める
  state.timer = setTimeout(() => { if (state.recording) rec.stop(); }, p.kind === 'seq' ? 7000 : 3000);
}

async function next() {
  if (state.cursor + 1 >= state.prompts.length) { await metaSet('cursor', state.cursor); releaseStream(); show('sec-done'); return; }
  state.cursor += 1;
  await metaSet('cursor', state.cursor);
  renderPrompt();
}

/* ---------- ファイルにして送る ---------- */
async function exportZip() {
  const clips = [...state.clips.values()].sort((a, b) => a.index - b.index);
  if (!clips.length) return;
  const consent = await metaGet('consent');
  const region = await metaGet('region', null);
  const manifest = buildManifest({ consentAt: consent?.at, region, clips, appVersion: CONFIG.cacheVersion });
  const files = [{ name: 'manifest.json', data: new TextEncoder().encode(JSON.stringify(manifest, null, 2)) }];
  clips.forEach((c, i) => files.push({ name: clipFileName(i, c), data: null, blob: c.blob }));
  for (const f of files) if (f.blob) f.data = new Uint8Array(await f.blob.arrayBuffer());
  const zip = createZip(files.map(({ name, data }) => ({ name, data })));
  const stamp = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const file = new File([zip], `log-ra-voice-samples-${stamp}.zip`, { type: 'application/zip' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url; a.download = file.name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function deleteAll() {
  if (!confirm(tr('deleteConfirm'))) return;
  releaseStream();
  await clearAll();
  state.clips.clear(); state.prompts = []; state.cursor = 0;
  $('agree').checked = false; $('region').value = '';
  $('t-resume').hidden = true;
  updateStartButton();
  show('sec-consent');
}

/* ---------- 開始 ---------- */
function updateStartButton() { $('btn-start').disabled = !$('agree').checked; }

async function start() {
  if (!$('agree').checked) return;
  if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) { showErr(tr('unsupported')); return; }
  await metaSet('consent', { version: VOICE_SAMPLE_CONSENT_VERSION, at: new Date().toISOString() });
  await metaSet('region', $('region').value || null);
  if (!state.prompts.length) {
    state.prompts = buildPrompts();
    state.cursor = 0;
    await metaSet('prompts', state.prompts);
    await metaSet('cursor', 0);
  }
  show('sec-record');
  renderPrompt();
}

async function init() {
  const saved = await metaGet('lang');
  lang = DICT[saved] ? saved : detectLocale();
  $('lang').value = lang;
  const consent = await metaGet('consent');
  const prompts = await metaGet('prompts', []);
  const clips = await clipsAll();
  state.prompts = prompts;
  state.cursor = Math.min(await metaGet('cursor', 0), Math.max(prompts.length - 1, 0));
  clips.forEach((c) => state.clips.set(c.index, c));
  applyText();
  // 前に録音したものがあれば、続きから。同意文の版が変わっていたら、同意しなおす
  const hasWork = clips.length > 0;
  $('t-resume').hidden = !hasWork;
  if (consent?.version === VOICE_SAMPLE_CONSENT_VERSION && prompts.length) {
    $('agree').checked = true;
    updateStartButton();
    if (clips.length >= prompts.length && prompts.length) show('sec-done');
    else { show('sec-record'); renderPrompt(); }
  } else {
    show('sec-consent');
  }
  const region = await metaGet('region', '');
  $('region').value = region || '';
}

$('lang').addEventListener('change', async (e) => { lang = e.target.value; await metaSet('lang', lang); applyText(); });
$('agree').addEventListener('change', updateStartButton);
$('btn-start').addEventListener('click', start);
$('btn-rec').addEventListener('click', toggleRecord);
$('btn-next').addEventListener('click', next);
$('btn-export').addEventListener('click', exportZip);
$('btn-export-now').addEventListener('click', exportZip);
$('btn-delete').addEventListener('click', deleteAll);
$('btn-delete2').addEventListener('click', deleteAll);
document.addEventListener('visibilitychange', () => { if (document.hidden && !state.recording) releaseStream(); });

init().catch((e) => showErr(String(e?.message || e)));
