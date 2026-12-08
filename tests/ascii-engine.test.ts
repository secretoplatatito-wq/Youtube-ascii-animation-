import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyColorAdjustments,
  applyLuminanceSharpness,
  computeProportionalRows,
  convertRgbaToAsciiFrame,
  quantizeRgb,
  rgbToHex,
} from '../src/core/ascii-engine';
import { DEFAULT_CONVERSION_SETTINGS } from '../src/core/types';

test('rgbToHex converts RGB bytes cleanly to uppercase hex', () => {
  assert.equal(rgbToHex(0, 0, 0), '#000000');
  assert.equal(rgbToHex(255, 165, 0), '#FFA500');
  assert.equal(rgbToHex(300, -10, 128.4), '#FF0080');
});

test('computeProportionalRows accounts for monospace aspect ratio and clamps bounds', () => {
  const rows = computeProportionalRows(1920, 1080, 80);
  assert.ok(rows >= 20 && rows <= 26, `Expected proportional rows ~23, got ${rows}`);
  assert.equal(computeProportionalRows(1920, 1080, 10), 8);
});

test('convertRgbaToAsciiFrame maps dark and bright pixels to distinct palette endpoints', () => {
  const width = 4;
  const height = 2;
  const rgba = new Uint8ClampedArray(width * height * 4);

  // Top row: pure black (0,0,0)
  for (let x = 0; x < width; x++) {
    const p = x * 4;
    rgba[p] = 0;
    rgba[p + 1] = 0;
    rgba[p + 2] = 0;
    rgba[p + 3] = 255;
  }
  // Bottom row: pure white (255,255,255)
  for (let x = 0; x < width; x++) {
    const p = (width + x) * 4;
    rgba[p] = 255;
    rgba[p + 1] = 255;
    rgba[p + 2] = 255;
    rgba[p + 3] = 255;
  }

  const frame = convertRgbaToAsciiFrame(
    rgba,
    width,
    height,
    {
      ...DEFAULT_CONVERSION_SETTINGS,
      preset: 'minimal',
      brightness: 0,
      contrast: 0,
      saturation: 0,
      sharpness: 0,
      invert: false,
      antiFlickerThreshold: 0,
      columns: width,
      rows: height,
    },
    { index: 0, timestamp: 0, duration: 0.1 }
  );

  assert.equal(frame.lines[0], '    ');
  assert.equal(frame.lines[1], '@@@@');
  assert.equal(frame.colorRuns[1][0].text, '@@@@');
});

test('anti-flicker temporal hysteresis suppresses minor luminance jitter', () => {
  const width = 2;
  const height = 1;
  const prevLum = new Uint8Array([100, 200]);

  const rgba = new Uint8ClampedArray([
    103, 103, 103, 255, // delta 3 (within threshold 6 -> kept at 100)
    240, 240, 240, 255, // delta 40 (exceeds threshold 6 -> updated to 240)
  ]);

  const frame = convertRgbaToAsciiFrame(
    rgba,
    width,
    height,
    {
      ...DEFAULT_CONVERSION_SETTINGS,
      brightness: 0,
      contrast: 0,
      saturation: 0,
      sharpness: 0,
      antiFlickerThreshold: 6,
      columns: width,
      rows: height,
    },
    { index: 1, timestamp: 0.1, duration: 0.1, previousLuminance: prevLum }
  );

  assert.equal(frame.luminanceBuffer?.[0], 100);
  assert.equal(frame.luminanceBuffer?.[1], 240);
});

test('applyLuminanceSharpness accentuates center edge pixel', () => {
  const buf = new Uint8Array([
    10, 10, 10,
    10, 100, 10,
    10, 10, 10,
  ]);
  const sharp = applyLuminanceSharpness(buf, 3, 3, 50);
  assert.ok(sharp[4] > 100);
});

test('applyColorAdjustments and quantizeRgb behave deterministically', () => {
  const [r, g, b] = applyColorAdjustments(128, 128, 128, 20, 0, 0);
  assert.ok(r > 128 && g > 128 && b > 128);
  const q = quantizeRgb(129, 129, 129, 64);
  assert.equal(q.length, 3);
});
