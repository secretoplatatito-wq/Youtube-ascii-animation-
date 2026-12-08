import {
  ASCII_PALETTES,
  type AsciiCellRun,
  type AsciiConversionSettings,
  type AsciiFrame,
} from './types';

export function clampByte(value: number): number {
  if (value <= 0) return 0;
  if (value >= 255) return 255;
  return Math.round(value);
}

export function rgbToHex(r: number, g: number, b: number): string {
  const hr = clampByte(r).toString(16).padStart(2, '0');
  const hg = clampByte(g).toString(16).padStart(2, '0');
  const hb = clampByte(b).toString(16).padStart(2, '0');
  return `#${hr}${hg}${hb}`.toUpperCase();
}

/**
 * Quantize RGB channels to reduce caption cue color fragmentation (e.g., 16-level or 32-level steps)
 * so run-length encoded TTML/VTT spans stay compact and readable.
 */
export function quantizeRgb(r: number, g: number, b: number, step = 32): [number, number, number] {
  const half = Math.floor(step / 2);
  const qr = clampByte(Math.round((r + half) / step) * step - half);
  const qg = clampByte(Math.round((g + half) / step) * step - half);
  const qb = clampByte(Math.round((b + half) / step) * step - half);
  return [qr, qg, qb];
}

export function resolvePalette(settings: AsciiConversionSettings): string {
  if (settings.preset === 'custom') {
    const cleaned = settings.customPalette.replace(/[\r\n]/g, '');
    return cleaned.length >= 2 ? cleaned : ASCII_PALETTES.standard.chars;
  }
  return ASCII_PALETTES[settings.preset].chars;
}

/**
 * Compute proportional row count for monospace ASCII character aspect ratios (~0.52 width/height).
 */
export function computeProportionalRows(
  videoWidth: number,
  videoHeight: number,
  columns: number,
  maxRows = 48
): number {
  if (videoWidth <= 0 || videoHeight <= 0 || columns <= 0) return 20;
  const charAspect = 0.52;
  const rawRows = Math.round((columns * (videoHeight / videoWidth)) * charAspect);
  return Math.max(8, Math.min(maxRows, rawRows));
}

export function applyColorAdjustments(
  r: number,
  g: number,
  b: number,
  brightness: number,
  contrast: number,
  saturation: number
): [number, number, number] {
  // Brightness offset (-100..100 mapped to -128..128)
  const bOffset = (brightness / 100) * 128;
  // Contrast factor (-100..100)
  const cVal = (contrast / 100) * 255;
  const cFactor = (259 * (cVal + 255)) / (255 * (259 - cVal));

  let nr = cFactor * (r + bOffset - 128) + 128;
  let ng = cFactor * (g + bOffset - 128) + 128;
  let nb = cFactor * (b + bOffset - 128) + 128;

  // Saturation adjustment around Rec.709 luminance
  if (saturation !== 0) {
    const lum = 0.2126 * nr + 0.7152 * ng + 0.0722 * nb;
    const satScale = 1 + saturation / 100;
    nr = lum + (nr - lum) * satScale;
    ng = lum + (ng - lum) * satScale;
    nb = lum + (nb - lum) * satScale;
  }

  return [clampByte(nr), clampByte(ng), clampByte(nb)];
}

/**
 * Apply fast 3x3 unsharp mask directly on the grid luminance buffer.
 */
export function applyLuminanceSharpness(
  lumBuffer: Uint8Array,
  width: number,
  height: number,
  sharpnessAmount: number
): Uint8Array {
  if (sharpnessAmount <= 0 || width < 3 || height < 3) {
    return lumBuffer;
  }
  const amount = (sharpnessAmount / 100) * 1.4;
  const output = new Uint8Array(lumBuffer.length);
  output.set(lumBuffer);

  for (let y = 1; y < height - 1; y++) {
    const rowOffset = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = rowOffset + x;
      const center = lumBuffer[idx];
      const neighbors =
        (lumBuffer[idx - 1] +
          lumBuffer[idx + 1] +
          lumBuffer[idx - width] +
          lumBuffer[idx + width]) *
        0.25;
      output[idx] = clampByte(center + (center - neighbors) * amount);
    }
  }
  return output;
}

/**
 * Pure, deterministic RGBA-to-ASCII frame converter.
 * Works identically inside Web Workers, Node unit tests, and the main thread.
 */
export function convertRgbaToAsciiFrame(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  settings: AsciiConversionSettings,
  meta: {
    index: number;
    timestamp: number;
    duration: number;
    previousLuminance?: Uint8Array;
  }
): AsciiFrame {
  const palette = resolvePalette(settings);
  const paletteMax = palette.length - 1;
  const totalPixels = width * height;
  const rawLuminance = new Uint8Array(totalPixels);
  const adjustedRgb = new Uint8Array(totalPixels * 3);

  for (let i = 0; i < totalPixels; i++) {
    const p = i * 4;
    const [ar, ag, ab] = applyColorAdjustments(
      rgba[p] ?? 0,
      rgba[p + 1] ?? 0,
      rgba[p + 2] ?? 0,
      settings.brightness,
      settings.contrast,
      settings.saturation
    );
    const rgbIdx = i * 3;
    adjustedRgb[rgbIdx] = ar;
    adjustedRgb[rgbIdx + 1] = ag;
    adjustedRgb[rgbIdx + 2] = ab;
    rawLuminance[i] = clampByte(0.2126 * ar + 0.7152 * ag + 0.0722 * ab);
  }

  const sharpenedLuminance = applyLuminanceSharpness(
    rawLuminance,
    width,
    height,
    settings.sharpness
  );

  // Temporal anti-flicker hysteresis: if luminance delta vs previous frame is within threshold,
  // retain previous luminance so minor compression noise doesn't cause glyph jitter.
  const finalLuminance = new Uint8Array(totalPixels);
  const threshold = Math.max(0, settings.antiFlickerThreshold);
  const prev = meta.previousLuminance;
  const canComparePrev = prev && prev.length === totalPixels && threshold > 0;

  for (let i = 0; i < totalPixels; i++) {
    const curr = sharpenedLuminance[i];
    if (canComparePrev && Math.abs(curr - prev[i]) <= threshold) {
      finalLuminance[i] = prev[i];
    } else {
      finalLuminance[i] = curr;
    }
  }

  const lines: string[] = [];
  const colorRuns: AsciiCellRun[][] = [];

  for (let y = 0; y < height; y++) {
    let lineChars = '';
    const rowRuns: AsciiCellRun[] = [];
    let currentHex = '';
    let currentRunText = '';

    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      let lum = finalLuminance[idx];
      if (settings.invert) {
        lum = 255 - lum;
      }

      const charIdx = Math.min(paletteMax, Math.max(0, Math.round((lum / 255) * paletteMax)));
      const char = palette[charIdx] ?? ' ';
      lineChars += char;

      let hex = '#E2E8F0';
      if (settings.colorMode === 'grayscale') {
        const gVal = clampByte(Math.max(42, lum));
        hex = rgbToHex(gVal, gVal, gVal);
      } else if (settings.colorMode === 'monochrome') {
        hex = '#A5B4FC';
      } else if (settings.colorMode === 'custom-foreground') {
        hex = settings.monochromeColor || '#818CF8';
      } else if (settings.colorMode === 'ansi-quantized') {
        const rgbIdx = idx * 3;
        const [qr, qg, qb] = quantizeRgb(
          adjustedRgb[rgbIdx],
          adjustedRgb[rgbIdx + 1],
          adjustedRgb[rgbIdx + 2],
          64
        );
        hex = rgbToHex(qr, qg, qb);
      } else {
        // original-rgb (quantized slightly by 16 for compact RLE spans without visible banding)
        const rgbIdx = idx * 3;
        const [qr, qg, qb] = quantizeRgb(
          adjustedRgb[rgbIdx],
          adjustedRgb[rgbIdx + 1],
          adjustedRgb[rgbIdx + 2],
          16
        );
        hex = rgbToHex(qr, qg, qb);
      }

      if (hex === currentHex) {
        currentRunText += char;
      } else {
        if (currentRunText.length > 0) {
          rowRuns.push({ text: currentRunText, hex: currentHex });
        }
        currentHex = hex;
        currentRunText = char;
      }
    }

    if (currentRunText.length > 0) {
      rowRuns.push({ text: currentRunText, hex: currentHex });
    }

    lines.push(lineChars);
    colorRuns.push(rowRuns);
  }

  return {
    index: meta.index,
    timestamp: meta.timestamp,
    duration: meta.duration,
    columns: width,
    rows: height,
    lines,
    colorRuns,
    luminanceBuffer: finalLuminance,
  };
}
