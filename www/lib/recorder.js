/**
 * Pure mic-recorder helpers, split out of app.js so the parts of the
 * capture loop that can be checked without a microphone are covered by
 * node tests (tests/recorder.test.js): format choice, size/duration
 * limits, level classification, and the saved-take description.
 * Real-device capture is still gated by TESTING.md — nothing here claims
 * a device test has passed.
 */

// Preferred capture formats, best first. webm/opus is what Chrome and
// Android produce; mp4/AAC is iOS Safari's; ogg is the Firefox fallback.
export const REC_MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/ogg',
];

// 64 kbps mono speech is plenty for a soundboard clip and bounds a full
// 60 s take to roughly 480 KB, well under the storage cap below, instead
// of whatever default bitrate a browser happens to pick.
export const REC_BITRATE = 64000;
export const MAX_RECORD_BYTES = 4 * 1024 * 1024;
// A tap shorter than this is an accidental double-tap, not a take.
export const MIN_RECORD_MS = 300;

export function pickRecMime(isSupported) {
  if (typeof isSupported !== 'function') return '';
  for (const type of REC_MIME_CANDIDATES) {
    try {
      if (isSupported(type)) return type;
    } catch (_) { /* a throwing probe counts as unsupported */ }
  }
  return '';
}

export function extForMime(type) {
  if (!type) return 'webm';
  if (type.includes('mp4')) return 'm4a';
  if (type.includes('ogg')) return 'ogg';
  if (type.includes('mpeg') || type.includes('mp3')) return 'mp3';
  if (type.includes('wav')) return 'wav';
  return 'webm';
}

/** Gate a finished take before it is stored. Returns { ok, reason }. */
export function validateTake({ size, elapsedMs }) {
  if (!size) return { ok: false, reason: 'empty' };
  if (elapsedMs != null && elapsedMs < MIN_RECORD_MS) return { ok: false, reason: 'too-short' };
  if (size > MAX_RECORD_BYTES) return { ok: false, reason: 'too-large' };
  return { ok: true, reason: '' };
}

/**
 * Peak absolute sample across channels (array of Float32Array-like).
 * Strided so a 60 s buffer is scanned in well under a frame.
 */
export function peakLevel(channels) {
  let peak = 0;
  for (const data of channels || []) {
    if (!data || !data.length) continue;
    const stride = Math.max(1, Math.floor(data.length / 20000));
    for (let i = 0; i < data.length; i += stride) {
      const v = Math.abs(data[i]);
      if (v > peak) peak = v;
    }
  }
  return peak;
}

/** 'silent' means the mic captured essentially nothing (muted/wrong input). */
export function classifyLevel(peak) {
  if (!(peak >= 0.01)) return 'silent';
  if (peak < 0.08) return 'quiet';
  return 'ok';
}

export function formatBytes(size) {
  if (!size) return '0 KB';
  if (size < 1024 * 1024) return Math.max(1, Math.round(size / 1024)) + ' KB';
  return (size / (1024 * 1024)).toFixed(1) + ' MB';
}

/** One plain line the tester can read back: format, size, length, level. */
export function describeTake({ mime, size, seconds, peak }) {
  const format = extForMime(mime).toUpperCase();
  const length = Math.max(1, Math.round(seconds || 0)) + 's';
  let line = 'Saved on this device (' + format + ', ' + formatBytes(size) + ', ' + length + ').';
  const level = classifyLevel(peak);
  if (level === 'silent') {
    line += ' Warning: it sounds silent — check the microphone is not muted, then record again if the pad plays nothing.';
  } else if (level === 'quiet') {
    line += ' It is quiet — hold the phone closer next time for a louder pad.';
  }
  return line;
}
