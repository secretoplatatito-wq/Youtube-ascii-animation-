import coreUrlAsset from '@ffmpeg/core?url';
import wasmUrlAsset from '@ffmpeg/core/wasm?url';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { convertRgbaToAsciiFrame } from './ascii-engine';
import { createDiagnosticEntry, formatErrorDetails } from './diagnostics';
import type { AsciiConversionSettings, AsciiFrame, DiagnosticLogEntry } from './types';

type LogCallback = (entry: DiagnosticLogEntry) => void;

const CDN_CORE_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';

let sharedCoreBlobUrl: string | null = null;
let sharedWasmBlobUrl: string | null = null;

function resolveAbsoluteAssetUrl(relativeOrAbsolute: string): string {
  if (typeof window === 'undefined') return relativeOrAbsolute;
  return new URL(relativeOrAbsolute, window.location.href).href;
}

async function ensureFfmpegCoreUrls(onLog?: LogCallback): Promise<{
  coreURL: string;
  wasmURL: string;
}> {
  if (sharedCoreBlobUrl && sharedWasmBlobUrl) {
    return { coreURL: sharedCoreBlobUrl, wasmURL: sharedWasmBlobUrl };
  }

  try {
    const absCore = resolveAbsoluteAssetUrl(coreUrlAsset);
    const absWasm = resolveAbsoluteAssetUrl(wasmUrlAsset);
    const [coreBlob, wasmBlob] = await Promise.all([
      toBlobURL(absCore, 'text/javascript'),
      toBlobURL(absWasm, 'application/wasm'),
    ]);
    sharedCoreBlobUrl = coreBlob;
    sharedWasmBlobUrl = wasmBlob;
    return { coreURL: coreBlob, wasmURL: wasmBlob };
  } catch (localErr) {
    const formatted = formatErrorDetails(localErr);
    onLog?.(
      createDiagnosticEntry(
        'warn',
        'frame-sampling',
        `Local @ffmpeg/core asset load failed (${formatted.message}); trying CDN fallback.`,
        formatted.details
      )
    );
    const [coreBlob, wasmBlob] = await Promise.all([
      toBlobURL(`${CDN_CORE_BASE}/ffmpeg-core.js`, 'text/javascript'),
      toBlobURL(`${CDN_CORE_BASE}/ffmpeg-core.wasm`, 'application/wasm'),
    ]);
    sharedCoreBlobUrl = coreBlob;
    sharedWasmBlobUrl = wasmBlob;
    return { coreURL: coreBlob, wasmURL: wasmBlob };
  }
}

async function createLoadedFfmpeg(
  signal: AbortSignal,
  onProgressPercent: (ratio: number) => void,
  onLog?: LogCallback
): Promise<FFmpeg> {
  if (signal.aborted) {
    throw new DOMException('Operation canceled by user.', 'AbortError');
  }

  const ffmpeg = new FFmpeg();
  const urls = await ensureFfmpegCoreUrls(onLog);

  if (signal.aborted) {
    throw new DOMException('Operation canceled by user.', 'AbortError');
  }

  const progressHandler = ({ progress }: { progress: number }) => {
    if (Number.isFinite(progress)) {
      onProgressPercent(Math.max(0, Math.min(1, progress)));
    }
  };
  ffmpeg.on('progress', progressHandler);

  await ffmpeg.load(urls, { signal });
  return ffmpeg;
}

export async function sampleFramesViaFfmpegWasm(params: {
  file: File;
  durationSeconds: number;
  cueRateFps: number;
  conversionSettings: AsciiConversionSettings;
  signal: AbortSignal;
  onProgress: (percent: number, message: string) => void;
  onLog?: LogCallback;
}): Promise<AsciiFrame[]> {
  const {
    file,
    durationSeconds,
    cueRateFps,
    conversionSettings,
    signal,
    onProgress,
    onLog,
  } = params;

  const cols = Math.max(2, conversionSettings.columns);
  const rows = Math.max(2, conversionSettings.rows);
  const fps = Math.max(1, cueRateFps);
  const extMatch = /\.([a-zA-Z0-9]+)$/.exec(file.name);
  const inputName = `input.${(extMatch?.[1] || 'mp4').toLowerCase()}`;
  const outputName = 'frames.rgba';

  onProgress(6, 'Loading software WASM decoder (@ffmpeg/core) for unsupported codec...');
  onLog?.(
    createDiagnosticEntry(
      'info',
      'frame-sampling',
      `Initializing single-thread WASM software decoder (@ffmpeg/core) for "${file.name}" (${cols}x${rows} @ ${fps} cues/sec).`
    )
  );

  let ffmpeg: FFmpeg | null = null;
  const abortHandler = () => {
    try {
      ffmpeg?.terminate();
    } catch {
      // Ignore terminate errors on abort
    }
  };
  signal.addEventListener('abort', abortHandler, { once: true });

  try {
    ffmpeg = await createLoadedFfmpeg(
      signal,
      (ratio) => {
        const pct = 10 + Math.round(ratio * 28);
        onProgress(pct, `Software decoding frames (${Math.round(ratio * 100)}%)...`);
      },
      onLog
    );

    if (signal.aborted) {
      throw new DOMException('Export canceled by user.', 'AbortError');
    }

    onProgress(9, 'Buffering source clip into WASM memory...');
    const fileBytes = await fetchFile(file);
    await ffmpeg.writeFile(inputName, fileBytes);

    const exitCode = await ffmpeg.exec(
      [
        '-i',
        inputName,
        '-an',
        '-sn',
        '-dn',
        '-vf',
        `fps=${fps},scale=${cols}:${rows}:flags=bilinear`,
        '-pix_fmt',
        'rgba',
        '-f',
        'rawvideo',
        outputName,
      ],
      -1,
      { signal }
    );

    if (signal.aborted) {
      throw new DOMException('Export canceled by user.', 'AbortError');
    }

    if (exitCode !== 0) {
      throw new Error(`Software WASM decoder exited with status code ${exitCode}.`);
    }

    const rawData = await ffmpeg.readFile(outputName);
    if (!(rawData instanceof Uint8Array) || rawData.byteLength === 0) {
      throw new Error('Software WASM decoder produced zero video frames.');
    }

    const frameByteLength = cols * rows * 4;
    const frameCount = Math.floor(rawData.byteLength / frameByteLength);
    if (frameCount <= 0) {
      throw new Error('Software WASM output buffer is smaller than a single frame.');
    }

    const step = 1 / fps;
    const effectiveDuration =
      durationSeconds > 0 ? durationSeconds : frameCount * step;
    const frames: AsciiFrame[] = [];
    let prevLuminance: Uint8Array | undefined;

    for (let i = 0; i < frameCount; i++) {
      if (signal.aborted) {
        throw new DOMException('Export canceled by user.', 'AbortError');
      }

      const start = i * frameByteLength;
      const rgbaSlice = new Uint8ClampedArray(
        rawData.buffer,
        rawData.byteOffset + start,
        frameByteLength
      );

      const ts = Math.min(Math.max(0, effectiveDuration - 0.001), i * step);
      const frameDur =
        i === frameCount - 1 ? Math.max(0.033, effectiveDuration - ts) : step;

      const asciiFrame = convertRgbaToAsciiFrame(
        rgbaSlice,
        cols,
        rows,
        conversionSettings,
        {
          index: i,
          timestamp: ts,
          duration: frameDur,
          previousLuminance: prevLuminance,
        }
      );
      prevLuminance = asciiFrame.luminanceBuffer;
      frames.push(asciiFrame);

      if (i % 15 === 0 || i === frameCount - 1) {
        const pct = 38 + Math.round(((i + 1) / frameCount) * 7);
        onProgress(pct, `Converting WASM frame ${i + 1} of ${frameCount} to ASCII...`);
      }
    }

    onLog?.(
      createDiagnosticEntry(
        'info',
        'frame-sampling',
        `Software WASM decoder extracted ${frames.length} ASCII frames (${cols}x${rows} @ ${fps} cues/sec).`
      )
    );

    return frames;
  } finally {
    signal.removeEventListener('abort', abortHandler);
    try {
      await ffmpeg?.deleteFile(inputName).catch(() => {});
      await ffmpeg?.deleteFile(outputName).catch(() => {});
    } catch {
      // Ignore cleanup errors
    }
    try {
      ffmpeg?.terminate();
    } catch {
      // Ignore terminate errors
    }
  }
}

export async function transcodePreviewProxyViaFfmpegWasm(params: {
  file: File;
  signal: AbortSignal;
  onProgress: (percent: number, message: string) => void;
  onLog?: LogCallback;
}): Promise<Blob> {
  const { file, signal, onProgress, onLog } = params;
  const extMatch = /\.([a-zA-Z0-9]+)$/.exec(file.name);
  const inputName = `preview-in.${(extMatch?.[1] || 'mp4').toLowerCase()}`;
  const outputName = 'preview-proxy.mp4';

  onProgress(5, 'Loading software WASM decoder...');
  let ffmpeg: FFmpeg | null = null;
  const abortHandler = () => {
    try {
      ffmpeg?.terminate();
    } catch {
      // Ignore
    }
  };
  signal.addEventListener('abort', abortHandler, { once: true });

  try {
    ffmpeg = await createLoadedFfmpeg(
      signal,
      (ratio) => {
        onProgress(10 + Math.round(ratio * 85), `Transcoding H.264 preview proxy (${Math.round(ratio * 100)}%)...`);
      },
      onLog
    );

    await ffmpeg.writeFile(inputName, await fetchFile(file));

    // Scale down to compact 320px width @ 15fps, ultrafast baseline H.264 for fast universal browser preview
    const exitCode = await ffmpeg.exec(
      [
        '-i',
        inputName,
        '-an',
        '-sn',
        '-dn',
        '-vf',
        'fps=15,scale=320:-2:flags=bilinear',
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-tune',
        'zerolatency',
        '-crf',
        '30',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        outputName,
      ],
      -1,
      { signal }
    );

    if (exitCode !== 0) {
      throw new Error(`Software preview transcoder exited with status code ${exitCode}.`);
    }

    const outBytes = await ffmpeg.readFile(outputName);
    if (!(outBytes instanceof Uint8Array) || outBytes.byteLength === 0) {
      throw new Error('Software preview transcoder returned an empty MP4 buffer.');
    }

    const copy = new Uint8Array(outBytes.byteLength);
    copy.set(outBytes);
    const blob = new Blob([copy.buffer], { type: 'video/mp4' });

    onLog?.(
      createDiagnosticEntry(
        'info',
        'preview',
        `Generated compact H.264 preview proxy (${(blob.size / (1024 * 1024)).toFixed(2)} MB) via software WASM decoder.`
      )
    );
    return blob;
  } finally {
    signal.removeEventListener('abort', abortHandler);
    try {
      await ffmpeg?.deleteFile(inputName).catch(() => {});
      await ffmpeg?.deleteFile(outputName).catch(() => {});
    } catch {
      // Ignore cleanup
    }
    try {
      ffmpeg?.terminate();
    } catch {
      // Ignore terminate
    }
  }
}
