import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCompactCues,
  formatSubtitleTimestamp,
  generatePlainTextPreview,
  generateSrt,
  generateTtml,
  generateWebVtt,
} from '../src/core/caption-generator';
import type { AsciiFrame, CaptionSettings } from '../src/core/types';

const sampleFrames: AsciiFrame[] = [
  {
    index: 0,
    timestamp: 0,
    duration: 0.1,
    columns: 4,
    rows: 2,
    lines: ['..@@', '@@..'],
    colorRuns: [
      [
        { text: '..', hex: '#334155' },
        { text: '@@', hex: '#A5B4FC' },
      ],
      [
        { text: '@@', hex: '#A5B4FC' },
        { text: '..', hex: '#334155' },
      ],
    ],
  },
  {
    index: 1,
    timestamp: 0.1,
    duration: 0.1,
    columns: 4,
    rows: 2,
    lines: ['..@@', '@@..'],
    colorRuns: [
      [
        { text: '..', hex: '#334155' },
        { text: '@@', hex: '#A5B4FC' },
      ],
      [
        { text: '@@', hex: '#A5B4FC' },
        { text: '..', hex: '#334155' },
      ],
    ],
  },
  {
    index: 2,
    timestamp: 0.2,
    duration: 0.1,
    columns: 4,
    rows: 2,
    lines: ['░░░░', '████'],
    colorRuns: [
      [{ text: '░░░░', hex: '#60A5FA' }],
      [{ text: '████', hex: '#FFFFFF' }],
    ],
  },
];

const defaultSettings: CaptionSettings = {
  primaryFormat: 'ttml',
  cueRateFps: 10,
  includeColors: true,
  includeStyleBlock: true,
  deduplicateIdenticalFrames: true,
  maxCueLines: 24,
};

test('formatSubtitleTimestamp formats VTT dot and SRT comma milliseconds', () => {
  assert.equal(formatSubtitleTimestamp(0, '.'), '00:00:00.000');
  assert.equal(formatSubtitleTimestamp(3661.25, ','), '01:01:01,250');
});

test('buildCompactCues merges consecutive identical frames when deduplication enabled', () => {
  const merged = buildCompactCues(sampleFrames, true, 24);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].start, 0);
  assert.ok(Math.abs(merged[0].end - 0.2) < 1e-6);

  const unmerged = buildCompactCues(sampleFrames, false, 24);
  assert.equal(unmerged.length, 3);
});

test('generateWebVtt produces valid WEBVTT header, STYLE block, and color cue tags', () => {
  const { content, cueCount } = generateWebVtt(sampleFrames, defaultSettings);
  assert.equal(cueCount, 2);
  assert.ok(content.startsWith('WEBVTT\n'));
  assert.ok(content.includes('STYLE\n::cue'));
  assert.ok(content.includes('<c.ca5b4fc>@@</c>'));
  assert.ok(content.includes('████'));
});

test('generateSrt strips HTML/CSS tags and preserves UTF-8 Unicode blocks', () => {
  const { content, cueCount } = generateSrt(sampleFrames, defaultSettings);
  assert.equal(cueCount, 2);
  assert.ok(content.includes('00:00:00,000 --> 00:00:00,200'));
  assert.ok(!content.includes('<c.'));
  assert.ok(!content.includes('<span'));
  assert.ok(content.includes('░░░░'));
  assert.ok(content.includes('████'));
});

test('generateTtml emits valid XML with tts styling, hex colors, and <br/> line breaks', () => {
  const { content, cueCount } = generateTtml(sampleFrames, defaultSettings);
  assert.equal(cueCount, 2);
  assert.ok(content.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(content.includes('xml:space="preserve"'));
  assert.ok(content.includes('xmlns:tts="http://www.w3.org/ns/ttml#styling"'));
  assert.ok(content.includes('tts:fontFamily="monospace"'));
  assert.ok(content.includes('tts:color="#A5B4FC"'));
  assert.ok(content.includes('<br/>'));
});

test('generatePlainTextPreview includes frame headers and ASCII rows', () => {
  const txt = generatePlainTextPreview(sampleFrames);
  assert.ok(txt.includes('[Frame #1 | 00:00:00.000 | 4x2]'));
  assert.ok(txt.includes('████'));
});
