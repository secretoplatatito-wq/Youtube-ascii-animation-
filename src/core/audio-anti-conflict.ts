import type { ExportSettings, TargetVideoFpsMode } from './types';

/**
 * Resolves the target export render FPS, ensuring Default ('source') always sustains
 * at least 30 FPS (e.g., 30 FPS for <=30 FPS sources, or up to 60 FPS for high-FPS sources).
 */
export function resolveSustainedRenderFps(
  mode: TargetVideoFpsMode,
  detectedSourceFps: number | null
): number {
  if (mode === '24') return 24;
  if (mode === '30') return 30;
  if (mode === '48') return 48;
  if (mode === '60') return 60;
  if (detectedSourceFps && Number.isFinite(detectedSourceFps) && detectedSourceFps > 30) {
    return Math.min(60, Math.round(detectedSourceFps));
  }
  return 30;
}

/**
 * Resolves black-screen canvas dimensions while rounding to even pixel values.
 */
export function resolveBlackOutputDimensions(
  mode: ExportSettings['blackResolutionMode'],
  sourceWidth: number,
  sourceHeight: number
): { width: number; height: number } {
  const makeEven = (n: number) => {
    const r = Math.max(2, Math.round(n));
    return r % 2 === 0 ? r : r + 1;
  };

  if (mode === 'compact-640x360') {
    return { width: 640, height: 360 };
  }
  if (mode === '4k-uhd') {
    const isPortrait = sourceHeight > sourceWidth;
    return isPortrait ? { width: 2160, height: 3840 } : { width: 3840, height: 2160 };
  }
  return {
    width: makeEven(sourceWidth || 640),
    height: makeEven(sourceHeight || 360),
  };
}

/**
 * Pure DSP pass for "Anti-Conflict Audio Mode":
 * Downmixes multi-channel PCM to mono and applies a caption-cadence rhythmic micro-gate
 * (audible ~76% duty cycle with soft 4 ms ramps, 0.24 floor, 0.68 ceiling, and soft tanh ceiling)
 * so music/sound stays recognizable (intentionally slightly choppy) while preventing continuous
 * dense audio peaks or stereo mux overhead from conflicting with rapid caption tracks.
 */
export function applyAntiConflictAudioGate(
  channels: Float32Array[],
  sampleRate: number,
  cueRateFps: number
): Float32Array<ArrayBuffer> {
  if (channels.length === 0 || channels[0].length === 0) {
    return new Float32Array(0);
  }

  const length = channels[0].length;
  const channelCount = channels.length;
  const output = new Float32Array(length);

  const safeRate = Math.max(8000, sampleRate || 48000);
  const gateHz = Math.max(8, Math.min(20, Math.round(cueRateFps || 10)));
  const periodSamples = Math.max(64, Math.round(safeRate / gateHz));
  const rampSamples = Math.min(Math.floor(periodSamples * 0.15), Math.round(safeRate * 0.004));
  const activeSamples = Math.floor(periodSamples * 0.76);

  for (let i = 0; i < length; i++) {
    let sum = 0;
    for (let c = 0; c < channelCount; c++) {
      sum += channels[c][i] ?? 0;
    }
    const mono = sum / channelCount;

    const pos = i % periodSamples;
    let gain = 0.68;

    if (pos < rampSamples) {
      const t = pos / Math.max(1, rampSamples);
      gain = 0.24 + (0.68 - 0.24) * t;
    } else if (pos >= activeSamples && pos < activeSamples + rampSamples) {
      const t = (pos - activeSamples) / Math.max(1, rampSamples);
      gain = 0.68 - (0.68 - 0.24) * t;
    } else if (pos >= activeSamples + rampSamples) {
      gain = 0.24;
    }

    // Gentle soft-limiter to keep output strictly within safe headroom
    const scaled = mono * gain;
    output[i] = Math.tanh(scaled * 1.15) * 0.9;
  }

  return output;
}

/**
 * Decodes source audio via Web Audio API and generates a mono anti-conflict gated AudioBuffer
 * ready for Mediabunny AudioBufferSource or MediaRecorder fallback.
 */
export async function buildAntiConflictAudioBuffer(
  file: File,
  cueRateFps: number
): Promise<AudioBuffer> {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API AudioContext is unavailable for anti-conflict audio gating.');
  }

  const ctx = new AudioCtx();
  try {
    const bytes = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(bytes);

    const channels: Float32Array[] = [];
    for (let c = 0; c < decoded.numberOfChannels; c++) {
      channels.push(decoded.getChannelData(c));
    }

    const gatedSamples = applyAntiConflictAudioGate(channels, decoded.sampleRate, cueRateFps);
    const outBuffer = ctx.createBuffer(1, gatedSamples.length, decoded.sampleRate);
    outBuffer.copyToChannel(gatedSamples, 0);
    return outBuffer;
  } finally {
    await ctx.close().catch(() => {});
  }
}
