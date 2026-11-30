// Deep-link helpers for per-sound sharing. Pure functions — no DOM,
// so they run in node tests as well as the page.
//
// A shared link always points at the Arcade board:
//   https://workinmanstrokes.github.io/test-builds/head-ang-ers-n-eather/#sound=<id>
// where <id> is a starter sound id from starter-pack.json (e.g. "airhorn").
// The board opens with that pad scrolled into view and highlighted; audio
// itself needs a user tap first, so the highlight is the guarantee.
export const SHARE_BASE = 'https://workinmanstrokes.github.io/test-builds/head-ang-ers-n-eather/';

export function parseSoundHash(hash) {
  if (typeof hash !== 'string') return '';
  const m = /^#sound=([^&#]*)/.exec(hash);
  if (!m || !m[1]) return '';
  try {
    return decodeURIComponent(m[1]);
  } catch (_) {
    return '';
  }
}

export function shareLinkFor(id) {
  return SHARE_BASE + '#sound=' + encodeURIComponent(String(id || ''));
}
