import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Film,
  Loader2,
  Play,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { VideoMetadata } from '../core/types';
import { formatBytes, formatDuration } from '../utils/format';

interface VideoUploaderProps {
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  metadata: VideoMetadata | null;
  isInspecting: boolean;
  isGeneratingSample: boolean;
  isExporting: boolean;
  errorMessage: string | null;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  onClearFile: () => void;
}

export const VideoUploader: React.FC<VideoUploaderProps> = ({
  fileInputRef,
  metadata,
  isInspecting,
  isGeneratingSample,
  isExporting,
  errorMessage,
  onFileSelected,
  onLoadSample,
  onClearFile,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <section id="top" className="mx-auto max-w-[1320px] px-4 pt-8 pb-6 sm:px-6">
      <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wider text-indigo-400">
            Client-Side Video to ASCII Caption Studio
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl [text-wrap:balance]">
            Convert video motion into synchronized ASCII caption tracks
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#94A3B8]">
            Process MP4, WebM, or MOV files directly in your browser. Preview live 30 FPS ASCII frames, export a black-screen video with preserved audio, and download synchronized WebVTT, SRT, and TTML subtitle files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            disabled={isInspecting || isGeneratingSample || isExporting}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#282E3E] bg-[#13161E] px-4 py-2 text-sm font-medium text-[#E2E8F0] transition-colors duration-150 hover:border-[#3B4259] hover:bg-[#191D28] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isGeneratingSample ? (
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 text-indigo-400" aria-hidden="true" />
            )}
            <span>{isGeneratingSample ? 'Synthesizing Sample...' : 'Load Sample Clip'}</span>
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,.mp4,.m4v,.webm,.mov,.mkv"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Choose video file"
      />

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/35 bg-red-950/30 p-4 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
          <div>
            <p className="font-medium text-red-100">Unable to load video</p>
            <p className="mt-0.5 text-red-300/90">{errorMessage}</p>
          </div>
        </div>
      )}

      {!metadata ? (
        <div
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className={`rounded-xl border border-dashed p-8 sm:p-12 text-center transition-colors duration-150 ${
            isDragging
              ? 'border-indigo-400 bg-indigo-950/25'
              : 'border-[#282E3E] bg-[#101218] hover:border-[#394158]'
          }`}
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#252B3B] bg-[#161923] text-indigo-400">
            {isInspecting || isGeneratingSample ? (
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <h2 className="mt-4 text-lg font-semibold text-[#F8FAFC]">
            {isInspecting
              ? 'Inspecting container tracks and codecs...'
              : isGeneratingSample
                ? 'Generating 4-second sample MP4 with audio...'
                : 'Drop an MP4, WebM, or MOV video here'}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#94A3B8]">
            Files remain strictly on your device. Recommended duration for rapid caption export on mobile devices is under 3 minutes.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isInspecting || isGeneratingSample}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              <Film className="h-4 w-4" aria-hidden="true" />
              <span>Select Video File</span>
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              disabled={isInspecting || isGeneratingSample}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#2B3144] bg-[#151822] px-5 py-2.5 text-sm font-medium text-[#E2E8F0] transition-colors duration-150 hover:bg-[#1C202E] disabled:opacity-50 cursor-pointer"
            >
              <Play className="h-4 w-4 text-indigo-400" aria-hidden="true" />
              <span>Try Built-in Sample</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className={`rounded-xl border p-4 sm:p-5 transition-colors duration-150 ${
            isDragging
              ? 'border-indigo-400 bg-indigo-950/20'
              : 'border-[#202430] bg-[#101218]'
          }`}
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <Film className="h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
                <h2 className="truncate text-base font-semibold text-[#F8FAFC]">
                  {metadata.fileName}
                </h2>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums text-[#94A3B8]">
                <span>{formatBytes(metadata.fileSize)}</span>
                <span aria-hidden="true">·</span>
                <span>{formatDuration(metadata.duration)}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {metadata.width}×{metadata.height}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {metadata.estimatedFps ? `${metadata.estimatedFps} FPS` : 'FPS auto'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{metadata.containerName}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B]">
                <span>
                  Video: {metadata.videoCodec ? metadata.videoCodec.toUpperCase() : 'Browser Native'} (
                  {metadata.canDecodeVideoWithWebCodecs ? 'WebCodecs Decode' : 'HTMLVideo Fallback'})
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Audio:{' '}
                  {metadata.hasAudio
                    ? `${metadata.audioCodec ? metadata.audioCodec.toUpperCase() : 'Detected'}${
                        metadata.audioSampleRate ? ` ${Math.round(metadata.audioSampleRate / 1000)}kHz` : ''
                      }${metadata.audioChannels ? ` ${metadata.audioChannels}ch` : ''}`
                    : 'No audio track'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isExporting || isInspecting}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#282E3E] bg-[#161923] px-3.5 py-2 text-xs font-medium text-[#E2E8F0] transition-colors duration-150 hover:bg-[#1E2230] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Replace File</span>
              </button>
              <button
                type="button"
                onClick={onClearFile}
                disabled={isExporting || isInspecting}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#282E3E] bg-[#161923] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] transition-colors duration-150 hover:border-red-500/40 hover:text-red-300 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
