import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AsciiPreview } from './components/AsciiPreview';
import { CompatibilitySection } from './components/CompatibilitySection';
import { DownloadManager } from './components/DownloadManager';
import { SettingsPanel } from './components/SettingsPanel';
import { TopBar } from './components/TopBar';
import { VideoUploader } from './components/VideoUploader';
import {
  computeOptimalColumnConfig,
  computeProportionalRows,
  getPaletteCharAspect,
} from './core/ascii-engine';
import { resolveSustainedRenderFps } from './core/audio-anti-conflict';
import { createDiagnosticEntry, formatErrorDetails } from './core/diagnostics';
import { type ExportProgress, runFullExportBundle } from './core/export-manager';
import { generateBuiltInSampleVideo } from './core/sample-generator';
import {
  type AsciiConversionSettings,
  type BrowserCapabilities,
  type CaptionSettings,
  DEFAULT_CAPTION_SETTINGS,
  DEFAULT_CONVERSION_SETTINGS,
  DEFAULT_EXPORT_SETTINGS,
  type DiagnosticLogEntry,
  type ExportSettings,
  type GeneratedArtifact,
  type ProcessingReport,
  type VideoMetadata,
} from './core/types';
import { inspectVideoFile } from './core/video-inspector';
import { detectBrowserCapabilities } from './utils/compatibility';
import { validateVideoFile } from './utils/validation';

export default function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [capabilities, setCapabilities] = useState<BrowserCapabilities | null>(null);

  const [isInspecting, setIsInspecting] = useState(false);
  const [isGeneratingSample, setIsGeneratingSample] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [conversionSettings, setConversionSettings] = useState<AsciiConversionSettings>(
    DEFAULT_CONVERSION_SETTINGS
  );
  const [captionSettings, setCaptionSettings] = useState<CaptionSettings>(DEFAULT_CAPTION_SETTINGS);
  const [exportSettings, setExportSettings] = useState<ExportSettings>(DEFAULT_EXPORT_SETTINGS);

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [artifacts, setArtifacts] = useState<GeneratedArtifact[]>([]);
  const [report, setReport] = useState<ProcessingReport | null>(null);
  const [diagnosticLogs, setDiagnosticLogs] = useState<DiagnosticLogEntry[]>([]);

  const appendDiagnosticLog = useCallback((entry: DiagnosticLogEntry) => {
    setDiagnosticLogs((prev) => [...prev.slice(-149), entry]);
  }, []);

  const handleClearLogs = useCallback(() => {
    setDiagnosticLogs([]);
  }, []);

  const revokeArtifactUrls = useCallback((list: GeneratedArtifact[]) => {
    for (const item of list) {
      URL.revokeObjectURL(item.url);
    }
  }, []);

  useEffect(() => {
    void detectBrowserCapabilities().then(setCapabilities);
  }, []);

  // Cleanup all Object URLs on unmount
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    return () => {
      revokeArtifactUrls(artifacts);
    };
  }, [artifacts, revokeArtifactUrls]);

  const handleLoadFile = useCallback(
    async (file: File) => {
      setUploadError(null);
      setExportError(null);

      const validation = validateVideoFile(file);
      if (!validation.valid) {
        const msg = validation.reason || 'Invalid video file.';
        setUploadError(msg);
        appendDiagnosticLog(
          createDiagnosticEntry('error', 'inspection', `Rejected "${file.name}": ${msg}`)
        );
        return;
      }

      setIsInspecting(true);
      try {
        const meta = await inspectVideoFile(file);

        // Revoke previous resources before replacing
        if (videoUrl) URL.revokeObjectURL(videoUrl);
        revokeArtifactUrls(artifacts);
        setArtifacts([]);
        setReport(null);

        const nextUrl = URL.createObjectURL(file);
        setSourceFile(file);
        setVideoUrl(nextUrl);
        setMetadata(meta);

        appendDiagnosticLog(
          createDiagnosticEntry(
            meta.canDecodeVideoWithWebCodecs ? 'info' : 'warn',
            'inspection',
            `Loaded "${meta.fileName}" (${meta.containerName}, ${meta.width}x${meta.height}, ${meta.duration.toFixed(2)}s, video=${meta.videoCodec ?? 'unknown'}, audio=${meta.audioCodec ?? (meta.hasAudio ? 'unknown' : 'none')}).`,
            `inspectionEngine=${meta.inspectionEngine}, canDecodeVideoWithWebCodecs=${meta.canDecodeVideoWithWebCodecs}, canDecodeAudioWithWebCodecs=${meta.canDecodeAudioWithWebCodecs}`
          )
        );

        setConversionSettings((prev) => {
          const charAspect = getPaletteCharAspect(prev.preset, prev.customPalette);
          if (prev.autoColumns) {
            const optimal = computeOptimalColumnConfig(
              meta.width,
              meta.height,
              prev.auto4kCaption,
              charAspect
            );
            return {
              ...prev,
              columns: optimal.columns,
              rows: optimal.rows,
            };
          }
          return {
            ...prev,
            rows: prev.lockAspectRatio
              ? computeProportionalRows(meta.width, meta.height, prev.columns, 48, charAspect)
              : prev.rows,
          };
        });

        setExportSettings((prev) => ({
          ...prev,
          targetVideoFps: resolveSustainedRenderFps(prev.targetVideoFpsMode, meta.estimatedFps),
        }));
      } catch (err) {
        const formatted = formatErrorDetails(err);
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to parse video container or codecs in this browser.';
        setUploadError(message);
        appendDiagnosticLog(
          createDiagnosticEntry('error', 'inspection', message, formatted.details)
        );
      } finally {
        setIsInspecting(false);
      }
    },
    [appendDiagnosticLog, artifacts, revokeArtifactUrls, videoUrl]
  );

  const handleLoadSample = useCallback(async () => {
    setUploadError(null);
    setIsGeneratingSample(true);
    try {
      const sampleFile = await generateBuiltInSampleVideo();
      await handleLoadFile(sampleFile);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Could not synthesize built-in sample clip in this browser.'
      );
    } finally {
      setIsGeneratingSample(false);
    }
  }, [handleLoadFile]);

  const handleClearFile = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    revokeArtifactUrls(artifacts);

    setSourceFile(null);
    setVideoUrl(null);
    setMetadata(null);
    setArtifacts([]);
    setReport(null);
    setUploadError(null);
    setExportError(null);
    setExportProgress(null);
  }, [artifacts, revokeArtifactUrls, videoUrl]);

  const handleStartExport = useCallback(async () => {
    if (!sourceFile || !metadata || isExporting) return;

    setExportError(null);
    revokeArtifactUrls(artifacts);
    setArtifacts([]);
    setReport(null);

    const controller = new AbortController();
    abortRef.current = controller;
    setIsExporting(true);
    setExportProgress({
      stage: 'sampling',
      percent: 1,
      message: 'Starting local export pipeline...',
    });

    appendDiagnosticLog(
      createDiagnosticEntry(
        'info',
        'export',
        `Starting export bundle (${captionSettings.cueRateFps} cues/sec, target ${exportSettings.targetVideoFps} FPS ${exportSettings.containerFormat.toUpperCase()}).`
      )
    );

    try {
      const result = await runFullExportBundle({
        file: sourceFile,
        metadata,
        conversionSettings,
        captionSettings,
        exportSettings,
        signal: controller.signal,
        onProgress: setExportProgress,
        onLog: appendDiagnosticLog,
      });
      setArtifacts(result.artifacts);
      setReport(result.report);
      appendDiagnosticLog(
        createDiagnosticEntry(
          'info',
          'export',
          `Export succeeded in ${(result.report.videoExport.elapsedMs / 1000).toFixed(1)}s (${result.report.captions.totalCuesEmitted} cues, path=${result.report.videoExport.encoderPath}).`
        )
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setExportError('Processing canceled. Partial buffers were released.');
        appendDiagnosticLog(
          createDiagnosticEntry('warn', 'export', 'Export canceled by user.')
        );
      } else {
        const formatted = formatErrorDetails(err);
        const msg =
          err instanceof Error
            ? err.message
            : 'Export failed due to an unexpected browser media error.';
        setExportError(msg);
        appendDiagnosticLog(
          createDiagnosticEntry('error', 'export', `Export interrupted: ${msg}`, formatted.details)
        );
      }
    } finally {
      setIsExporting(false);
      abortRef.current = null;
    }
  }, [
    appendDiagnosticLog,
    artifacts,
    captionSettings,
    conversionSettings,
    exportSettings,
    isExporting,
    metadata,
    revokeArtifactUrls,
    sourceFile,
  ]);

  const handleCancelExport = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#090A0D] text-[#F1F3F5]">
      <TopBar onTriggerUpload={() => fileInputRef.current?.click()} />

      <main className="flex-1">
        <VideoUploader
          fileInputRef={fileInputRef}
          metadata={metadata}
          isInspecting={isInspecting}
          isGeneratingSample={isGeneratingSample}
          isExporting={isExporting}
          errorMessage={uploadError}
          onFileSelected={handleLoadFile}
          onLoadSample={handleLoadSample}
          onClearFile={handleClearFile}
        />

        <section id="workspace" className="mx-auto max-w-[1320px] px-4 py-2 sm:px-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-8">
              <AsciiPreview
                sourceFile={sourceFile}
                videoUrl={videoUrl}
                metadata={metadata}
                settings={conversionSettings}
                renderTargetFps={exportSettings.targetVideoFps}
                audioMode={exportSettings.audioMode}
                exportedArtifacts={artifacts}
                onLog={appendDiagnosticLog}
                onApplyPreviewProxy={(proxyUrl) => {
                  setVideoUrl((prev) => {
                    if (prev && prev !== proxyUrl) URL.revokeObjectURL(prev);
                    return proxyUrl;
                  });
                }}
                onApplyAdaptiveGrid={(cols, rows) =>
                  setConversionSettings((prev) => ({
                    ...prev,
                    autoColumns: false,
                    columns: cols,
                    rows,
                  }))
                }
              />
            </div>

            <div className="lg:col-span-4">
              <SettingsPanel
                metadata={metadata}
                conversion={conversionSettings}
                captions={captionSettings}
                exportConfig={exportSettings}
                disabled={isExporting}
                onChangeConversion={setConversionSettings}
                onChangeCaptions={setCaptionSettings}
                onChangeExport={setExportSettings}
              />
            </div>
          </div>
        </section>

        <DownloadManager
          hasVideo={Boolean(sourceFile && metadata)}
          metadata={metadata}
          capabilities={capabilities}
          isExporting={isExporting}
          progress={exportProgress}
          exportError={exportError}
          diagnosticLogs={diagnosticLogs}
          artifacts={artifacts}
          report={report}
          onStartExport={handleStartExport}
          onCancelExport={handleCancelExport}
          onClearLogs={handleClearLogs}
        />

        <CompatibilitySection capabilities={capabilities} />
      </main>

      <footer className="border-t border-[#1A1D28] bg-[#08090C] py-6">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-4 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            ASCII Motion Studio · Local WebCodecs &amp; Mediabunny Video-to-Caption Engine · MIT License
          </p>
          <div className="flex items-center gap-5">
            <a href="#workspace" className="hover:text-[#CBD5E1] transition-colors">
              Workspace
            </a>
            <a href="#exports" className="hover:text-[#CBD5E1] transition-colors">
              Exports
            </a>
            <a href="#architecture" className="hover:text-[#CBD5E1] transition-colors">
              YouTube Captions
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
