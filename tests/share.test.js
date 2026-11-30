import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSoundHash, shareLinkFor, SHARE_BASE } from '../www/lib/share.js';

test('deep-link hash parses to a sound id', () => {
  assert.equal(parseSoundHash('#sound=airhorn'), 'airhorn');
  assert.equal(parseSoundHash('#sound=sad-trombone'), 'sad-trombone');
  assert.equal(parseSoundHash('#sound=air%20horn'), 'air horn');
});

test('deep-link hash ignores anything else', () => {
  assert.equal(parseSoundHash(''), '');
  assert.equal(parseSoundHash('#test'), '');
  assert.equal(parseSoundHash('#sound='), '');
  assert.equal(parseSoundHash('sound=airhorn'), '');
  assert.equal(parseSoundHash(null), '');
  assert.equal(parseSoundHash(undefined), '');
});

test('share link is the Arcade board with the sound hash', () => {
  assert.equal(shareLinkFor('airhorn'), SHARE_BASE + '#sound=airhorn');
  assert.equal(shareLinkFor('sad-trombone'), SHARE_BASE + '#sound=sad-trombone');
  assert.match(SHARE_BASE, /^https:\/\/workinmanstrokes\.github\.io\/test-builds\/head-ang-ers-n-eather\/$/);
});
