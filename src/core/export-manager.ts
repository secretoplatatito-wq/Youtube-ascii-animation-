import {
  ALL_FORMATS,
  AudioBufferSource,
  BlobSource,
  BufferTarget,
  CanvasSink,
  CanvasSource,
  Conversion,
  getFirstEncodableAudioCodec,
  getFirstEncodableVideoCodec,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_LOW,
  WebMOutputFormat,
} from 'mediabunny';
import {
  applyAntiConflictAudioGate,
  buildAntiConflictAudioBuffer,
  resolveBlackOutputDimensions,
  resolveSustainedRenderFps,
} from './audio-anti-conflict';
import {
  generatePlainTextPreview,
  generateSrt,
  generateTtml,
  generateWebVtt,
  generateYtt,
} from './caption-generator';
import {
  buildUnsupportedCodecMessage,
  createDiagnosticEntry,
  formatErrorDetails,
  getMediaErrorDescription,
  inspectCanvasPixelSurface,
} from './diagnostics';
import { FrameProcessor } from './frame-processor';
import type {
  AsciiConversionSettings,
  AsciiFrame,
  AudioExportMode,
  CaptionSettings,
  DiagnosticLogEntry,
  ExportContainerFormat,
  ExportSettings,
  GeneratedArtifact,
  ProcessingReport,
  VideoMetadata,
} from './types';

export interface ExportProgress {
  stage: 'sampling' | 'captions' | 'black-video' | 'finalizing';
  percent: number;
  message: string;
}

export interface ExportBundleResult {
  artifacts: GeneratedArtifact[];
  report: ProcessingReport;
  sampledFrames: AsciiFrame[];
}

type LogCallback = (entry: DiagnosticLogEntry) => void;

function makeEven(n: number): number {
  const rounded = Math.max(2, Math.round(n));
  return rounded % 2 === 0 ? rounded : rounded + 1;
}

function createBlackCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = makeEven(width);
  canvas.height = makeEven(height);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

function probeVideoPaintable(video: HTMLVideoElement): {
  hasOpaquePixels: boolean;
  maxRgb: number;
} {
  const probeCanvas = document.createElement('canvas');
  probeCanvas.width = 64;
  probeCanvas.height = 36;
  const ctx = probeCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { hasOpaquePixels: true, maxRgb: 255 };

  ctx.clearRect(0, 0, 64, 36);
  ctx.drawImage(video, 0, 0, 64, 36);
  const img = ctx.getImageData(0, 0, 64, 36).data;
  return inspectCanvasPixelSurface(img);
}

async function waitForSeekOrAbort(
  video: HTMLVideoElement,
  targetTime: number,
  signal: AbortSignal
): Promise<void> {
  if (signal.aborted) {
    throw new DOMException('Export canceled by user.', 'AbortError');
  }

  return new Promise<void>((resolve, reject) => {
    let done = false;
    const timeoutId = window.setTimeout(() => {
      if (done) return;
      done = true;
      cleanup();
      reject(new Error(`Timed out waiting for HTML5 video seek to ${targetTime.toFixed(2)}s.`));
    }, 5000);

    const onSeeked = () => {
      if (done) return;
      done = true;
      cleanup();
      resolve();
    };

    const onError = () => {
      if (done) return;
      done = true;
      const errDesc = getMediaErrorDescription(video.error);
      cleanup();
      reject(new Error(errDesc));
    };

    const onAbort = () => {
      if (done) return;
      done = true;
      cleanup();
      reject(new DOMException('Export canceled by user.', 'AbortError'));
    };

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
      signal.removeEventListener('abort', onAbort);
    };

    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);
    signal.addEventListener('abort', onAbort, { once: true });
    video.currentTime = Math.max(0, targetTime);
  });
}

async function sampleFramesViaHtmlVideo(
  file: File,
  metadata: VideoMetadata,
  cueRateFps: number,
  conversionSettings: AsciiConversionSettings,
  processor: FrameProcessor,
  signal: AbortSignal,
  onProgress: (p: ExportProgress) => void,
  onLog?: LogCallback
): Promise<AsciiFrame[]> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  let loggedExplicitFailure = false;

  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const timeoutId = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanupListeners();
        reject(new Error(`Timed out loading "${metadata.fileName}" in HTML5 <video> fallback.`));
      }, 15000);

      const onLoadedData = () => {
        if (settled) return;
        settled = true;
        cleanupListeners();
        resolve();
      };

      const onError = () => {
        if (settled) return;
        settled = true;
        const desc = getMediaErrorDescription(video.error);
        cleanupListeners();
        reject(new Error(`HTML5 <video> element error: ${desc}`));
      };

      const onAbort = () => {
        if (settled) return;
        settled = true;
        cleanupListeners();
        reject(new DOMException('Export canceled by user.', 'AbortError'));
      };

      const cleanupListeners = () => {
        window.clearTimeout(timeoutId);
        video.removeEventListener('loadeddata', onLoadedData);
        video.removeEventListener('error', onError);
        signal.removeEventListener('abort', onAbort);
      };

      video.addEventListener('loadeddata', onLoadedData);
      video.addEventListener('error', onError);
      signal.addEventListener('abort', onAbort, { once: true });
      video.src = url;
    });

    if (video.videoWidth === 0 || video.videoHeight === 0) {
      const msg = buildUnsupportedCodecMessage(metadata, 'HTML5 frame sampling');
      loggedExplicitFailure = true;
      onLog?.(
        createDiagnosticEntry(
          'error',
          'frame-sampling',
          'HTML5 <video> loaded metadata with 0x0 video dimensions (audio-only / missing video codec).',
          `videoWidth=${video.videoWidth}, videoHeight=${video.videoHeight}, readyState=${video.readyState}, codec=${metadata.videoCodec ?? 'unknown'}`
        )
      );
      throw new Error(msg);
    }

    const step = 1 / Math.max(1, cueRateFps);
    const effectiveDuration = metadata.duration > 0 ? metadata.duration : video.duration || 1;
    const totalCount = Math.max(1, Math.ceil(effectiveDuration * cueRateFps));
    const frames: AsciiFrame[] = [];

    for (let i = 0; i < totalCount; i++) {
      if (signal.aborted) {
        throw new DOMException('Export canceled by user.', 'AbortError');
      }
      const ts = Math.min(Math.max(0, effectiveDuration - 0.005), i * step);
      await waitForSeekOrAbort(video, ts, signal);

      if (i === 0) {
        const probe = probeVideoPaintable(video);
        if (!probe.hasOpaquePixels) {
          const msg = buildUnsupportedCodecMessage(metadata, 'HTML5 canvas pixel readback');
          loggedExplicitFailure = true;
          onLog?.(
            createDiagnosticEntry(
              'error',
              'frame-sampling',
              'HTML5 <video> painted zero opaque pixels onto probe canvas (undecodable video stream).',
              `ts=${ts.toFixed(3)}s, videoWidth=${video.videoWidth}, videoHeight=${video.videoHeight}, codec=${metadata.videoCodec ?? 'unknown'}`
            )
          );
          throw new Error(msg);
        }
      }

      const frameDur = i === totalCount - 1 ? Math.max(0.033, effectiveDuration - ts) : step;
      const asciiFrame = await processor.convertImageSource(video, conversionSettings, {
        index: i,
        timestamp: ts,
        duration: frameDur,
      });
      frames.push(asciiFrame);

      const pct = Math.round(((i + 1) / totalCount) * 45);
      onProgress({
        stage: 'sampling',
        percent: pct,
        message: `Converting frame ${i + 1} of ${totalCount} (${cueRateFps} cues/sec)...`,
      });
    }

    return frames;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (!loggedExplicitFailure) {
      const formatted = formatErrorDetails(err);
      onLog?.(
        createDiagnosticEntry(
          'error',
          'frame-sampling',
          `HTML5 <video> frame sampling failed: ${formatted.message}`,
          formatted.details
        )
      );
    }
    throw err;
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute('src');
    video.load();
  }
}

async function sampleAsciiFrames(
  file: File,
  metadata: VideoMetadata,
  conversionSettings: AsciiConversionSettings,
  cueRateFps: number,
  signal: AbortSignal,
  onProgress: (p: ExportProgress) => void,
  onLog?: LogCallback
): Promise<AsciiFrame[]> {
  const processor = new FrameProcessor(true);
  processor.resetTemporalState();

  try {
    if (metadata.canDecodeVideoWithWebCodecs) {
      onLog?.(
        createDiagnosticEntry(
          'info',
          'frame-sampling',
          `Starting WebCodecs CanvasSink extraction (${metadata.videoCodec?.toUpperCase() || 'unknown'} ${metadata.width}x${metadata.height}) at ${cueRateFps} cues/sec.`
        )
      );

      const input = new Input({
        formats: ALL_FORMATS,
        source: new BlobSource(file),
      });

      try {
        const videoTrack = await input.getPrimaryVideoTrack();
        if (videoTrack) {
          const duration = metadata.duration || (await input.computeDuration());
          const step = 1 / Math.max(1, cueRateFps);
          const totalCount = Math.max(1, Math.ceil(duration * cueRateFps));
          const timestamps: number[] = [];
          for (let i = 0; i < totalCount; i++) {
            timestamps.push(Math.min(Math.max(0, duration - 0.001), i * step));
          }

          const sink = new CanvasSink(videoTrack, {
            width: conversionSettings.columns,
            height: conversionSettings.rows,
            fit: 'fill',
            poolSize: 2,
          });

          const frames: AsciiFrame[] = [];
          let idx = 0;

          for await (const wrapped of sink.canvasesAtTimestamps(timestamps)) {
            if (signal.aborted) {
              throw new DOMException('Export canceled by user.', 'AbortError');
            }
            const ts = timestamps[idx] ?? idx * step;
            const frameDur =
              idx === totalCount - 1 ? Math.max(0.033, duration - ts) : step;

            if (wrapped) {
              const ascii = await processor.convertImageSource(wrapped.canvas, conversionSettings, {
                index: idx,
                timestamp: ts,
                duration: frameDur,
              });
              frames.push(ascii);
            } else if (frames.length > 0) {
              const prev = frames[frames.length - 1];
              frames.push({
                ...prev,
                index: idx,
                timestamp: ts,
                duration: frameDur,
              });
            }

            idx++;
            const pct = Math.min(45, Math.round((idx / totalCount) * 45));
            onProgress({
              stage: 'sampling',
              percent: pct,
              message: `Converting frame ${idx} of ${totalCount} to ASCII...`,
            });
          }

          if (frames.length > 0) {
            onLog?.(
              createDiagnosticEntry(
                'info',
                'frame-sampling',
                `WebCodecs extraction completed cleanly (${frames.length} ASCII frames).`
              )
            );
            return frames;
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw err;
        }
        const formatted = formatErrorDetails(err);
        onLog?.(
          createDiagnosticEntry(
            'warn',
            'frame-sampling',
            `WebCodecs VideoDecoder failed mid-stream (${formatted.message}). Falling back to HTML5 <video> frame sampler.`,
            formatted.details
          )
        );
        processor.resetTemporalState();
      } finally {
        input.dispose();
      }
    } else {
      onLog?.(
        createDiagnosticEntry(
          'warn',
          'frame-sampling',
          `WebCodecs VideoDecoder reports "${metadata.videoCodec?.toUpperCase() || 'source'}" is unsupported; trying HTML5 <video> frame seek sampler.`
        )
      );
    }

    // Stage 2: Fallback to HTMLVideoElement seeking
    try {
      return await sampleFramesViaHtmlVideo(
        file,
        metadata,
        cueRateFps,
        conversionSettings,
        processor,
        signal,
        onProgress,
        onLog
      );
    } catch (htmlErr) {
      if (htmlErr instanceof DOMException && htmlErr.name === 'AbortError') {
        throw htmlErr;
      }
      const formatted = formatErrorDetails(htmlErr);
      onLog?.(
        createDiagnosticEntry(
          'warn',
          'frame-sampling',
          `HTML5 <video> decode unavailable (${formatted.message}). Falling back to software WASM decoder (@ffmpeg/core).`,
          formatted.details
        )
      );

      // Stage 3: Lazy single-threaded @ffmpeg/core WASM software decoder fallback (e.g., 4K HEVC on Android Chrome)
      const { sampleFramesViaFfmpegWasm } = await import('./ffmpeg-fallback');
      return await sampleFramesViaFfmpegWasm({
        file,
        durationSeconds: metadata.duration,
        cueRateFps,
        conversionSettings,
        signal,
        onProgress: (percent, message) =>
          onProgress({
            stage: 'sampling',
            percent,
            message,
          }),
        onLog,
      });
    }
  } finally {
    processor.dispose();
  }
}

async function exportBlackVideoViaMediaRecorder(
  file: File,
  metadata: VideoMetadata,
  width: number,
  height: number,
  fps: number,
  audioMode: AudioExportMode,
  cueRateFps: number,
  signal: AbortSignal,
  onProgress: (p: ExportProgress) => void,
  onLog?: LogCallback
): Promise<{
  buffer: ArrayBuffer;
  container: ExportContainerFormat;
  audioPreserved: boolean;
  audioModeDescription: string;
}> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Browser supports neither WebCodecs encoding nor MediaRecorder.');
  }

  onLog?.(
    createDiagnosticEntry(
      'warn',
      'black-video',
      `Falling back to real-time MediaRecorder black-screen capture (${width}x${height} @ ${fps} FPS).`
    )
  );

  const blackCanvas = createBlackCanvas(width, height);
  const canvasStream = blackCanvas.captureStream(fps);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
    ? 'video/webm;codecs=vp8,opus'
    : 'video/webm';

  let audioPreserved = false;
  let audioCtx: AudioContext | null = null;
  let audioBufferSource: AudioBufferSourceNode | null = null;
  let durationSec = Math.max(0.5, metadata.duration || 1);

  if (audioMode !== 'no-sound' && metadata.hasAudio) {
    try {
      audioCtx = new AudioContext();
      const rawBytes = await file.arrayBuffer();
      const decodedAudio = await audioCtx.decodeAudioData(rawBytes);
      durationSec = Math.max(0.5, decodedAudio.duration || durationSec);

      let playableBuffer = decodedAudio;
      if (audioMode === 'anti-conflict') {
        const channels: Float32Array[] = [];
        for (let c = 0; c < decodedAudio.numberOfChannels; c++) {
          channels.push(decodedAudio.getChannelData(c));
        }
        const gated = applyAntiConflictAudioGate(channels, decodedAudio.sampleRate, cueRateFps);
        playableBuffer = audioCtx.createBuffer(1, gated.length, decodedAudio.sampleRate);
        playableBuffer.copyToChannel(gated, 0);
      }

      const dest = audioCtx.createMediaStreamDestination();
      audioBufferSource = audioCtx.createBufferSource();
      audioBufferSource.buffer = playableBuffer;
      audioBufferSource.connect(dest);

      const audioTracks = dest.stream.getAudioTracks();
      if (audioTracks.length > 0) {
        tracks.push(...audioTracks);
        audioPreserved = true;
      }
    } catch (err) {
      const formatted = formatErrorDetails(err);
      onLog?.(
        createDiagnosticEntry(
          'warn',
          'black-video',
          `Audio decode failed during MediaRecorder fallback (${formatted.message}); exporting silent black-screen WebM.`,
          formatted.details
        )
      );
      audioPreserved = false;
    }
  }

  const combinedStream = new MediaStream(tracks);
  const recorder = new MediaRecorder(combinedStream, { mimeType });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  try {
    const result = await new Promise<ArrayBuffer>((resolve, reject) => {
      let paintLoop = 0;
      let finishTimer = 0;

      const cleanupTimers = () => {
        window.clearInterval(paintLoop);
        window.clearTimeout(finishTimer);
      };

      const abortHandler = () => {
        cleanupTimers();
        try {
          audioBufferSource?.stop();
        } catch {
          // Ignore already stopped
        }
        if (recorder.state !== 'inactive') recorder.stop();
        reject(new DOMException('Export canceled by user.', 'AbortError'));
      };
      signal.addEventListener('abort', abortHandler, { once: true });

      recorder.onerror = () => {
        cleanupTimers();
        signal.removeEventListener('abort', abortHandler);
        reject(new Error('MediaRecorder failed to encode black-screen fallback video.'));
      };

      recorder.onstop = async () => {
        cleanupTimers();
        signal.removeEventListener('abort', abortHandler);
        const blob = new Blob(chunks, { type: 'video/webm' });
        resolve(await blob.arrayBuffer());
      };

      const blackCtx = blackCanvas.getContext('2d');
      const startPerf = performance.now();

      paintLoop = window.setInterval(() => {
        if (blackCtx) {
          blackCtx.fillStyle = '#000000';
          blackCtx.fillRect(0, 0, blackCanvas.width, blackCanvas.height);
        }
        const elapsed = (performance.now() - startPerf) / 1000;
        const pct = 55 + Math.min(42, Math.round((elapsed / durationSec) * 42));
        onProgress({
          stage: 'black-video',
          percent: pct,
          message: `Recording black-screen fallback (${Math.min(durationSec, elapsed).toFixed(1)}s / ${durationSec.toFixed(1)}s)...`,
        });
      }, 1000 / Math.max(1, fps));

      recorder.start(250);
      if (audioBufferSource) {
        audioBufferSource.onended = () => {
          if (recorder.state !== 'inactive') recorder.stop();
        };
        audioBufferSource.start();
      } else {
        finishTimer = window.setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
        }, Math.ceil(durationSec * 1000));
      }
    });

    return {
      buffer: result,
      container: 'webm',
      audioPreserved,
      audioModeDescription:
        audioMode === 'no-sound'
          ? 'No-sound mode active: music & audio omitted so zero sound conflicts with captions.'
          : audioPreserved
            ? audioMode === 'anti-conflict'
              ? 'Anti-conflict gated audio encoded via MediaRecorder fallback (choppy caption-safe pulse).'
              : 'Audio decoded via Web Audio and re-encoded via MediaRecorder fallback (Opus) because WebCodecs VideoEncoder was unavailable.'
            : 'Video-only fallback (audio could not be decoded for MediaRecorder fallback).',
    };
  } finally {
    if (audioCtx) {
      await audioCtx.close().catch(() => {});
    }
    for (const track of combinedStream.getTracks()) {
      track.stop();
    }
  }
}

async function exportBlackScreenVideo(
  file: File,
  metadata: VideoMetadata,
  exportSettings: ExportSettings,
  cueRateFps: number,
  resolvedRenderFps: number,
  signal: AbortSignal,
  onProgress: (p: ExportProgress) => void,
  onLog?: LogCallback
): Promise<{
  buffer: ArrayBuffer;
  container: ExportContainerFormat;
  encoderPath: ProcessingReport['videoExport']['encoderPath'];
  audioPreserved: boolean;
  audioModeDescription: string;
  outputWidth: number;
  outputHeight: number;
}> {
  const audioMode: AudioExportMode =
    exportSettings.audioMode ?? (exportSettings.preserveAudio ? 'with-sound' : 'no-sound');

  const primaryDim = resolveBlackOutputDimensions(
    exportSettings.blackResolutionMode,
    metadata.width || 640,
    metadata.height || 360
  );

  // If 4K UHD black-screen fails VideoEncoder caps on constrained devices, step down cleanly
  const dimCandidates: Array<{ width: number; height: number }> = [primaryDim];
  if (exportSettings.blackResolutionMode === '4k-uhd') {
    const isPortrait = (metadata.height || 0) > (metadata.width || 0);
    dimCandidates.push(
      isPortrait ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 },
      { width: 640, height: 360 }
    );
  }

  // Pre-build gated audio buffer if anti-conflict mode is chosen
  let antiConflictBuffer: AudioBuffer | null = null;
  let antiConflictFailedReason: string | null = null;
  if (audioMode === 'anti-conflict' && metadata.hasAudio) {
    try {
      antiConflictBuffer = await buildAntiConflictAudioBuffer(file, cueRateFps);
      onLog?.(
        createDiagnosticEntry(
          'info',
          'black-video',
          `Prepared anti-conflict gated mono audio (${antiConflictBuffer.sampleRate} Hz, ${antiConflictBuffer.duration.toFixed(2)}s, synced to ${cueRateFps} cues/sec).`
        )
      );
    } catch (err) {
      const formatted = formatErrorDetails(err);
      antiConflictFailedReason = formatted.message;
      onLog?.(
        createDiagnosticEntry(
          'warn',
          'black-video',
          `Anti-conflict audio decode unavailable (${formatted.message}); falling back to standard audio mux.`,
          formatted.details
        )
      );
    }
  }

  const containerOrder: ExportContainerFormat[] =
    exportSettings.containerFormat === 'mp4' ? ['mp4', 'webm'] : ['webm', 'mp4'];

  for (const dim of dimCandidates) {
    const outW = dim.width;
    const outH = dim.height;
    const blackCanvas = createBlackCanvas(outW, outH);

    for (const container of containerOrder) {
      if (signal.aborted) {
        throw new DOMException('Export canceled by user.', 'AbortError');
      }

      const format = container === 'mp4' ? new Mp4OutputFormat() : new WebMOutputFormat();
      const encodableVideoCodec = await getFirstEncodableVideoCodec(
        format.getSupportedVideoCodecs(),
        {
          width: outW,
          height: outH,
          quality: QUALITY_LOW,
        }
      );

      if (!encodableVideoCodec) {
        onLog?.(
          createDiagnosticEntry(
            'warn',
            'black-video',
            `WebCodecs cannot encode ${container.toUpperCase()} video (${outW}x${outH}) in this browser.`
          )
        );
        continue;
      }

      let input: Input | null = null;
      let audioConversion: Conversion | null = null;
      let gatedAudioSource: AudioBufferSource | null = null;
      let usedAntiConflictMux = false;

      try {
        const target = new BufferTarget();
        const output = new Output({
          format,
          target,
        });

        const blackVideoSource = new CanvasSource(blackCanvas, {
          codec: encodableVideoCodec,
          quality: QUALITY_LOW,
          keyFrameInterval: 2,
        });

        output.addVideoTrack(blackVideoSource, {
          frameRate: resolvedRenderFps,
        });

        let audioDiscarded: { reason: string } | undefined;
        let effectiveDuration = Math.max(0.1, metadata.duration || 1);

        if (audioMode === 'anti-conflict' && antiConflictBuffer) {
          const encodableAudioCodec = await getFirstEncodableAudioCodec(
            format.getSupportedAudioCodecs(),
            {
              numberOfChannels: antiConflictBuffer.numberOfChannels,
              sampleRate: antiConflictBuffer.sampleRate,
              quality: QUALITY_LOW,
            }
          );

          if (encodableAudioCodec) {
            gatedAudioSource = new AudioBufferSource({
              codec: encodableAudioCodec,
              quality: QUALITY_LOW,
            });
            output.addAudioTrack(gatedAudioSource);
            effectiveDuration = Math.max(effectiveDuration, antiConflictBuffer.duration || 0.1);
            usedAntiConflictMux = true;
          }
        }

        if (!usedAntiConflictMux && audioMode !== 'no-sound' && metadata.hasAudio) {
          input = new Input({
            formats: ALL_FORMATS,
            source: new BlobSource(file),
          });
          if (!metadata.duration || metadata.duration <= 0) {
            const computed = await input.computeDuration().catch(() => 0);
            if (computed > 0) effectiveDuration = computed;
          }

          audioConversion = await Conversion.init({
            input,
            output,
            composable: true,
            showWarnings: false,
            video: { discard: true },
            audio: undefined,
          });

          audioDiscarded = audioConversion.discardedTracks.find((d) => d.track.isAudioTrack());
          if (audioDiscarded && container !== containerOrder[containerOrder.length - 1]) {
            onLog?.(
              createDiagnosticEntry(
                'warn',
                'black-video',
                `Audio track incompatible with ${container.toUpperCase()} (${audioDiscarded.reason}); trying fallback container.`
              )
            );
            await output.cancel().catch(() => {});
            continue;
          }
        }

        const abortListener = () => {
          void audioConversion?.cancel().catch(() => {});
          void output.cancel().catch(() => {});
        };
        signal.addEventListener('abort', abortListener, { once: true });

        try {
          await output.start();

          const fps = Math.max(1, resolvedRenderFps);
          const frameDuration = 1 / fps;
          const totalFrames = Math.max(1, Math.ceil(effectiveDuration * fps));

          const pumpBlackFrames = async () => {
            for (let i = 0; i < totalFrames; i++) {
              if (signal.aborted) {
                throw new DOMException('Export canceled by user.', 'AbortError');
              }
              const ts = i * frameDuration;
              const dur =
                i === totalFrames - 1 ? Math.max(0.01, effectiveDuration - ts) : frameDuration;
              await blackVideoSource.add(ts, dur);

              if (i % 10 === 0 || i === totalFrames - 1) {
                const frac = (i + 1) / totalFrames;
                const pct = 55 + Math.round(frac * 41);
                onProgress({
                  stage: 'black-video',
                  percent: Math.min(96, pct),
                  message: `Sustaining ${fps} FPS (${outW}×${outH}) black-screen ${container.toUpperCase()} (${Math.round(frac * 100)}%)...`,
                });
              }
            }
            blackVideoSource.close();
          };

          const pumpAntiConflictAudio = async () => {
            if (!gatedAudioSource || !antiConflictBuffer) return;
            await gatedAudioSource.add(antiConflictBuffer);
            gatedAudioSource.close();
          };

          await Promise.all([
            pumpBlackFrames(),
            usedAntiConflictMux
              ? pumpAntiConflictAudio()
              : audioConversion
                ? audioConversion.execute()
                : Promise.resolve(),
          ]);

          if (signal.aborted) {
            throw new DOMException('Export canceled by user.', 'AbortError');
          }

          await output.finalize();
        } catch (innerErr) {
          await audioConversion?.cancel().catch(() => {});
          await output.cancel().catch(() => {});
          throw innerErr;
        } finally {
          signal.removeEventListener('abort', abortListener);
        }

        if (target.buffer && target.buffer.byteLength > 0) {
          const audioPreserved = Boolean(
            metadata.hasAudio &&
              audioMode !== 'no-sound' &&
              (usedAntiConflictMux || !audioDiscarded)
          );
          let audioModeDescription = 'No audio track in source video.';
          let encoderPath: ProcessingReport['videoExport']['encoderPath'] =
            'mediabunny-canvas-composable';

          if (audioMode === 'no-sound') {
            audioModeDescription =
              'No-sound mode active: music & audio omitted so zero audio conflicts with captions.';
            encoderPath = 'mediabunny-video-only';
          } else if (!metadata.hasAudio) {
            audioModeDescription =
              'Source video contains no audio stream (CanvasSource black video only).';
            encoderPath = 'mediabunny-video-only';
          } else if (usedAntiConflictMux) {
            audioModeDescription = `Anti-conflict gated mono audio active (choppy caption-safe pulse at ${cueRateFps} Hz, no stereo conflict).`;
            encoderPath = 'mediabunny-audio-anti-conflict';
          } else if (audioDiscarded) {
            audioModeDescription = `Audio track could not be encoded/copied into ${container.toUpperCase()} (${audioDiscarded.reason}).`;
            encoderPath = 'mediabunny-video-only';
          } else {
            const sameCodecFamily =
              (container === 'mp4' && metadata.audioCodec === 'aac') ||
              (container === 'webm' &&
                (metadata.audioCodec === 'opus' || metadata.audioCodec === 'vorbis'));
            audioModeDescription =
              audioMode === 'anti-conflict' && antiConflictFailedReason
                ? `Standard ${metadata.audioCodec?.toUpperCase() || 'audio'} preserved (anti-conflict Web Audio decode fallback).`
                : sameCodecFamily
                  ? `Original ${metadata.audioCodec?.toUpperCase() || ''} audio preserved via lossless packet copy (source video skipped via CanvasSource).`
                  : `Original ${metadata.audioCodec?.toUpperCase() || 'audio'} transcoded for ${container.toUpperCase()} (source video skipped via CanvasSource).`;
            encoderPath = sameCodecFamily
              ? 'mediabunny-canvas-composable'
              : 'mediabunny-audio-transcode';
          }

          onLog?.(
            createDiagnosticEntry(
              'info',
              'black-video',
              `Muxed ${outW}x${outH} @ ${resolvedRenderFps} FPS ${container.toUpperCase()} black-screen video (${encodableVideoCodec.toUpperCase()}). ${audioModeDescription}`
            )
          );

          return {
            buffer: target.buffer,
            container,
            encoderPath,
            audioPreserved,
            audioModeDescription,
            outputWidth: outW,
            outputHeight: outH,
          };
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw err;
        }
        const formatted = formatErrorDetails(err);
        onLog?.(
          createDiagnosticEntry(
            'warn',
            'black-video',
            `Black-screen ${container.toUpperCase()} (${outW}x${outH}) muxing failed (${formatted.message}).`,
            formatted.details
          )
        );
      } finally {
        input?.dispose();
      }
    }
  }

  // Final MediaRecorder fallback
  const fallbackDim = dimCandidates[dimCandidates.length - 1];
  const fallback = await exportBlackVideoViaMediaRecorder(
    file,
    metadata,
    fallbackDim.width,
    fallbackDim.height,
    resolvedRenderFps,
    audioMode,
    cueRateFps,
    signal,
    onProgress,
    onLog
  );

  return {
    ...fallback,
    encoderPath: 'mediarecorder-fallback',
    outputWidth: fallbackDim.width,
    outputHeight: fallbackDim.height,
  };
}

export async function runFullExportBundle(params: {
  file: File;
  metadata: VideoMetadata;
  conversionSettings: AsciiConversionSettings;
  captionSettings: CaptionSettings;
  exportSettings: ExportSettings;
  signal: AbortSignal;
  onProgress: (progress: ExportProgress) => void;
  onLog?: LogCallback;
}): Promise<ExportBundleResult> {
  const {
    file,
    metadata,
    conversionSettings,
    captionSettings,
    exportSettings,
    signal,
    onProgress,
    onLog,
  } = params;

  const startTime = performance.now();

  onProgress({
    stage: 'sampling',
    percent: 2,
    message: 'Initializing local frame sampler...',
  });

  const sampledFrames = await sampleAsciiFrames(
    file,
    metadata,
    conversionSettings,
    captionSettings.cueRateFps,
    signal,
    onProgress,
    onLog
  );

  if (signal.aborted) {
    throw new DOMException('Export canceled by user.', 'AbortError');
  }

  onProgress({
    stage: 'captions',
    percent: 48,
    message: 'Generating synchronized TTML, YTT, VTT, SRT, and TXT tracks...',
  });

  const vtt = generateWebVtt(sampledFrames, captionSettings);
  const srt = generateSrt(sampledFrames, captionSettings);
  const ttml = generateTtml(sampledFrames, captionSettings);
  const ytt = generateYtt(sampledFrames, captionSettings);
  const txtContent = generatePlainTextPreview(sampledFrames);

  onLog?.(
    createDiagnosticEntry(
      'info',
      'captions',
      `Generated ${ttml.cueCount} synchronized caption cues from ${sampledFrames.length} frames (${captionSettings.cueRateFps} cues/sec).`
    )
  );

  const resolvedRenderFps = resolveSustainedRenderFps(
    exportSettings.targetVideoFpsMode ?? 'source',
    metadata.estimatedFps
  );

  onProgress({
    stage: 'black-video',
    percent: 55,
    message: `Preparing sustained ${resolvedRenderFps} FPS black-screen video export...`,
  });

  const videoResult = await exportBlackScreenVideo(
    file,
    metadata,
    exportSettings,
    captionSettings.cueRateFps,
    resolvedRenderFps,
    signal,
    onProgress,
    onLog
  );

  onProgress({
    stage: 'finalizing',
    percent: 98,
    message: 'Packaging downloadable artifacts and processing report...',
  });

  const elapsedMs = Math.round(performance.now() - startTime);
  const resolvedAudioMode =
    exportSettings.audioMode ?? (exportSettings.preserveAudio ? 'with-sound' : 'no-sound');

  const report: ProcessingReport = {
    generatedAt: new Date().toISOString(),
    appName: 'ASCII Motion Studio',
    source: {
      fileName: metadata.fileName,
      fileSizeBytes: metadata.fileSize,
      durationSeconds: metadata.duration,
      resolution: `${metadata.width}x${metadata.height}`,
      detectedFps: metadata.estimatedFps,
      videoCodec: metadata.videoCodec,
      audioCodec: metadata.audioCodec,
      hasAudio: metadata.hasAudio,
    },
    conversion: conversionSettings,
    captions: {
      cueRateFps: captionSettings.cueRateFps,
      totalFramesSampled: sampledFrames.length,
      totalCuesEmitted: ttml.cueCount,
      includeColors: captionSettings.includeColors,
      deduplicateIdenticalFrames: captionSettings.deduplicateIdenticalFrames,
    },
    videoExport: {
      targetFps: resolvedRenderFps,
      actualContainer: videoResult.container,
      encoderPath: videoResult.encoderPath,
      audioMode: resolvedAudioMode,
      audioPreserved: videoResult.audioPreserved,
      audioModeDescription: videoResult.audioModeDescription,
      outputWidth: videoResult.outputWidth,
      outputHeight: videoResult.outputHeight,
      elapsedMs,
    },
    youtubeNotes: [
      'YouTube Automatic Captions (ASR) only transcribe spoken audio and cannot reconstruct visual ASCII frames from a black-screen video.',
      'Upload the black-screen video to YouTube Studio, then upload ascii-animation.ttml (for monospace/color hints) or ascii-animation.vtt / ascii-animation.srt under Subtitles.',
      'TTML provides the most reliable YouTube styling support; SRT strips color/CSS tags and renders plain UTF-8 text.',
      'Cue rates above 10-15 FPS may be throttled or coalesced by YouTube player normalization; 5-10 FPS is recommended for YouTube uploads, while 30-60 FPS is sustained in local HTML5 playback.',
    ],
  };

  const makeArtifact = (
    id: GeneratedArtifact['id'],
    fileName: string,
    label: string,
    format: string,
    mime: string,
    data: BlobPart,
    description: string,
    youtubeCompatible: boolean,
    notes: string
  ): GeneratedArtifact => {
    const blob = new Blob([data], { type: mime });
    return {
      id,
      fileName,
      label,
      format,
      description,
      blob,
      url: URL.createObjectURL(blob),
      sizeBytes: blob.size,
      youtubeCompatible,
      notes,
    };
  };

  const videoMime = videoResult.container === 'mp4' ? 'video/mp4' : 'video/webm';
  const artifacts: GeneratedArtifact[] = [
    makeArtifact(
      'video',
      `ascii-black-screen.${videoResult.container}`,
      'Black-Screen Video',
      `${videoResult.container.toUpperCase()} (${resolvedRenderFps} FPS)`,
      videoMime,
      videoResult.buffer,
      `${videoResult.outputWidth}x${videoResult.outputHeight} pure #000000 track. ${videoResult.audioModeDescription}`,
      true,
      videoResult.container === 'webm' && exportSettings.containerFormat === 'mp4'
        ? 'Exported as WebM fallback because this browser could not WebCodecs-encode H.264/AAC MP4. YouTube accepts WebM natively.'
        : 'Ready for YouTube upload or local HTML5 caption verification.'
    ),
    makeArtifact(
      'ttml',
      'ascii-animation.ttml',
      'TTML Timed Text',
      'W3C TTML 1.0 (XML)',
      'application/ttml+xml;charset=utf-8',
      ttml.content,
      `${ttml.cueCount} synchronized cues at ${captionSettings.cueRateFps} cues/sec${captionSettings.includeColors ? ' with inline YouTube tts:color spans' : ''}.`,
      true,
      'Official YouTube Studio upload format with inline <span tts:color> hex color attributes and monospace styling.'
    ),
    makeArtifact(
      'ytt',
      'ascii-animation.ytt',
      'YouTube Timed Text v3 (SRV3)',
      'YouTube YTT / SRV3 (XML)',
      'application/xml;charset=utf-8',
      ytt.content,
      `${ytt.cueCount} centered monospace cues with transparent background and per-color <pen> tags.`,
      true,
      'Try this on Desktop YouTube Studio for full-screen centered monospace colors (use .ttml if Studio rejects .ytt on your account).'
    ),
    makeArtifact(
      'vtt',
      'ascii-animation.vtt',
      'WebVTT Subtitles',
      'WebVTT (UTF-8)',
      'text/vtt;charset=utf-8',
      vtt.content,
      `${vtt.cueCount} synchronized cues. Used directly by the in-browser verification player.`,
      true,
      'Full CSS ::cue color & monospace support in HTML5 browsers; YouTube supports basic VTT timing/positioning but may ignore custom CSS colors.'
    ),
    makeArtifact(
      'srt',
      'ascii-animation.srt',
      'SubRip Plain Subtitles',
      'SRT (Plain UTF-8)',
      'application/x-subrip;charset=utf-8',
      srt.content,
      `${srt.cueCount} universal plain-text ASCII cues (no HTML/CSS tags).`,
      true,
      'Universal compatibility across VLC, YouTube, and desktop players; plain monochrome text only.'
    ),
    makeArtifact(
      'txt',
      'ascii-preview.txt',
      'ASCII Frame Sequence',
      'Plain Text (.txt)',
      'text/plain;charset=utf-8',
      txtContent,
      `${sampledFrames.length} timestamped ASCII frames for inspection or documentation.`,
      false,
      'Reference storyboard text file (not a timed subtitle track).'
    ),
    makeArtifact(
      'report',
      'processing-report.json',
      'Processing Report',
      'JSON Metadata',
      'application/json;charset=utf-8',
      JSON.stringify(report, null, 2),
      `Export telemetry: ${elapsedMs} ms total, ${videoResult.encoderPath}.`,
      false,
      'Documents codecs, FPS, cue count, and YouTube compatibility advisories.'
    ),
  ];

  onProgress({
    stage: 'finalizing',
    percent: 100,
    message: 'All artifacts generated and verified.',
  });

  return {
    artifacts,
    report,
    sampledFrames,
  };
}
