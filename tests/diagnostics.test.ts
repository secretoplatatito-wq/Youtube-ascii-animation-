import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUnsupportedCodecMessage,
  createDiagnosticEntry,
  formatDiagnosticLogText,
  formatErrorDetails,
  getMediaErrorDescription,
  inspectCanvasPixelSurface,
  summarizeDiagnosticCounts,
} from '../src/core/diagnostics';
import type { VideoMetadata } from '../src/core/types';

test('formatErrorDetails extracts structured Error metadata and DOMException message', () => {
  const err = new DOMException('Decoding error.', 'EncodingError');
  const formatted = formatErrorDetails(err);
  assert.ok(formatted.message.includes('Decoding error.'));
  assert.ok(formatted.details?.includes('EncodingError'));
});

test('getMediaErrorDescription translates standard HTMLMediaElement error codes', () => {
  assert.ok(
    getMediaErrorDescription({ code: 3, message: 'HEVC NAL error' }).includes('MEDIA_ERR_DECODE (3)')
  );
  assert.ok(
    getMediaErrorDescription({ code: 4, message: '' }).includes('MEDIA_ERR_SRC_NOT_SUPPORTED (4)')
  );
  assert.ok(getMediaErrorDescription(null).includes('Unknown HTML5 media element error'));
});

test('inspectCanvasPixelSurface distinguishes transparent unrendered canvas from opaque black frame', () => {
  const emptyTransparent = new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(inspectCanvasPixelSurface(emptyTransparent), {
    hasOpaquePixels: false,
    maxRgb: 0,
  });

  const opaqueBlack = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 255]);
  assert.deepEqual(inspectCanvasPixelSurface(opaqueBlack), {
    hasOpaquePixels: true,
    maxRgb: 0,
  });

  const litFrame = new Uint8ClampedArray([0, 0, 0, 255, 42, 18, 90, 255]);
  assert.deepEqual(inspectCanvasPixelSurface(litFrame), {
    hasOpaquePixels: true,
    maxRgb: 90,
  });
});

test('formatDiagnosticLogText builds a complete report with source metadata and log counts', () => {
  const sampleMeta: VideoMetadata = {
    fileName: 'purple-eyes.mp4',
    fileSize: 19048710,
    mimeType: 'video/mp4',
    containerName: 'MP4',
    duration: 21.7,
    width: 4096,
    height: 2802,
    estimatedFps: 30,
    videoCodec: 'hevc',
    hasAudio: true,
    audioCodec: 'aac',
    audioChannels: 2,
    audioSampleRate: 48000,
    canDecodeVideoWithWebCodecs: false,
    canDecodeAudioWithWebCodecs: true,
    inspectionEngine: 'mediabunny',
  };

  const entries = [
    createDiagnosticEntry('info', 'inspection', 'Inspected purple-eyes.mp4'),
    createDiagnosticEntry('warn', 'frame-sampling', 'WebCodecs skipped for HEVC'),
    createDiagnosticEntry(
      'error',
      'frame-sampling',
      'HTMLVideoElement failed to decode HEVC frames',
      'code=4\nMEDIA_ERR_SRC_NOT_SUPPORTED'
    ),
  ];

  const counts = summarizeDiagnosticCounts(entries);
  assert.equal(counts.total, 3);
  assert.equal(counts.errors, 1);
  assert.equal(counts.warnings, 1);
  assert.equal(counts.infos, 1);

  const reportText = formatDiagnosticLogText(entries, sampleMeta, null);
  assert.ok(reportText.includes('purple-eyes.mp4'));
  assert.ok(reportText.includes('videoCodec=hevc'));
  assert.ok(reportText.includes('[ERROR] [frame-sampling]'));
  assert.ok(reportText.includes('MEDIA_ERR_SRC_NOT_SUPPORTED'));

  const hevcAdvice = buildUnsupportedCodecMessage(sampleMeta, 'frame sampling');
  assert.ok(hevcAdvice.includes('HEVC'));
  assert.ok(hevcAdvice.includes('4096x2802'));
});
