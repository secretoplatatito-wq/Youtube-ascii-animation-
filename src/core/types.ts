export type AsciiPresetId =
  | 'standard'
  | 'dense'
  | 'minimal'
  | 'high-contrast'
  | 'blocks'
  | 'custom';

export type AsciiColorMode =
  | 'deep-truecolor'
  | 'grayscale'
  | 'monochrome'
  | 'original-rgb'
  | 'ansi-quantized'
  | 'custom-foreground';

export type SubtitleFormatId = 'vtt' | 'srt' | 'ttml' | 'ytt';

export type ExportContainerFormat = 'mp4' | 'webm';

export type AudioExportMode = 'with-sound' | 'anti-conflict' | 'no-sound';

export type TargetVideoFpsMode = 'source' | '24' | '30' | '48' | '60';

export interface AsciiConversionSettings {
  preset: AsciiPresetId;
  customPalette: string;
  colorMode: AsciiColorMode;
  monochromeColor: string;
  columns: number;
  rows: number;
  autoColumns: boolean;
  auto4kCaption: boolean;
  lockAspectRatio: boolean;
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  sharpness: number; // 0 to 100
  invert: boolean;
  antiFlickerThreshold: number; // 0 to 30 luminance delta deadband
  targetPreviewFps: number; // 30 or 60 default
}

export interface CaptionSettings {
  primaryFormat: SubtitleFormatId;
  cueRateFps: number; // 1, 2, 5, 10, 15, 30, 48, 60
  includeColors: boolean;
  includeStyleBlock: boolean;
  deduplicateIdenticalFrames: boolean;
  maxCueLines: number;
}

export interface ExportSettings {
  targetVideoFps: number; // resolved >= 30 for default/sustained modes
  targetVideoFpsMode: TargetVideoFpsMode;
  containerFormat: ExportContainerFormat;
  audioMode: AudioExportMode;
  preserveAudio: boolean;
  blackResolutionMode: 'compact-640x360' | 'source-even' | '4k-uhd';
}

export interface VideoMetadata {
  fileName: string;
  fileSize: number;
  mimeType: string;
  containerName: string;
  duration: number;
  width: number;
  height: number;
  estimatedFps: number | null;
  videoCodec: string | null;
  hasAudio: boolean;
  audioCodec: string | null;
  audioChannels: number | null;
  audioSampleRate: number | null;
  canDecodeVideoWithWebCodecs: boolean;
  canDecodeAudioWithWebCodecs: boolean;
  inspectionEngine: 'mediabunny' | 'html-video-fallback';
}

export interface AsciiCellRun {
  text: string;
  hex: string;
}

export interface AsciiFrame {
  index: number;
  timestamp: number; // seconds
  duration: number; // seconds
  columns: number;
  rows: number;
  lines: string[];
  /** Per-row run-length encoded color runs for fast canvas & TTML/VTT output */
  colorRuns: AsciiCellRun[][];
  /** Raw luminance matrix (0..255) for anti-flicker temporal stabilization */
  luminanceBuffer?: Uint8Array;
}

export interface GeneratedArtifact {
  id: 'video' | 'vtt' | 'srt' | 'ttml' | 'ytt' | 'txt' | 'report';
  fileName: string;
  label: string;
  format: string;
  description: string;
  blob: Blob;
  url: string;
  sizeBytes: number;
  youtubeCompatible: boolean;
  notes: string;
}

export interface ProcessingReport {
  generatedAt: string;
  appName: string;
  source: {
    fileName: string;
    fileSizeBytes: number;
    durationSeconds: number;
    resolution: string;
    detectedFps: number | null;
    videoCodec: string | null;
    audioCodec: string | null;
    hasAudio: boolean;
  };
  conversion: AsciiConversionSettings;
  captions: {
    cueRateFps: number;
    totalFramesSampled: number;
    totalCuesEmitted: number;
    includeColors: boolean;
    deduplicateIdenticalFrames: boolean;
  };
  videoExport: {
    targetFps: number;
    actualContainer: ExportContainerFormat;
    encoderPath:
      | 'mediabunny-webcodecs'
      | 'mediabunny-canvas-composable'
      | 'mediabunny-audio-transcode'
      | 'mediabunny-audio-anti-conflict'
      | 'mediabunny-video-only'
      | 'mediarecorder-fallback';
    audioMode: AudioExportMode;
    audioPreserved: boolean;
    audioModeDescription: string;
    outputWidth: number;
    outputHeight: number;
    elapsedMs: number;
  };
  youtubeNotes: string[];
}

export type DiagnosticLevel = 'info' | 'warn' | 'error';

export type DiagnosticStage =
  | 'inspection'
  | 'preview'
  | 'frame-sampling'
  | 'captions'
  | 'black-video'
  | 'export';

export interface DiagnosticLogEntry {
  id: string;
  timestamp: string; // ISO string
  level: DiagnosticLevel;
  stage: DiagnosticStage;
  message: string;
  details?: string;
}

export interface BrowserCapabilities {
  secureContext: boolean;
  webCodecsVideoDecoder: boolean;
  webCodecsVideoEncoder: boolean;
  webCodecsAudioDecoder: boolean;
  webCodecsAudioEncoder: boolean;
  offscreenCanvas: boolean;
  webWorkers: boolean;
  mp4H264Encode: boolean;
  mp4AacEncode: boolean;
  webmVp9Encode: boolean;
  webmOpusEncode: boolean;
  mediaRecorderSupported: boolean;
  mediaRecorderMp4: boolean;
  mediaRecorderWebm: boolean;
  isMobileOrAndroid: boolean;
}

export interface PerformanceMetrics {
  requestedFps: number;
  renderTargetFps: number;
  actualFps: number;
  lastRenderMs: number;
  droppedFrames: number;
  adaptiveWarning: string | null;
}

export const ASCII_PALETTES: Record<Exclude<AsciiPresetId, 'custom'>, { label: string; chars: string; description: string }> = {
  standard: {
    label: 'Standard ASCII',
    chars: ' .,:;+*?%S#@',
    description: 'Balanced 12-step ramp for crisp shapes across dark backgrounds.',
  },
  dense: {
    label: 'Dense ASCII',
    chars: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
    description: '70-level gradient for smooth shading on detailed footage.',
  },
  minimal: {
    label: 'Minimal ASCII',
    chars: ' .:-=+*#%@',
    description: 'Compact 10-step ramp optimized for low-bitrate subtitle readability.',
  },
  'high-contrast': {
    label: 'High-Contrast',
    chars: '  .:*#%@',
    description: 'Punchy dark-to-bright separation for silhouettes and high-motion clips.',
  },
  blocks: {
    label: 'Unicode Blocks',
    chars: ' ░▒▓█',
    description: 'Clean Unicode block shading (supported in UTF-8 VTT, SRT, and TTML).',
  },
};

export const DEFAULT_CONVERSION_SETTINGS: AsciiConversionSettings = {
  preset: 'standard',
  customPalette: ' .,:;+*?%S#@',
  colorMode: 'deep-truecolor',
  monochromeColor: '#A5B4FC',
  columns: 56,
  rows: 22,
  autoColumns: true,
  auto4kCaption: false,
  lockAspectRatio: true,
  brightness: 0,
  contrast: 15,
  saturation: 22,
  sharpness: 15,
  invert: false,
  antiFlickerThreshold: 4,
  targetPreviewFps: 30,
};

export const DEFAULT_CAPTION_SETTINGS: CaptionSettings = {
  primaryFormat: 'ttml',
  cueRateFps: 10,
  includeColors: true,
  includeStyleBlock: true,
  deduplicateIdenticalFrames: true,
  maxCueLines: 28,
};

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  targetVideoFps: 30,
  targetVideoFpsMode: 'source',
  containerFormat: 'mp4',
  audioMode: 'with-sound',
  preserveAudio: true,
  blackResolutionMode: 'compact-640x360',
};
