import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createZip, crc32 } from '../src/js/zip.js';
import { buildMailto } from '../src/js/mailto.js';
import {
  SAMPLE_DIAMETERS, buildPrompts, promptText, clipFileName, extensionFor, buildManifest, VOICE_SAMPLE_CONSENT_VERSION,
} from '../src/js/voice-sample-core.js';

test('crc32: 既知の値', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  assert.equal(crc32(new Uint8Array()), 0);
});

test('ZIP: 実際の unzip で、中身が壊れず取り出せる', () => {
  const enc = new TextEncoder();
  const files = [
    { name: 'manifest.json', data: enc.encode('{"a":"日本語"}') },
    { name: 'clips/0001_single_24.webm', data: Uint8Array.from({ length: 5000 }, (_, i) => i % 251) },
  ];
  const dir = mkdtempSync(join(tmpdir(), 'zip-'));
  const path = join(dir, 'x.zip');
  writeFileSync(path, createZip(files, new Date(2026, 11, 6, 12, 0, 0)));
  const out = execFileSync('unzip', ['-t', path]).toString();
  assert.match(out, /No errors detected/);
  const listed = execFileSync('unzip', ['-Z1', path]).toString().trim().split('\n');
  assert.deepEqual(listed, ['manifest.json', 'clips/0001_single_24.webm']);
  const text = execFileSync('unzip', ['-p', path, 'manifest.json']).toString();
  assert.equal(text, '{"a":"日本語"}');
});

test('径級は6〜72cmの38種類', () => {
  assert.equal(SAMPLE_DIAMETERS.length, 38);
  assert.equal(SAMPLE_DIAMETERS[0], 6);
  assert.equal(SAMPLE_DIAMETERS.at(-1), 72);
});

test('読み上げの順番：単独は全径級が各rounds回、続けては3〜4個で、すべて実在の径級', () => {
  const prompts = buildPrompts({ rounds: 2, sequences: 10 });
  const singles = prompts.filter((p) => p.kind === 'single');
  const seqs = prompts.filter((p) => p.kind === 'seq');
  assert.equal(singles.length, 76);
  assert.equal(seqs.length, 10);
  for (const d of SAMPLE_DIAMETERS) assert.equal(singles.filter((p) => p.values[0] === d).length, 2);
  for (const s of seqs) {
    assert.ok(s.values.length >= 3 && s.values.length <= 4);
    for (const v of s.values) assert.ok(SAMPLE_DIAMETERS.includes(v));
  }
  assert.equal(promptText({ kind: 'seq', values: [18, 22, 22, 24] }), '18　22　22　24');
});

test('ファイル名と拡張子', () => {
  assert.equal(extensionFor('audio/webm;codecs=opus'), 'webm');
  assert.equal(extensionFor('audio/mp4'), 'm4a');
  assert.equal(extensionFor(''), 'bin');
  assert.equal(clipFileName(6, { kind: 'single', values: [24], mime: 'audio/webm' }), 'clips/0007_single_24.webm');
  assert.equal(clipFileName(76, { kind: 'seq', values: [18, 22, 22, 24], mime: 'audio/mp4' }), 'clips/0077_seq_18-22-22-24.m4a');
});

test('manifest：同意の版と日時を持ち、氏名・連絡先の項目が無い', () => {
  const m = buildManifest({
    consentAt: '2026-12-06T00:00:00.000Z', region: '東北',
    clips: [{ kind: 'single', values: [24], mime: 'audio/webm', ms: 1500 }], appVersion: 'v36',
  });
  assert.equal(m.consentVersion, VOICE_SAMPLE_CONSENT_VERSION);
  assert.equal(m.clips[0].file, 'clips/0001_single_24.webm');
  assert.deepEqual(Object.keys(m).sort(), ['appVersion', 'clips', 'consentAt', 'consentVersion', 'exportedAt', 'format', 'region']);
});

test('mailto：日本語も改行も壊れない', () => {
  const href = buildMailto({ to: 'a@example.com', subject: '【LOG-RA】要望', body: '一行目\n二行目' });
  const url = new URL(href);
  assert.equal(url.protocol, 'mailto:');
  assert.equal(url.pathname, 'a@example.com');
  assert.equal(url.searchParams.get('subject'), '【LOG-RA】要望');
  assert.equal(url.searchParams.get('body'), '一行目\n二行目');
});
