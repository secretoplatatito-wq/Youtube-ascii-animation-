import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Info,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  formatDiagnosticLogText,
  formatLogTime,
  summarizeDiagnosticCounts,
} from '../core/diagnostics';
import type {
  BrowserCapabilities,
  DiagnosticLevel,
  DiagnosticLogEntry,
  VideoMetadata,
} from '../core/types';

interface ErrorLogPanelProps {
  entries: DiagnosticLogEntry[];
  metadata: VideoMetadata | null;
  capabilities: BrowserCapabilities | null;
  onClear: () => void;
}

function getLevelMeta(level: DiagnosticLevel) {
  switch (level) {
    case 'error':
      return {
        label: 'Error',
        icon: <XCircle className="h-3.5 w-3.5 shrink-0 text-red-400" aria-hidden="true" />,
        textClass: 'text-red-300',
        rowClass: 'bg-red-950/15',
      };
    case 'warn':
      return {
        label: 'Warn',
        icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />,
        textClass: 'text-amber-300',
        rowClass: 'bg-amber-950/10',
      };
    default:
      return {
        label: 'Info',
        icon: <Info className="h-3.5 w-3.5 shrink-0 text-indigo-400" aria-hidden="true" />,
        textClass: 'text-[#94A3B8]',
        rowClass: '',
      };
  }
}

export const ErrorLogPanel: React.FC<ErrorLogPanelProps> = ({
  entries,
  metadata,
  capabilities,
  onClear,
}) => {
  const counts = summarizeDiagnosticCounts(entries);
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Auto-open log panel whenever a real error or warning occurs
  useEffect(() => {
    if (counts.errors > 0 || counts.warnings > 0) {
      setIsOpen(true);
    }
  }, [counts.errors, counts.warnings]);

  const handleCopy = async () => {
    const text = formatDiagnosticLogText(entries, metadata, capabilities);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  const handleDownload = () => {
    const text = formatDiagnosticLogText(entries, metadata, capabilities);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'diagnostic-log.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      id="diagnostics"
      className="mt-5 rounded-lg border border-[#1E222E] bg-[#0B0D12]"
      data-testid="diagnostic-log-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#191D28]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          <h3 className="text-sm font-medium text-[#F1F5F9]">
            Error &amp; Failure Log
          </h3>
          <span className="text-xs text-[#64748B]" aria-hidden="true">·</span>
          <span
            className="font-mono text-xs tabular-nums text-[#94A3B8]"
            data-testid="diagnostic-log-counts"
          >
            {counts.errors > 0 ? (
              <span className="text-red-300">{counts.errors} {counts.errors === 1 ? 'error' : 'errors'}</span>
            ) : (
              <span>0 errors</span>
            )}
            {' · '}
            {counts.warnings > 0 ? (
              <span className="text-amber-300">{counts.warnings} {counts.warnings === 1 ? 'warning' : 'warnings'}</span>
            ) : (
              <span>0 warnings</span>
            )}
            {' · '}
            <span>{counts.total} {counts.total === 1 ? 'event' : 'events'}</span>
          </span>
        </div>

        <div className="flex max-w-full flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#252A38] bg-[#141720] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:bg-[#1C202E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy Log'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#252A38] bg-[#141720] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:bg-[#1C202E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
            <span>Save Log</span>
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={entries.length === 0}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#252A38] bg-[#141720] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:bg-[#1C202E] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
            <span>Clear</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#252A38] bg-[#161923] px-3 py-1.5 text-xs font-medium text-[#E2E8F0] transition-colors hover:bg-[#1E2332] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isOpen ? 'Hide Log' : 'Show Log'}</span>
            {isOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="max-h-72 overflow-y-auto divide-y divide-[#171A24]">
          {entries.length === 0 ? (
            <div className="px-4 py-5 text-center text-xs text-[#64748B]">
              No diagnostic events yet. Inspection details, codec fallbacks, and decoding failures appear here automatically.
            </div>
          ) : (
            entries.map((entry) => {
              const meta = getLevelMeta(entry.level);
              return (
                <div key={entry.id} className={`px-4 py-2.5 text-xs ${meta.rowClass}`}>
                  <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                    <span className="font-mono tabular-nums text-[#64748B] shrink-0">
                      {formatLogTime(entry.timestamp)}
                    </span>
                    <span className={`inline-flex items-center gap-1 font-mono font-medium shrink-0 ${meta.textClass}`}>
                      {meta.icon}
                      <span>{meta.label}</span>
                    </span>
                    <span className="font-mono text-[#64748B] shrink-0">
                      [{entry.stage}]
                    </span>
                    <span className="w-full sm:w-auto sm:min-w-0 sm:flex-1 break-words [overflow-wrap:anywhere] text-[#E2E8F0]">
                      {entry.message}
                    </span>
                  </div>
                  {entry.details && (
                    <pre className="mt-1.5 overflow-x-auto rounded border border-[#1E222E] bg-[#07080B] px-2.5 py-2 font-mono text-[11px] leading-relaxed text-[#94A3B8] whitespace-pre-wrap break-all">
                      {entry.details}
                    </pre>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
