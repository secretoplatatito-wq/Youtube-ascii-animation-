import type {
  BrowserCapabilities,
  DiagnosticLevel,
  DiagnosticLogEntry,
  DiagnosticStage,
  VideoMetadata,
} from './types';

let seqCounter = 0;

export function createDiagnosticEntry(
  level: DiagnosticLevel,
  stage: DiagnosticStage,
  message: string,
  details?: string,
  timestamp = new Date().toISOString()
): DiagnosticLogEntry {
  seqCounter += 1;
  return {
    id: `diag-${Date.now()}-${seqCounter}`,
    timestamp,
    level,
    stage,
    message,
    details: details && details.trim().length > 0 ? details.trim() : undefined,
  };
}

export function formatErrorDetails(err: unknown): {
  message: string;
  details?: string;
} {
  if (err instanceof Error) {
    const name = err.name || 'Error';
    const message = err.message || 'Unknown error';
    const parts: string[] = [`${name}: ${message}`];
    if ('code' in err && (err as { code?: unknown }).code !== undefined) {
      parts.push(`code=${String((err as { code?: unknown }).code)}`);
    }
    if (err.stack) {
      const stackLines = err.stack
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 6);
      if (stackLines.length > 0) {
        parts.push(stackLines.join('\n'));
      }
    }
    return {
      message: message === name ? name : `${name}: ${message}`,
      details: parts.join('\n'),
    };
  }

  if (typeof err === 'string') {
    return { message: err };
  }

  try {
    return {
      message: 'Non-standard runtime failure',
      details: JSON.stringify(err),
    };
  } catch {
    return {
      message: String(err),
    };
  }
}

export function getMediaErrorDescription(
  mediaError: { code: number; message?: string } | null | undefined
): string {
  if (!mediaError) {
    return 'Unknown HTML5 media element error (no MediaError details exposed).';
  }

  let label: string;
  switch (mediaError.code) {
    case 1:
      label = 'MEDIA_ERR_ABORTED (1): Playback or loading aborted.';
      break;
    case 2:
      label = 'MEDIA_ERR_NETWORK (2): Network or blob read error while loading media.';
      break;
    case 3:
      label = 'MEDIA_ERR_DECODE (3): Browser media pipeline failed to decode the video or audio stream.';
      break;
    case 4:
      label = 'MEDIA_ERR_SRC_NOT_SUPPORTED (4): Container or codec is unsupported by this browser.';
      break;
    default:
      label = `MediaError (${mediaError.code})`;
      break;
  }

  return mediaError.message ? `${label} Detail: ${mediaError.message}` : label;
}

export function buildUnsupportedCodecMessage(metadata: VideoMetadata, stageLabel: string): string {
  const codecUpper = metadata.videoCodec ? metadata.videoCodec.toUpperCase() : 'UNKNOWN';
  const res = metadata.width > 0 && metadata.height > 0 ? `${metadata.width}x${metadata.height}` : 'unknown resolution';

  if (metadata.videoCodec === 'hevc') {
    return (
      `Browser cannot decode ${codecUpper} (H.265) video frames (${res}) during ${stageLabel}. ` +
      'This browser environment lacks a working HEVC decoder (both WebCodecs VideoDecoder and HTML5 video decode failed). ' +
      'Convert the clip to H.264/AVC MP4 or VP9 WebM, or open this page in Safari / Edge / Desktop Chrome with OS HEVC support.'
    );
  }

  return (
    `Browser cannot decode ${codecUpper} video frames (${res}) during ${stageLabel}. ` +
    'Re-encode the video to H.264 (AVC) MP4 or VP9 WebM and try again.'
  );
}

/**
 * Checks whether an RGBA image buffer has any non-zero alpha pixels rendered by drawImage,
 * plus whether RGB pixels contain non-black signal. Used to distinguish an undecoded
 * transparent video surface (alpha=0) from a legitimate dark video frame (alpha=255).
 */
export function inspectCanvasPixelSurface(rgba: Uint8ClampedArray): {
  hasOpaquePixels: boolean;
  maxRgb: number;
} {
  let hasOpaquePixels = false;
  let maxRgb = 0;

  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] > 0) {
      hasOpaquePixels = true;
    }
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    if (r > maxRgb) maxRgb = r;
    if (g > maxRgb) maxRgb = g;
    if (b > maxRgb) maxRgb = b;
    if (hasOpaquePixels && maxRgb > 8) {
      return { hasOpaquePixels: true, maxRgb };
    }
  }

  return { hasOpaquePixels, maxRgb };
}

export function summarizeDiagnosticCounts(entries: DiagnosticLogEntry[]): {
  total: number;
  errors: number;
  warnings: number;
  infos: number;
} {
  let errors = 0;
  let warnings = 0;
  let infos = 0;

  for (const entry of entries) {
    if (entry.level === 'error') errors += 1;
    else if (entry.level === 'warn') warnings += 1;
    else infos += 1;
  }

  return {
    total: entries.length,
    errors,
    warnings,
    infos,
  };
}

export function formatLogTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

export function formatDiagnosticLogText(
  entries: DiagnosticLogEntry[],
  metadata?: VideoMetadata | null,
  capabilities?: BrowserCapabilities | null
): string {
  const lines: string[] = [
    'ASCII Motion Studio — Diagnostic & Failure Log',
    `Exported At: ${new Date().toISOString()}`,
  ];

  if (typeof navigator !== 'undefined' && navigator.userAgent) {
    lines.push(`User Agent: ${navigator.userAgent}`);
  }

  if (capabilities) {
    lines.push(
      `Browser Capabilities: WebCodecs(dec=${capabilities.webCodecsVideoDecoder}, enc=${capabilities.webCodecsVideoEncoder}), ` +
        `MP4(H264=${capabilities.mp4H264Encode}, AAC=${capabilities.mp4AacEncode}), ` +
        `WebM(VP9=${capabilities.webmVp9Encode}, Opus=${capabilities.webmOpusEncode}), ` +
        `MediaRecorder=${capabilities.mediaRecorderSupported}`
    );
  }

  if (metadata) {
    lines.push(
      `Source Video: ${metadata.fileName} (${metadata.fileSize} bytes) · ${metadata.containerName} · ` +
        `${metadata.width}x${metadata.height} · ${metadata.duration.toFixed(2)}s · ` +
        `videoCodec=${metadata.videoCodec ?? 'unknown'} (webcodecs=${metadata.canDecodeVideoWithWebCodecs}) · ` +
        `audioCodec=${metadata.audioCodec ?? (metadata.hasAudio ? 'unknown' : 'none')} (channels=${metadata.audioChannels ?? 'n/a'}, rate=${metadata.audioSampleRate ?? 'n/a'})`
    );
  }

  lines.push('');

  if (entries.length === 0) {
    lines.push('(No diagnostic events recorded)');
  } else {
    for (const entry of entries) {
      lines.push(
        `[${entry.timestamp}] [${entry.level.toUpperCase()}] [${entry.stage}] ${entry.message}`
      );
      if (entry.details) {
        const indented = entry.details
          .split('\n')
          .map((line) => `    ${line}`)
          .join('\n');
        lines.push(indented);
      }
    }
  }

  return lines.join('\n');
}
