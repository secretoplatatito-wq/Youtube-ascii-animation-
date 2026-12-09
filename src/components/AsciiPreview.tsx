import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FrameProcessor } from '../core/frame-processor';
import {
  buildUnsupportedCodecMessage,
  createDiagnosticEntry,
  getMediaErrorDescription,
} from '../core/diagnostics';
import { PerformanceManager } from '../core/performance-manager';
import type {
  AsciiConversionSettings,
  AsciiFrame,
  AudioExportMode,
  DiagnosticLogEntry,
  GeneratedArtifact,
  PerformanceMetrics,
  VideoMetadata,
} from '../core/types';
import { formatTimecode } from '../utils/format';

interface AsciiPreviewProps {
  sourceFile: File | null;
  videoUrl: string | null;
  metadata: VideoMetadata | null;
  settings: AsciiConversionSettings;
  renderTargetFps: number;
  audioMode: AudioExportMode;
  exportedArtifacts: GeneratedArtifact[];
  onApplyAdaptiveGrid: (cols: number, rows: number) => void;
  onApplyPreviewProxy?: (proxyUrl: string) => void;
  onLog?: (entry: DiagnosticLogEntry) => void;
}

type PreviewViewMode = 'ascii' | 'split' | 'verify-export';

interface ParsedVttRun {
  text: string;
  color?: string;
}

function decodeVttEntities(text: string): string {
  return text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function parseVttCueToLines(raw: string): ParsedVttRun[][] {
  return raw.split('\n').map((line) => {
    const runs: ParsedVttRun[] = [];
    const tagRegex = /<c\.c([0-9a-fA-F]{6})>([\s\S]*?)<\/c>/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = tagRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        runs.push({ text: decodeVttEntities(line.slice(lastIndex, match.index)) });
      }
      runs.push({ text: decodeVttEntities(match[2]), color: `#${match[1]}` });
      lastIndex = tagRegex.lastIndex;
    }
    if (lastIndex < line.length) {
      runs.push({ text: decodeVttEntities(line.slice(lastIndex)) });
    }
    return runs;
  });
}

function renderAsciiFrameToCanvas(
  canvas: HTMLCanvasElement,
  frame: AsciiFrame,
  fontScale: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const charHeight = Math.round(12 * fontScale);
  ctx.font = `500 ${charHeight}px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace`;
  const charWidth = Math.max(5.5, ctx.measureText('M').width);
  const lineHeight = Math.round(charHeight * 1.12);
  const padX = 16;
  const padY = 14;

  const cssWidth = Math.max(320, Math.ceil(frame.columns * charWidth + padX * 2));
  const cssHeight = Math.max(180, Math.ceil(frame.rows * lineHeight + padY * 2));

  const targetW = Math.round(cssWidth * dpr);
  const targetH = Math.round(cssHeight * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, cssWidth, cssHeight);

  ctx.font = `500 ${charHeight}px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace`;
  ctx.textBaseline = 'top';

  for (let r = 0; r < frame.colorRuns.length; r++) {
    const runs = frame.colorRuns[r];
    let xCursor = padX;
    const yCursor = padY + r * lineHeight;
    for (let c = 0; c < runs.length; c++) {
      const run = runs[c];
      ctx.fillStyle = run.hex;
      ctx.fillText(run.text, xCursor, yCursor);
      xCursor += run.text.length * charWidth;
    }
  }

  ctx.restore();
}

export const AsciiPreview: React.FC<AsciiPreviewProps> = ({
  sourceFile,
  videoUrl,
  metadata,
  settings,
  renderTargetFps,
  audioMode,
  exportedArtifacts,
  onApplyAdaptiveGrid,
  onApplyPreviewProxy,
  onLog,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const asciiCanvasRef = useRef<HTMLCanvasElement>(null);
  const verifyVideoRef = useRef<HTMLVideoElement>(null);
  const processorRef = useRef<FrameProcessor | null>(null);
  const perfRef = useRef<PerformanceManager>(
    new PerformanceManager(settings.targetPreviewFps, renderTargetFps)
  );

  const [viewMode, setViewMode] = useState<PreviewViewMode>('ascii');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [fontScale, setFontScale] = useState<number>(1);
  const [isFullscreenModal, setIsFullscreenModal] = useState(false);
  const [copiedFrame, setCopiedFrame] = useState(false);
  const [lastFrame, setLastFrame] = useState<AsciiFrame | null>(null);
  const [verifyCueText, setVerifyCueText] = useState<string>('');
  const [previewWarning, setPreviewWarning] = useState<string | null>(null);
  const [isTranscodingProxy, setIsTranscodingProxy] = useState(false);
  const [proxyStatus, setProxyStatus] = useState<string>('');
  const proxyAbortRef = useRef<AbortController | null>(null);
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    requestedFps: settings.targetPreviewFps,
    renderTargetFps,
    actualFps: 0,
    lastRenderMs: 0,
    droppedFrames: 0,
    adaptiveWarning: null,
  });

  const reportedPreviewIssueRef = useRef<string | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const fontScaleRef = useRef(fontScale);
  fontScaleRef.current = fontScale;

  const exportedVideo = exportedArtifacts.find((a) => a.id === 'video') ?? null;
  const exportedVtt = exportedArtifacts.find((a) => a.id === 'vtt') ?? null;

  useEffect(() => {
    perfRef.current.setRequestedFps(settings.targetPreviewFps);
    perfRef.current.setRenderTargetFps(renderTargetFps);
    setMetrics(perfRef.current.getMetrics());
  }, [settings.targetPreviewFps, renderTargetFps]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (audioMode === 'no-sound') {
      v.muted = true;
      setIsMuted(true);
    }
  }, [audioMode, videoUrl]);

  useEffect(() => {
    processorRef.current = new FrameProcessor(true);
    return () => {
      processorRef.current?.dispose();
      processorRef.current = null;
    };
  }, []);

  const reportPreviewIssueOnce = useCallback(
    (level: 'warn' | 'error', message: string, details?: string) => {
      setPreviewWarning(message);
      if (reportedPreviewIssueRef.current === message) return;
      reportedPreviewIssueRef.current = message;
      onLog?.(createDiagnosticEntry(level, 'preview', message, details));
    },
    [onLog]
  );

  const processCurrentVideoFrame = useCallback(
    async (recordPerf = true) => {
      const video = videoRef.current;
      const canvas = asciiCanvasRef.current;
      const processor = processorRef.current;
      if (!video || !canvas || !processor || video.readyState < 2) return;

      if (video.videoWidth === 0 || video.videoHeight === 0) {
        if (metadata) {
          reportPreviewIssueOnce(
            'error',
            buildUnsupportedCodecMessage(metadata, 'live preview'),
            `HTML5 <video> loaded with videoWidth=0, videoHeight=0, readyState=${video.readyState}, codec=${metadata.videoCodec ?? 'unknown'}`
          );
        }
        return;
      }

      const t0 = performance.now();
      try {
        const frame = await processor.convertImageSource(video, settingsRef.current, {
          index: Math.floor(video.currentTime * settingsRef.current.targetPreviewFps),
          timestamp: video.currentTime,
          duration: 1 / Math.max(1, settingsRef.current.targetPreviewFps),
        });
        renderAsciiFrameToCanvas(canvas, frame, fontScaleRef.current);
        setLastFrame(frame);
        setPreviewWarning(null);

        const renderMs = performance.now() - t0;
        if (recordPerf) {
          const frameBudgetMs = 1000 / Math.max(1, settingsRef.current.targetPreviewFps);
          perfRef.current.recordFrame(renderMs, renderMs > frameBudgetMs * 1.45);
          setMetrics(perfRef.current.getMetrics());
        }
      } catch (err) {
        if (err instanceof Error) {
          reportPreviewIssueOnce('warn', `Preview frame decode interrupted: ${err.message}`, err.stack);
        }
      }
    },
    [metadata, reportPreviewIssueOnce]
  );

  // Re-render current paused frame immediately when user tweaks conversion settings
  useEffect(() => {
    if (videoUrl && !isPlaying) {
      processorRef.current?.resetTemporalState();
      void processCurrentVideoFrame(false);
    }
  }, [settings, fontScale, videoUrl, isPlaying, processCurrentVideoFrame]);

  // Reset state when a new video is loaded
  useEffect(() => {
    proxyAbortRef.current?.abort();
    proxyAbortRef.current = null;
    setIsTranscodingProxy(false);
    setProxyStatus('');
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(metadata?.duration || 0);
    setViewMode('ascii');
    setPreviewWarning(null);
    setLastFrame(null);
    reportedPreviewIssueRef.current = null;
    perfRef.current.reset();
    processorRef.current?.resetTemporalState();
  }, [videoUrl, metadata?.duration]);

  const handleDecodePreviewWithWasm = async () => {
    if (!sourceFile || !onApplyPreviewProxy || isTranscodingProxy) return;
    const controller = new AbortController();
    proxyAbortRef.current = controller;
    setIsTranscodingProxy(true);
    setProxyStatus('Loading software WASM decoder...');

    try {
      const { transcodePreviewProxyViaFfmpegWasm } = await import('../core/ffmpeg-fallback');
      const proxyBlob = await transcodePreviewProxyViaFfmpegWasm({
        file: sourceFile,
        signal: controller.signal,
        onProgress: (_pct, msg) => setProxyStatus(msg),
        onLog,
      });
      if (!controller.signal.aborted) {
        const proxyUrl = URL.createObjectURL(proxyBlob);
        setPreviewWarning(null);
        onApplyPreviewProxy(proxyUrl);
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        const message = err instanceof Error ? err.message : 'Software preview decode failed.';
        reportPreviewIssueOnce('error', `Software preview decoder failed: ${message}`);
      }
    } finally {
      setIsTranscodingProxy(false);
      setProxyStatus('');
      proxyAbortRef.current = null;
    }
  };

  // Real-time 30 FPS playback loop
  useEffect(() => {
    if (!isPlaying || viewMode === 'verify-export') return;

    let cancelled = false;
    let rafId = 0;
    let inFlight = false;
    let lastDrawTime = 0;

    const tick = async (now: number) => {
      if (cancelled) return;
      const video = videoRef.current;
      if (!video || video.paused || video.ended) {
        setIsPlaying(false);
        return;
      }

      const intervalMs = 1000 / Math.max(1, settingsRef.current.targetPreviewFps);
      if (!inFlight && now - lastDrawTime >= intervalMs * 0.9) {
        inFlight = true;
        lastDrawTime = now;
        setCurrentTime(video.currentTime);
        await processCurrentVideoFrame(true);
        inFlight = false;
      }

      if (!cancelled) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [isPlaying, viewMode, processCurrentVideoFrame]);

  // Sync VTT cues for the Verification Player tab (including immediate frame 0 preview)
  useEffect(() => {
    const vEl = verifyVideoRef.current;
    if (!vEl || viewMode !== 'verify-export') return;

    const readCurrentCueText = () => {
      const track = vEl.textTracks?.[0];
      if (!track) return;
      if (track.activeCues && track.activeCues.length > 0) {
        const cue = track.activeCues[0] as VTTCue;
        setVerifyCueText(cue.text || '');
        return;
      }
      if (track.cues && track.cues.length > 0 && vEl.currentTime <= 0.05) {
        const firstCue = track.cues[0] as VTTCue;
        setVerifyCueText(firstCue.text || '');
        return;
      }
      setVerifyCueText('');
    };

    const attachTrackListener = () => {
      const track = vEl.textTracks?.[0];
      if (track) {
        track.mode = 'hidden';
        track.addEventListener('cuechange', readCurrentCueText);
        readCurrentCueText();
      }
    };

    vEl.addEventListener('loadedmetadata', attachTrackListener);
    vEl.addEventListener('loadeddata', readCurrentCueText);
    vEl.addEventListener('timeupdate', readCurrentCueText);
    attachTrackListener();

    return () => {
      vEl.removeEventListener('loadedmetadata', attachTrackListener);
      vEl.removeEventListener('loadeddata', readCurrentCueText);
      vEl.removeEventListener('timeupdate', readCurrentCueText);
      const track = vEl.textTracks?.[0];
      if (track) {
        track.removeEventListener('cuechange', readCurrentCueText);
      }
    };
  }, [viewMode, exportedVideo?.url, exportedVtt?.url]);

  const togglePlay = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      if (video.ended) video.currentTime = 0;
      await video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleRestart = async () => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    setIsPlaying(false);
    video.currentTime = 0;
    setCurrentTime(0);
    processorRef.current?.resetTemporalState();
  };

  const handleStepFrame = (direction: -1 | 1) => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    setIsPlaying(false);
    const step = 1 / Math.max(1, settings.targetPreviewFps);
    const next = Math.max(0, Math.min(duration || video.duration || 0, video.currentTime + direction * step));
    video.currentTime = next;
    setCurrentTime(next);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const val = Number(e.target.value);
    video.currentTime = val;
    setCurrentTime(val);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const handleCopyFrame = async () => {
    if (!lastFrame) return;
    try {
      await navigator.clipboard.writeText(lastFrame.lines.join('\n'));
      setCopiedFrame(true);
      window.setTimeout(() => setCopiedFrame(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleFullscreenToggle = () => {
    setIsFullscreenModal((prev) => !prev);
  };

  const hasExportToVerify = Boolean(exportedVideo && exportedVtt);

  return (
    <div
      ref={containerRef}
      className={
        isFullscreenModal
          ? 'fixed inset-0 z-50 flex flex-col bg-[#07080B] p-4 sm:p-6 overflow-y-auto'
          : 'rounded-xl border border-[#202430] bg-[#101218] overflow-hidden'
      }
      data-state={isPlaying ? 'playing' : 'paused'}
    >
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1D212D] px-3 py-3 sm:px-4 bg-[#13161E]">
        <div className="flex max-w-full flex-wrap items-center gap-1 rounded-lg bg-[#0A0C10] p-1 border border-[#1E222E]">
          <button
            type="button"
            onClick={() => setViewMode('ascii')}
            className={`rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
              viewMode === 'ascii'
                ? 'bg-indigo-600 text-white'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            ASCII Canvas
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
              viewMode === 'split'
                ? 'bg-indigo-600 text-white'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Side-by-Side</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('verify-export')}
            disabled={!hasExportToVerify}
            title={
              hasExportToVerify
                ? 'Play exported black-screen video with synchronized VTT captions'
                : 'Export bundle first to verify black-screen video + VTT track'
            }
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
              viewMode === 'verify-export'
                ? 'bg-indigo-600 text-white'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <Subtitles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Verify Export</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#0A0C10] p-1 border border-[#1E222E] text-xs">
            {[
              { label: '0.8×', value: 0.8 },
              { label: '1×', value: 1 },
              { label: '1.25×', value: 1.25 },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setFontScale(opt.value)}
                className={`rounded px-2 py-1 font-mono tabular-nums transition-colors cursor-pointer ${
                  fontScale === opt.value
                    ? 'bg-[#222738] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopyFrame}
            disabled={!lastFrame}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#252A38] bg-[#161923] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:bg-[#1E2230] disabled:opacity-40 cursor-pointer"
          >
            {copiedFrame ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedFrame ? 'Copied' : 'Copy Frame'}</span>
          </button>

          <button
            type="button"
            onClick={handleFullscreenToggle}
            aria-label={isFullscreenModal ? 'Exit fullscreen preview' : 'Enter fullscreen preview'}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#252A38] bg-[#161923] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:bg-[#1E2230] cursor-pointer"
          >
            {isFullscreenModal ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isFullscreenModal ? 'Exit' : 'Expand'}</span>
          </button>
        </div>
      </div>

      {/* Viewport Surface */}
      <div className="relative bg-[#050608] p-3 sm:p-4">
        {!videoUrl ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-lg border border-dashed border-[#1E222E] bg-[#08090C] p-6 text-center">
            <p className="font-mono text-sm text-[#64748B]">
              [ NO SOURCE VIDEO LOADED ]
            </p>
            <p className="mt-2 max-w-md text-xs text-[#64748B]">
              Load an MP4, WebM, or MOV video—or click Load Sample Clip above—to inspect real-time ASCII frame conversion.
            </p>
          </div>
        ) : viewMode === 'verify-export' && exportedVideo && exportedVtt ? (
          <div className="space-y-3">
            <div className="relative mx-auto overflow-hidden rounded-lg border border-[#232838] bg-black">
              <video
                ref={verifyVideoRef}
                src={exportedVideo.url}
                controls
                playsInline
                className="mx-auto max-h-[420px] w-full bg-black"
              >
                <track
                  kind="captions"
                  label="ASCII Animation (VTT)"
                  srcLang="en"
                  src={exportedVtt.url}
                  default
                />
              </video>

              {/* Monospace cue overlay synced directly from active WebVTT TextTrack */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                {verifyCueText ? (
                  <pre className="max-w-full overflow-hidden rounded bg-black/85 px-3 py-2 text-left font-mono text-[9px] leading-[1.12] text-[#E2E8F0] sm:text-xs">
                    {parseVttCueToLines(verifyCueText).map((lineRuns, lineIdx) => (
                      <div key={lineIdx}>
                        {lineRuns.map((run, runIdx) => (
                          <span key={runIdx} style={run.color ? { color: run.color } : undefined}>
                            {run.text}
                          </span>
                        ))}
                      </div>
                    ))}
                  </pre>
                ) : null}
              </div>
            </div>
            <p className="text-center text-xs text-[#94A3B8]">
              Playing exported <span className="font-mono text-[#E2E8F0]">{exportedVideo.fileName}</span> (pure black video + preserved audio) overlaid with active cues from <span className="font-mono text-[#E2E8F0]">{exportedVtt.fileName}</span>.
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-3 ${
              viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2 items-center' : 'grid-cols-1'
            }`}
          >
            {/* Source Video Element (hidden in ASCII-only mode, visible in split mode) */}
            <div
              className={
                viewMode === 'split'
                  ? 'overflow-hidden rounded-lg border border-[#1E222E] bg-black'
                  : 'sr-only'
              }
            >
              <video
                ref={videoRef}
                src={videoUrl}
                playsInline
                preload="auto"
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  setDuration(Number.isFinite(v.duration) ? v.duration : metadata?.duration || 0);
                  void processCurrentVideoFrame(false);
                }}
                onLoadedData={() => {
                  void processCurrentVideoFrame(false);
                }}
                onError={(e) => {
                  const desc = getMediaErrorDescription(e.currentTarget.error);
                  const msg = metadata
                    ? `${buildUnsupportedCodecMessage(metadata, 'live preview')} (${desc})`
                    : `HTML5 preview decode error: ${desc}`;
                  reportPreviewIssueOnce('error', msg, desc);
                }}
                onSeeked={() => {
                  if (!isPlaying) {
                    void processCurrentVideoFrame(false);
                  }
                }}
                onEnded={() => setIsPlaying(false)}
                className="w-full max-h-[420px] object-contain bg-black"
              />
            </div>

            <div className="flex flex-col items-center justify-center overflow-auto rounded-lg border border-[#1A1E2A] bg-[#050608] p-2">
              {previewWarning ? (
                <div
                  role="alert"
                  className="my-8 max-w-lg rounded-lg border border-amber-500/35 bg-amber-950/25 p-4 text-left text-xs text-amber-200"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div>
                        <p className="font-medium text-amber-100">Video Codec Preview Unavailable</p>
                        <p className="mt-1 leading-relaxed text-amber-200/90 [overflow-wrap:anywhere]">{previewWarning}</p>
                      </div>
                      {sourceFile && onApplyPreviewProxy && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={handleDecodePreviewWithWasm}
                            disabled={isTranscodingProxy}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-amber-500/20 border border-amber-400/40 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-500/30 disabled:opacity-60 cursor-pointer"
                          >
                            <span>
                              {isTranscodingProxy
                                ? proxyStatus || 'Decoding via Software WASM...'
                                : 'Decode Preview via Software WASM'}
                            </span>
                          </button>
                          {isTranscodingProxy && (
                            <button
                              type="button"
                              onClick={() => proxyAbortRef.current?.abort()}
                              className="inline-flex min-h-[36px] items-center rounded-md border border-[#333A4D] bg-[#161A26] px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:bg-[#1E2333] cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <canvas
                  ref={asciiCanvasRef}
                  data-testid="ascii-preview-canvas"
                  aria-label="Live ASCII video preview"
                  className="max-w-full h-auto block"
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Transport & Live Performance Telemetry Bar */}
      {videoUrl && viewMode !== 'verify-export' && (
        <div className="border-t border-[#1D212D] bg-[#12151C] px-4 py-3 space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-16 font-mono text-xs tabular-nums text-[#94A3B8]">
              {formatTimecode(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(0.1, duration)}
              step={1 / Math.max(1, settings.targetPreviewFps)}
              value={currentTime}
              onChange={handleSeek}
              aria-label="Seek video timeline"
              className="h-1.5 flex-1 rounded-lg bg-[#242938]"
            />
            <span className="w-16 text-right font-mono text-xs tabular-nums text-[#64748B]">
              {formatTimecode(duration)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500 cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                aria-label="Restart preview"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#252A38] bg-[#171B25] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:bg-[#1E2330] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restart</span>
              </button>

              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => handleStepFrame(-1)}
                  aria-label="Step backward 1 frame"
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-l-lg border border-[#252A38] bg-[#171B25] px-2.5 py-1.5 text-xs font-mono text-[#CBD5E1] transition-colors hover:bg-[#1E2330] cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>1f</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStepFrame(1)}
                  aria-label="Step forward 1 frame"
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-r-lg border-y border-r border-[#252A38] bg-[#171B25] px-2.5 py-1.5 text-xs font-mono text-[#CBD5E1] transition-colors hover:bg-[#1E2330] cursor-pointer"
                >
                  <span>1f</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[#252A38] bg-[#171B25] px-2.5 py-1.5 text-[#CBD5E1] transition-colors hover:bg-[#1E2330] cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums text-[#94A3B8]">
              <span>
                Preview:{' '}
                <span className={metrics.actualFps > 0 && metrics.actualFps < metrics.requestedFps * 0.72 ? 'text-amber-400' : 'text-[#E2E8F0]'}>
                  {isPlaying ? `${metrics.actualFps.toFixed(1)}/${metrics.requestedFps} FPS` : `Idle (${metrics.requestedFps} FPS)`}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-300">
                Render: {renderTargetFps} FPS Sustained
              </span>
              <span aria-hidden="true">·</span>
              <span>Frame: {metrics.lastRenderMs.toFixed(1)} ms</span>
              <span aria-hidden="true">·</span>
              <span>
                Grid: {settings.columns}×{settings.rows}{settings.auto4kCaption ? ' (4K)' : ''}
              </span>
            </div>
          </div>

          {metrics.adaptiveWarning && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-950/25 px-3 py-2 text-xs text-amber-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                <span>{metrics.adaptiveWarning}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onApplyAdaptiveGrid(
                    Math.max(32, Math.round(settings.columns * 0.75)),
                    Math.max(12, Math.round(settings.rows * 0.75))
                  )
                }
                className="rounded border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-100 hover:bg-amber-500/20 cursor-pointer"
              >
                Reduce Grid Automatically
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
