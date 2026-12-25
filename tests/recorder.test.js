import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyLevel,
  describeTake,
  extForMime,
  formatBytes,
  MAX_RECORD_BYTES,
  peakLevel,
  pickRecMime,
  REC_BITRATE,
  validateTake,
} from '../www/lib/recorder.js';

test('mime pick prefers webm/opus, falls back to mp4 (iOS), then ogg', () => {
  assert.equal(pickRecMime(() => true), 'audio/webm;codecs=opus');
  assert.equal(pickRecMime((t) => t === 'audio/mp4'), 'audio/mp4');
  assert.equal(pickRecMime((t) => t.startsWith('audio/ogg')), 'audio/ogg;codecs=opus');
  assert.equal(pickRecMime(() => false), '');
  assert.equal(pickRecMime(null), '');
  assert.equal(pickRecMime(() => { throw new Error('probe'); }), '');
});

test('extension follows the recorded format', () => {
  assert.equal(extForMime('audio/webm;codecs=opus'), 'webm');
  assert.equal(extForMime('audio/mp4'), 'm4a');
  assert.equal(extForMime('audio/ogg;codecs=opus'), 'ogg');
  assert.equal(extForMime(''), 'webm');
  assert.equal(extForMime(undefined), 'webm');
});

test('take gate rejects empty, accidental-tap, and oversize takes', () => {
  assert.deepEqual(validateTake({ size: 0, elapsedMs: 5000 }), { ok: false, reason: 'empty' });
  assert.deepEqual(validateTake({ size: 900, elapsedMs: 120 }), { ok: false, reason: 'too-short' });
  assert.deepEqual(validateTake({ size: MAX_RECORD_BYTES + 1, elapsedMs: 60000 }), { ok: false, reason: 'too-large' });
  assert.deepEqual(validateTake({ size: 42000, elapsedMs: 5000 }), { ok: true, reason: '' });
});

test('bitrate cap keeps a full 60s take well under the storage cap', () => {
  const worstCaseBytes = (REC_BITRATE / 8) * 60;
  assert.ok(worstCaseBytes < MAX_RECORD_BYTES / 4, worstCaseBytes + ' bytes');
});

test('peak level and classification catch a silent capture', () => {
  assert.equal(peakLevel([new Float32Array([0, 0.5, -0.25])]), 0.5);
  assert.equal(peakLevel([new Float32Array(1000)]), 0);
  assert.equal(peakLevel([]), 0);
  assert.equal(classifyLevel(0), 'silent');
  assert.equal(classifyLevel(0.005), 'silent');
  assert.equal(classifyLevel(0.04), 'quiet');
  assert.equal(classifyLevel(0.5), 'ok');
});

test('saved-take line names format, size, length, and warns when silent', () => {
  const good = describeTake({ mime: 'audio/mp4', size: 42 * 1024, seconds: 3.4, peak: 0.6 });
  assert.match(good, /Saved on this device \(M4A, 42 KB, 3s\)\./);
  assert.doesNotMatch(good, /Warning/);
  const silent = describeTake({ mime: 'audio/webm;codecs=opus', size: 9000, seconds: 2, peak: 0 });
  assert.match(silent, /WEBM, 9 KB, 2s/);
  assert.match(silent, /sounds silent/);
  assert.equal(formatBytes(0), '0 KB');
  assert.equal(formatBytes(1536 * 1024), '1.5 MB');
});
