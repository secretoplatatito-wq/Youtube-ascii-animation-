import React, { useState } from 'react';
import { Sliders, Smartphone, Subtitles, Video } from 'lucide-react';
import { computeProportionalRows } from '../core/ascii-engine';
import {
  ASCII_PALETTES,
  type AsciiColorMode,
  type AsciiConversionSettings,
  type AsciiPresetId,
  type CaptionSettings,
  type ExportSettings,
  type SubtitleFormatId,
  type VideoMetadata,
} from '../core/types';
import { sanitizeCustomPalette } from '../utils/validation';

interface SettingsPanelProps {
  metadata: VideoMetadata | null;
  conversion: AsciiConversionSettings;
  captions: CaptionSettings;
  exportConfig: ExportSettings;
  disabled: boolean;
  onChangeConversion: (next: AsciiConversionSettings) => void;
  onChangeCaptions: (next: CaptionSettings) => void;
  onChangeExport: (next: ExportSettings) => void;
}

type SettingsTab = 'ascii' | 'captions' | 'export';

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  metadata,
  conversion,
  captions,
  exportConfig,
  disabled,
  onChangeConversion,
  onChangeCaptions,
  onChangeExport,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('ascii');
  const [androidPresetApplied, setAndroidPresetApplied] = useState(false);

  const updateColumns = (cols: number) => {
    const clampedCols = Math.max(20, Math.min(120, cols));
    const nextRows =
      conversion.lockAspectRatio && metadata
        ? computeProportionalRows(metadata.width, metadata.height, clampedCols)
        : conversion.rows;
    onChangeConversion({ ...conversion, columns: clampedCols, rows: nextRows });
  };

  const applyAndroidPreset = () => {
    const targetCols = 28;
    const computedRows =
      conversion.lockAspectRatio && metadata
        ? computeProportionalRows(metadata.width, metadata.height, targetCols)
        : 12;
    const targetRows = Math.max(8, Math.min(14, computedRows));
    onChangeConversion({
      ...conversion,
      preset: 'custom',
      customPalette: '░▒▓█',
      columns: targetCols,
      rows: targetRows,
    });
    onChangeCaptions({
      ...captions,
      primaryFormat: 'ttml',
      cueRateFps: 5,
      maxCueLines: 14,
    });
    setAndroidPresetApplied(true);
  };

  return (
    <aside
      id="settings"
      className="rounded-xl border border-[#202430] bg-[#101218] overflow-hidden"
    >
      {/* Segmented Settings Tabs */}
      <div className="grid grid-cols-3 border-b border-[#1D212D] bg-[#13161E] p-1 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('ascii')}
          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
            activeTab === 'ascii'
              ? 'bg-[#1F2433] text-[#F8FAFC]'
              : 'text-[#94A3B8] hover:text-[#E2E8F0]'
          }`}
        >
          <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
          <span>ASCII Engine</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('captions')}
          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
            activeTab === 'captions'
              ? 'bg-[#1F2433] text-[#F8FAFC]'
              : 'text-[#94A3B8] hover:text-[#E2E8F0]'
          }`}
        >
          <Subtitles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Captions</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('export')}
          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
            activeTab === 'export'
              ? 'bg-[#1F2433] text-[#F8FAFC]'
              : 'text-[#94A3B8] hover:text-[#E2E8F0]'
          }`}
        >
          <Video className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Video Export</span>
        </button>
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        {activeTab === 'ascii' && (
          <>
            <div>
              <label
                htmlFor="ascii-preset-select"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                Character Density Palette
              </label>
              <select
                id="ascii-preset-select"
                disabled={disabled}
                value={conversion.preset}
                onChange={(e) =>
                  onChangeConversion({
                    ...conversion,
                    preset: e.target.value as AsciiPresetId,
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-[#262B3B] bg-[#0B0D12] px-3 py-2 text-sm text-[#F1F5F9] focus:border-indigo-500 focus:outline-none"
              >
                {Object.entries(ASCII_PALETTES).map(([id, info]) => (
                  <option key={id} value={id}>
                    {info.label}
                  </option>
                ))}
                <option value="custom">Custom Character Ramp</option>
              </select>
              <p className="mt-1.5 text-xs text-[#64748B]">
                {conversion.preset === 'custom'
                  ? 'Ordered from darkest (left) to brightest (right).'
                  : ASCII_PALETTES[conversion.preset].description}
              </p>
            </div>

            {conversion.preset === 'custom' && (
              <div>
                <label
                  htmlFor="custom-palette-input"
                  className="block text-xs font-medium text-[#CBD5E1]"
                >
                  Custom Ramp Characters
                </label>
                <input
                  id="custom-palette-input"
                  type="text"
                  disabled={disabled}
                  value={conversion.customPalette}
                  onChange={(e) =>
                    onChangeConversion({
                      ...conversion,
                      customPalette: sanitizeCustomPalette(e.target.value),
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#262B3B] bg-[#0B0D12] px-3 py-2 font-mono text-sm text-[#F1F5F9] focus:border-indigo-500 focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="color-mode-select"
                  className="block text-xs font-medium text-[#CBD5E1]"
                >
                  Color Mode
                </label>
                <select
                  id="color-mode-select"
                  disabled={disabled}
                  value={conversion.colorMode}
                  onChange={(e) =>
                    onChangeConversion({
                      ...conversion,
                      colorMode: e.target.value as AsciiColorMode,
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#262B3B] bg-[#0B0D12] px-3 py-2 text-sm text-[#F1F5F9] focus:border-indigo-500 focus:outline-none"
                >
                  <option value="original-rgb">Original Pixel RGB</option>
                  <option value="ansi-quantized">Compact Color (64-step)</option>
                  <option value="grayscale">Grayscale Luminance</option>
                  <option value="monochrome">Indigo Monochrome</option>
                  <option value="custom-foreground">Custom Tint Color</option>
                </select>
              </div>

              {conversion.colorMode === 'custom-foreground' && (
                <div>
                  <label
                    htmlFor="custom-fg-color"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Foreground Hex
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      id="custom-fg-color"
                      type="color"
                      disabled={disabled}
                      value={conversion.monochromeColor}
                      onChange={(e) =>
                        onChangeConversion({
                          ...conversion,
                          monochromeColor: e.target.value.toUpperCase(),
                        })
                      }
                      className="h-9 w-11 rounded border border-[#262B3B] bg-[#0B0D12] p-0.5 cursor-pointer"
                    />
                    <span className="font-mono text-xs text-[#CBD5E1]">
                      {conversion.monochromeColor}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Grid Dimensions */}
            <div className="space-y-3 border-t border-[#1D212D] pt-4">
              <div className="flex items-center justify-between">
                <label htmlFor="grid-cols-slider" className="text-xs font-medium text-[#CBD5E1]">
                  Columns: <span className="font-mono tabular-nums text-indigo-300">{conversion.columns}</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-[#94A3B8] cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={conversion.lockAspectRatio}
                    onChange={(e) => {
                      const lock = e.target.checked;
                      const rows =
                        lock && metadata
                          ? computeProportionalRows(metadata.width, metadata.height, conversion.columns)
                          : conversion.rows;
                      onChangeConversion({ ...conversion, lockAspectRatio: lock, rows });
                    }}
                    className="rounded border-[#333A4E] bg-[#0B0D12]"
                  />
                  <span>Lock Aspect</span>
                </label>
              </div>
              <input
                id="grid-cols-slider"
                type="range"
                min={24}
                max={120}
                step={2}
                disabled={disabled}
                value={conversion.columns}
                onChange={(e) => updateColumns(Number(e.target.value))}
                className="w-full"
              />

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="grid-rows-slider" className="text-xs font-medium text-[#CBD5E1]">
                    Rows: <span className="font-mono tabular-nums text-indigo-300">{conversion.rows}</span>
                  </label>
                  <span className="text-xs text-[#64748B]">
                    {conversion.columns * conversion.rows} chars/frame
                  </span>
                </div>
                <input
                  id="grid-rows-slider"
                  type="range"
                  min={8}
                  max={48}
                  step={1}
                  disabled={disabled || conversion.lockAspectRatio}
                  value={conversion.rows}
                  onChange={(e) =>
                    onChangeConversion({ ...conversion, rows: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full disabled:opacity-40"
                />
              </div>
            </div>

            {/* Tone & Anti-Flicker Controls */}
            <div className="space-y-3 border-t border-[#1D212D] pt-4">
              {[
                { key: 'brightness', label: 'Brightness', min: -60, max: 60 },
                { key: 'contrast', label: 'Contrast', min: -60, max: 80 },
                { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
                { key: 'sharpness', label: 'Edge Sharpness', min: 0, max: 100 },
                { key: 'antiFlickerThreshold', label: 'Anti-Flicker Deadband', min: 0, max: 24 },
              ].map((ctrl) => {
                const val = conversion[ctrl.key as keyof AsciiConversionSettings] as number;
                return (
                  <div key={ctrl.key}>
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor={`slider-${ctrl.key}`} className="text-[#CBD5E1]">
                        {ctrl.label}
                      </label>
                      <span className="font-mono tabular-nums text-[#94A3B8]">{val}</span>
                    </div>
                    <input
                      id={`slider-${ctrl.key}`}
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={1}
                      disabled={disabled}
                      value={val}
                      onChange={(e) =>
                        onChangeConversion({
                          ...conversion,
                          [ctrl.key]: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full"
                    />
                  </div>
                );
              })}

              <label className="flex items-center justify-between pt-1 text-xs text-[#CBD5E1] cursor-pointer">
                <span>Invert Luminance Ramp</span>
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={conversion.invert}
                  onChange={(e) =>
                    onChangeConversion({ ...conversion, invert: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-[#333A4E] bg-[#0B0D12]"
                />
              </label>
            </div>
          </>
        )}

        {activeTab === 'captions' && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="primary-subtitle-format"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                Recommended Target Subtitle Format
              </label>
              <select
                id="primary-subtitle-format"
                disabled={disabled}
                value={captions.primaryFormat}
                onChange={(e) =>
                  onChangeCaptions({
                    ...captions,
                    primaryFormat: e.target.value as SubtitleFormatId,
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-[#262B3B] bg-[#0B0D12] px-3 py-2 text-sm text-[#F1F5F9] focus:border-indigo-500 focus:outline-none"
              >
                <option value="ttml">TTML (.ttml) — YouTube Color &amp; Monospace</option>
                <option value="vtt">WebVTT (.vtt) — HTML5 Player &amp; Web</option>
                <option value="srt">SubRip (.srt) — Plain Text Universal</option>
              </select>
              <p className="mt-1.5 text-xs text-[#64748B]">
                All three subtitle tracks (.ttml, .vtt, .srt) plus .txt are generated simultaneously on export.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="caption-cue-rate"
                  className="text-xs font-medium text-[#CBD5E1]"
                >
                  Caption Cue Update Rate
                </label>
                <span className="font-mono text-xs tabular-nums text-indigo-300">
                  {captions.cueRateFps} cues/sec
                </span>
              </div>
              <select
                id="caption-cue-rate"
                disabled={disabled}
                value={captions.cueRateFps}
                onChange={(e) =>
                  onChangeCaptions({ ...captions, cueRateFps: Number(e.target.value) })
                }
                className="mt-1.5 w-full rounded-lg border border-[#262B3B] bg-[#0B0D12] px-3 py-2 text-sm text-[#F1F5F9] focus:border-indigo-500 focus:outline-none"
              >
                <option value={1}>1 cue/sec (Ultra-safe YouTube compatibility)</option>
                <option value={2}>2 cues/sec (500 ms per frame)</option>
                <option value={5}>5 cues/sec (200 ms — balanced motion)</option>
                <option value={10}>10 cues/sec (100 ms — recommended motion)</option>
                <option value={15}>15 cues/sec (66 ms — high frequency)</option>
                <option value={30}>30 cues/sec (33 ms — local HTML5 / experimental)</option>
              </select>
              <p className="mt-1.5 text-xs text-[#94A3B8]">
                {captions.cueRateFps > 15
                  ? 'Advisory: YouTube normalizes rapid subtitle cues above ~10-15 cues/sec and may drop intermediate frames. 5-10 cues/sec is safest for YouTube uploads; local HTML5 verification supports 30 cues/sec.'
                  : 'Independent of the 30 FPS black-screen video stream. 5-10 cues/sec balances motion fluidity and subtitle parser stability.'}
              </p>
            </div>

            <div className="rounded-lg border border-[#222737] bg-[#0B0D12] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#E2E8F0]">
                  <Smartphone className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  <span>YouTube Android Playback Preset</span>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={applyAndroidPreset}
                  className="inline-flex min-h-[32px] items-center rounded-md border border-indigo-500/40 bg-indigo-950/40 px-2.5 py-1 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-900/50 disabled:opacity-40 cursor-pointer"
                >
                  Apply Android Preset
                </button>
              </div>
              <p className="text-xs text-[#64748B]">
                Sets 28 columns, max 14 rows, 5 cues/sec, and space-free Solid Blocks (░▒▓█) so Android YouTube cannot collapse spaces into a pyramid or wrap lines in portrait.
              </p>
              {androidPresetApplied && (
                <p className="text-xs font-mono text-emerald-300">
                  Applied: 28 cols · Solid Blocks (░▒▓█) · 5 cues/sec · TTML
                </p>
              )}
            </div>

            <div className="space-y-3 border-t border-[#1D212D] pt-4">
              <label className="flex items-center justify-between text-xs text-[#CBD5E1] cursor-pointer">
                <span>Include Color Styling (TTML &amp; WebVTT)</span>
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={captions.includeColors}
                  onChange={(e) =>
                    onChangeCaptions({ ...captions, includeColors: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-[#333A4E] bg-[#0B0D12]"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-[#CBD5E1] cursor-pointer">
                <span>Embed WebVTT STYLE Monospace Block</span>
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={captions.includeStyleBlock}
                  onChange={(e) =>
                    onChangeCaptions({ ...captions, includeStyleBlock: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-[#333A4E] bg-[#0B0D12]"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-[#CBD5E1] cursor-pointer">
                <span>Merge Identical Consecutive Frames</span>
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={captions.deduplicateIdenticalFrames}
                  onChange={(e) =>
                    onChangeCaptions({
                      ...captions,
                      deduplicateIdenticalFrames: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-[#333A4E] bg-[#0B0D12]"
                />
              </label>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="max-cue-lines" className="text-[#CBD5E1]">
                    Max Lines Per Cue
                  </label>
                  <span className="font-mono tabular-nums text-[#94A3B8]">
                    {captions.maxCueLines}
                  </span>
                </div>
                <input
                  id="max-cue-lines"
                  type="range"
                  min={8}
                  max={48}
                  step={1}
                  disabled={disabled}
                  value={captions.maxCueLines}
                  onChange={(e) =>
                    onChangeCaptions({ ...captions, maxCueLines: Number(e.target.value) })
                  }
                  className="mt-1 w-full"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'export' && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="export-container-format"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                Black-Screen Video Container
              </label>
              <select
                id="export-container-format"
                disabled={disabled}
                value={exportConfig.containerFormat}
                onChange={(e) =>
                  onChangeExport({
                    ...exportConfig,
                    containerFormat: e.target.value as 'mp4' | 'webm',
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-[#262B3B] bg-[#0B0D12] px-3 py-2 text-sm text-[#F1F5F9] focus:border-indigo-500 focus:outline-none"
              >
                <option value="mp4">MP4 (H.264 + AAC, WebM fallback if unsupported)</option>
                <option value="webm">WebM (VP9/VP8 + Opus)</option>
              </select>
              <p className="mt-1.5 text-xs text-[#64748B]">
                Generates a pure #000000 black video stream at the target frame rate with the original duration.
              </p>
            </div>

            <div>
              <label
                htmlFor="export-target-fps"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                Target Black-Screen Frame Rate
              </label>
              <select
                id="export-target-fps"
                disabled={disabled}
                value={exportConfig.targetVideoFps}
                onChange={(e) =>
                  onChangeExport({
                    ...exportConfig,
                    targetVideoFps: Number(e.target.value),
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-[#262B3B] bg-[#0B0D12] px-3 py-2 text-sm text-[#F1F5F9] focus:border-indigo-500 focus:outline-none"
              >
                <option value={30}>30 FPS (Standard Target)</option>
                <option value={24}>24 FPS (Reduced Output Size)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="black-res-mode"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                Black Video Dimensions
              </label>
              <select
                id="black-res-mode"
                disabled={disabled}
                value={exportConfig.blackResolutionMode}
                onChange={(e) =>
                  onChangeExport({
                    ...exportConfig,
                    blackResolutionMode: e.target.value as 'compact-640x360' | 'source-even',
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-[#262B3B] bg-[#0B0D12] px-3 py-2 text-sm text-[#F1F5F9] focus:border-indigo-500 focus:outline-none"
              >
                <option value="compact-640x360">640×360 Compact (Fast encode, low bandwidth)</option>
                <option value="source-even">Match Source Even Dimensions</option>
              </select>
            </div>

            <div className="border-t border-[#1D212D] pt-4">
              <label className="flex items-center justify-between text-xs text-[#CBD5E1] cursor-pointer">
                <span>Preserve Original Audio Track</span>
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={exportConfig.preserveAudio}
                  onChange={(e) =>
                    onChangeExport({ ...exportConfig, preserveAudio: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-[#333A4E] bg-[#0B0D12]"
                />
              </label>
              <p className="mt-1.5 text-xs text-[#64748B]">
                Copies compatible audio packets losslessly or transcodes when required by the target container.
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
