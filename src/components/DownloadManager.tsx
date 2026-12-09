import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Film,
  HelpCircle,
  Loader2,
  XCircle,
} from 'lucide-react';
import type { ExportProgress } from '../core/export-manager';
import type {
  BrowserCapabilities,
  DiagnosticLogEntry,
  GeneratedArtifact,
  ProcessingReport,
  VideoMetadata,
} from '../core/types';
import { formatBytes } from '../utils/format';
import { ErrorLogPanel } from './ErrorLogPanel';

interface DownloadManagerProps {
  hasVideo: boolean;
  metadata: VideoMetadata | null;
  capabilities: BrowserCapabilities | null;
  isExporting: boolean;
  progress: ExportProgress | null;
  exportError: string | null;
  diagnosticLogs: DiagnosticLogEntry[];
  artifacts: GeneratedArtifact[];
  report: ProcessingReport | null;
  onStartExport: () => void;
  onCancelExport: () => void;
  onClearLogs: () => void;
}

function getArtifactIcon(id: GeneratedArtifact['id']) {
  switch (id) {
    case 'video':
      return <Film className="h-4 w-4 text-indigo-400" aria-hidden="true" />;
    case 'ttml':
    case 'vtt':
    case 'srt':
      return <FileCode2 className="h-4 w-4 text-blue-400" aria-hidden="true" />;
    case 'report':
      return <FileJson className="h-4 w-4 text-emerald-400" aria-hidden="true" />;
    default:
      return <FileText className="h-4 w-4 text-[#94A3B8]" aria-hidden="true" />;
  }
}

export const DownloadManager: React.FC<DownloadManagerProps> = ({
  hasVideo,
  metadata,
  capabilities,
  isExporting,
  progress,
  exportError,
  diagnosticLogs,
  artifacts,
  report,
  onStartExport,
  onCancelExport,
  onClearLogs,
}) => {
  const triggerDownload = (artifact: GeneratedArtifact, overrideFileName?: string) => {
    const a = document.createElement('a');
    a.href = artifact.url;
    a.download = overrideFileName ?? artifact.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <section
      id="exports"
      className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6"
    >
      <div className="rounded-xl border border-[#202430] bg-[#101218] p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#F8FAFC]">
              Black-Screen Video &amp; Caption Export Manager
            </h2>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Generates a pure black 30 FPS video preserving original audio alongside synchronized TTML, WebVTT, SRT, and plain-text ASCII deliverables.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isExporting ? (
              <button
                type="button"
                onClick={onCancelExport}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2 text-sm font-medium text-red-200 transition-colors hover:bg-red-900/50 cursor-pointer"
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                <span>Cancel Processing</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartExport}
                disabled={!hasVideo}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Export Black Video &amp; Captions</span>
              </button>
            )}
          </div>
        </div>

        {/* Real Progress Bar */}
        {isExporting && progress && (
          <div className="mt-5 rounded-lg border border-[#222737] bg-[#0B0D12] p-4">
            <div className="flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-2 text-[#E2E8F0]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" aria-hidden="true" />
                <span>{progress.message}</span>
              </div>
              <span className="font-mono tabular-nums text-indigo-300">
                {progress.percent}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#191D28]"
            >
              <div
                className="h-full rounded-full progress-active-bar transition-[width] duration-150"
                style={{ width: `${Math.max(2, progress.percent)}%` }}
              />
            </div>
          </div>
        )}

        {/* Export Error */}
        {exportError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-3 rounded-lg border border-red-500/35 bg-red-950/30 p-4 text-sm text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <div>
              <p className="font-medium text-red-100">Export interrupted</p>
              <p className="mt-0.5 text-red-300/90">{exportError}</p>
            </div>
          </div>
        )}

        {/* Completion Summary & Deliverables */}
        {report && artifacts.length > 0 && !isExporting && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-col gap-2 rounded-lg border border-emerald-500/25 bg-emerald-950/20 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <div className="text-xs sm:text-sm">
                  <p className="font-medium text-emerald-100">
                    Export complete — {artifacts.length} verified files ready
                  </p>
                  <p className="mt-0.5 text-emerald-200/80">
                    {report.videoExport.audioModeDescription} · Next: upload the black video to YouTube, then attach <span className="font-mono text-emerald-100">ascii-animation.ttml</span> via Subtitles → English → Upload file → With timing.
                  </p>
                </div>
              </div>
              <div className="font-mono text-xs tabular-nums text-emerald-300 shrink-0">
                {report.captions.totalCuesEmitted} cues · {report.videoExport.targetFps} FPS · {(report.videoExport.elapsedMs / 1000).toFixed(1)}s
              </div>
            </div>

            <div className="divide-y divide-[#1C202B] rounded-lg border border-[#1E222E] bg-[#0B0D12]">
              {artifacts.map((artifact) => (
                <div
                  key={artifact.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-[#10131B] transition-colors duration-150"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {getArtifactIcon(artifact.id)}
                      <span className="font-mono text-sm font-medium text-[#F1F5F9]">
                        {artifact.fileName}
                      </span>
                      <span className="text-xs text-[#64748B]">·</span>
                      <span className="text-xs text-[#94A3B8]">{artifact.format}</span>
                      <span className="text-xs text-[#64748B]">·</span>
                      <span className="font-mono text-xs tabular-nums text-[#CBD5E1]">
                        {formatBytes(artifact.sizeBytes)}
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8]">{artifact.description}</p>
                    <p className="text-xs text-[#64748B]">{artifact.notes}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {artifact.id === 'ttml' && (
                      <button
                        type="button"
                        onClick={() => triggerDownload(artifact, 'ascii-animation-ttml.txt')}
                        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-950/35 px-3 py-2 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-900/50 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" />
                        <span>Download .txt (Android)</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => triggerDownload(artifact)}
                      className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#282E3E] bg-[#161923] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-indigo-500/50 hover:bg-[#1E2232] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!artifacts.length && !isExporting && (
          <div className="mt-5 rounded-lg border border-dashed border-[#1E222E] bg-[#0B0D12] p-5 text-center text-xs text-[#64748B]">
            {hasVideo
              ? 'Ready to export. Click "Export Black Video & Captions" to generate your black-screen video and synchronized subtitle bundle.'
              : 'Load a video file above to enable local black-screen video and caption track generation.'}
          </div>
        )}

        {/* YouTube & Android Upload Guide */}
        <details
          open={artifacts.length > 0}
          className="group mt-5 rounded-lg border border-[#1E222E] bg-[#0B0D12]"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-xs font-medium text-[#E2E8F0] hover:bg-[#12151E] rounded-lg transition-colors">
            <span className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
              <span>How to Post on YouTube (Language, Do Not Paste &amp; Android Guide)</span>
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-150 group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>

          <div className="border-t border-[#1A1E2A] px-4 py-4 text-xs text-[#CBD5E1] space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-md border border-[#1D212D] bg-[#101218] p-3.5 space-y-1.5">
                <p className="font-medium text-[#F8FAFC]">1. Which Language &amp; Which File to Upload</p>
                <ul className="list-disc pl-4 space-y-1 text-[#94A3B8]">
                  <li>
                    Pick <strong className="text-[#E2E8F0]">English</strong> (matches <span className="font-mono text-[#CBD5E1]">xml:lang=&quot;en&quot;</span> inside the exported caption files).
                  </li>
                  <li>
                    <strong className="text-[#E2E8F0]">Do not copy-paste text</strong> into <em>Type manually</em> or <em>Auto-sync</em> — pasting breaks timestamps and line spacing.
                  </li>
                  <li>
                    Click <strong className="text-[#E2E8F0]">Upload file</strong> → <strong className="text-[#E2E8F0]">With timing</strong> and pick <span className="font-mono text-[#CBD5E1]">ascii-animation.ttml</span> (if Android hides <span className="font-mono text-[#CBD5E1]">.ttml</span>, use <strong className="text-[#E2E8F0]">Download .txt (Android)</strong> above—YouTube parses TTML inside <span className="font-mono text-[#CBD5E1]">.txt</span> when uploaded <em>With timing</em>—or pick <span className="font-mono text-[#CBD5E1]">.vtt</span> / <span className="font-mono text-[#CBD5E1]">.srt</span>).
                  </li>
                </ul>
              </div>

              <div className="rounded-md border border-[#1D212D] bg-[#101218] p-3.5 space-y-1.5">
                <p className="font-medium text-[#F8FAFC]">2. Uploading &amp; Watching on Android</p>
                <ol className="list-decimal pl-4 space-y-1 text-[#94A3B8]">
                  <li>
                    Upload <span className="font-mono text-[#CBD5E1]">ascii-black-screen.*</span> in the YouTube app (keep it Unlisted first).
                  </li>
                  <li>
                    The YouTube Studio Android app cannot upload caption files: open <strong className="text-[#E2E8F0]">Chrome</strong> → <span className="font-mono text-[#CBD5E1]">studio.youtube.com</span> → tap <strong className="text-[#E2E8F0]">⋮</strong> → enable <strong className="text-[#E2E8F0]">Desktop site</strong>.
                  </li>
                  <li>
                    Open your video → <strong className="text-[#E2E8F0]">Subtitles</strong> → <strong className="text-[#E2E8F0]">English</strong> → <strong className="text-[#E2E8F0]">Add</strong> → <strong className="text-[#E2E8F0]">Upload file</strong> → <strong className="text-[#E2E8F0]">With timing</strong> → <strong className="text-[#E2E8F0]">Publish</strong>.
                  </li>
                  <li>
                    Before exporting for Android, click <strong className="text-[#E2E8F0]">Apply Android Preset</strong> in Captions settings (uses space-free <span className="font-mono text-[#CBD5E1]">░▒▓█</span> blocks at 28 columns so Android&apos;s proportional font doesn&apos;t collapse spaces into a pyramid), and watch in <strong className="text-[#E2E8F0]">landscape</strong> with <strong className="text-[#E2E8F0]">CC</strong> on.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </details>

        <ErrorLogPanel
          entries={diagnosticLogs}
          metadata={metadata}
          capabilities={capabilities}
          onClear={onClearLogs}
        />
      </div>
    </section>
  );
};
