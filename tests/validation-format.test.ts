import test from 'node:test';
import assert from 'node:assert/strict';
import { formatBytes, formatDuration, formatTimecode } from '../src/utils/format';
import { sanitizeCustomPalette, validateVideoFile } from '../src/utils/validation';

test('formatBytes formats byte sizes cleanly', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.0 MB');
});

test('formatDuration and formatTimecode handle zero and multi-minute durations', () => {
  assert.equal(formatDuration(0), '00:00.0');
  assert.equal(formatDuration(65.4), '01:05.4');
  assert.equal(formatTimecode(12.345), '00:12.35');
});

test('validateVideoFile rejects empty files and non-video extensions with clear messages', () => {
  const empty = validateVideoFile({ name: 'empty.mp4', type: 'video/mp4', size: 0 });
  assert.equal(empty.valid, false);
  assert.ok(empty.reason?.includes('0 bytes'));

  const badType = validateVideoFile({ name: 'notes.pdf', type: 'application/pdf', size: 4096 });
  assert.equal(badType.valid, false);
  assert.ok(badType.reason?.includes('Unsupported file'));

  const validMp4 = validateVideoFile({ name: 'clip.mp4', type: 'video/mp4', size: 102400 });
  assert.equal(validMp4.valid, true);

  const validMov = validateVideoFile({ name: 'iphone.MOV', type: '', size: 102400 });
  assert.equal(validMov.valid, true);
});

test('sanitizeCustomPalette enforces minimum 2 characters and strips newlines', () => {
  assert.equal(sanitizeCustomPalette('a\n'), ' .,:;+*?%S#@');
  assert.equal(sanitizeCustomPalette(' .#@\n'), ' .#@');
});
