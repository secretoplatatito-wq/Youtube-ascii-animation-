import React, { useState } from 'react';
import { Sliders, Smartphone, Sparkles, Subtitles, Video } from 'lucide-react';
import {
  computeOptimalColumnConfig,
  computeProportionalRows,
  getPaletteCharAspect,
} from '../core/ascii-engine';
import { resolveSustainedRenderFps } from '../core/audio-anti-conflict';
import {
  ASCII_PALETTES,
  type AsciiColorMode,
  type AsciiConversionSettings,
  type AsciiPresetId,
  type AudioExportMode,
  type CaptionSettings,
  type ExportSettings,
  type SubtitleFormatId,
  type TargetVideoFpsMode,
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
    const charAspect = getPaletteCharAspect(conversion.preset, conversion.customPalette);
    const nextRows =
      conversion.lockAspectRatio && metadata
        ? computeProportionalRows(metadata.width, metadata.height, clampedCols, 48, charAspect)
        : conversion.rows;
    onChangeConversion({
      ...conversion,
      autoColumns: false,
      auto4kCaption: false,
      columns: clampedCols,
      rows: nextRows,
    });
  };

  const applyAuto4kPreset = () => {
    const srcW = metadata?.width || 3840;
    const srcH = metadata?.height || 2160;
    const optimal = computeOptimalColumnConfig(srcW, srcH, true, 0.52);
    const sustainedFps = resolveSustainedRenderFps('source', metadata?.estimatedFps ?? 30);

    onChangeConversion({
      ...conversion,
      preset: 'dense',
      colorMode: 'deep-truecolor',
      saturation: Math.max(conversion.saturation, 28),
      contrast: Math.max(conversion.contrast, 18),
      autoColumns: true,
      auto4kCaption: true,
      lockAspectRatio: true,
      columns: optimal.columns,
      rows: optimal.rows,
      targetPreviewFps: 30,
    });
    onChangeCaptions({
      ...captions,
      primaryFormat: 'ttml',
      cueRateFps: Math.max(30, captions.cueRateFps),
      includeColors: true,
      maxCueLines: Math.max(48, optimal.rows),
    });
    onChangeExport({
      ...exportConfig,
      blackResolutionMode: '4k-uhd',
      targetVideoFpsMode: exportConfig.targetVideoFpsMode === '24' ? 'source' : exportConfig.targetVideoFpsMode,
      targetVideoFps: Math.max(30, sustainedFps),
    });
    setAndroidPresetApplied(false);
  };

  const applyAndroidPreset = () => {
    // Block glyphs (░▒▓█) are ~0.90 wide vs tall in Android Roboto; 24 cols × ~12 rows avoids squished horizontal strips
    const targetCols = 24;
    const computedRows =
      conversion.lockAspectRatio && metadata
        ? computeProportionalRows(metadata.width, metadata.height, targetCols, 14, 0.9)
        : 12;
    const targetRows = Math.max(10, Math.min(14, computedRows));
    onChangeConversion({
      ...conversion,
      preset: 'custom',
      customPalette: '░▒▓█',
      colorMode: 'deep-truecolor',
      autoColumns: false,
      auto4kCaption: false,
      columns: targetCols,
      rows: targetRows,
    });
    onChangeCaptions({
      ...captions,
      primaryFormat: 'ttml',
      cueRateFps: 5,
      includeColors: true,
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
            {/* Auto 4K Caption Quick Mode */}
            <div className="rounded-lg border border-indigo-500/35 bg-indigo-950/20 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#F8FAFC]">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  <span>Auto 4K Caption Mode</span>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={applyAuto4kPreset}
                  className={`inline-flex min-h-[32px] items-center rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 ${
                    conversion.auto4kCaption
                      ? 'bg-indigo-600 text-white'
                      : 'border border-indigo-500/40 bg-[#131726] text-indigo-200 hover:bg-indigo-900/50'
                  }`}
                >
                  {conversion.auto4kCaption ? '4K Mode Active' : 'Enable Auto 4K'}
                </button>
              </div>
              <p className="text-xs text-[#94A3B8]">
                Auto-picks best column grid, enables Deep Rich 24-bit color, sets 4K UHD black video, and sustains 30+ FPS non-realtime render even if live preview slows down.
              </p>
            </div>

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
                onChange={(e) => {
                  const nextPreset = e.target.value as AsciiPresetId;
                  const charAspect = getPaletteCharAspect(nextPreset, conversion.customPalette);
                  const nextRows =
                    conversion.lockAspectRatio && metadata
                      ? computeProportionalRows(
                          metadata.width,
                          metadata.height,
                          conversion.columns,
                          48,
                          charAspect
                        )
                      : conversion.rows;
                  onChangeConversion({
                    ...conversion,
                    preset: nextPreset,
                    rows: nextRows,
                  });
                }}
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
                  onChange={(e) => {
                    const cleaned = sanitizeCustomPalette(e.target.value);
                    const charAspect = getPaletteCharAspect('custom', cleaned);
                    const nextRows =
                      conversion.lockAspectRatio && metadata
                        ? computeProportionalRows(
                            metadata.width,
                            metadata.height,
                            conversion.columns,
                            48,
                            charAspect
                          )
                        : conversion.rows;
                    onChangeConversion({
                      ...conversion,
                      customPalette: cleaned,
                      rows: nextRows,
                    });
                  }}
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
                  <option value="deep-truecolor">Deep Rich Color (24-bit)</option>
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="grid-cols-slider" className="text-xs font-medium text-[#CBD5E1]">
                  Columns:{' '}
                  <span className="font-mono tabular-nums text-indigo-300">
                    {conversion.columns}
                  </span>
                  {conversion.autoColumns && (
                    <span className="ml-1.5 text-[11px] font-mono text-emerald-300">(Auto)</span>
                  )}
                </label>

                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={conversion.autoColumns}
                      onChange={(e) => {
                        const autoCols = e.target.checked;
                        if (autoCols) {
                          const charAspect = getPaletteCharAspect(
                            conversion.preset,
                            conversion.customPalette
                          );
                          const opt = computeOptimalColumnConfig(
                            metadata?.width || 1280,
                            metadata?.height || 720,
                            conversion.auto4kCaption,
                            charAspect
                          );
                          onChangeConversion({
                            ...conversion,
                            autoColumns: true,
                            columns: opt.columns,
                            rows: opt.rows,
                          });
                        } else {
                          onChangeConversion({ ...conversion, autoColumns: false });
                        }
                      }}
                      className="rounded border-[#333A4E] bg-[#0B0D12]"
                    />
                    <span>Auto Best</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={conversion.lockAspectRatio}
                      onChange={(e) => {
                        const lock = e.target.checked;
                        const charAspect = getPaletteCharAspect(
                          conversion.preset,
                          conversion.customPalette
                        );
                        const rows =
                          lock && metadata
                            ? computeProportionalRows(
                                metadata.width,
                                metadata.height,
                                conversion.columns,
                                48,
                                charAspect
                              )
                            : conversion.rows;
                        onChangeConversion({ ...conversion, lockAspectRatio: lock, rows });
                      }}
                      className="rounded border-[#333A4E] bg-[#0B0D12]"
                    />
                    <span>Lock Aspect</span>
                  </label>
                </div>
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
                <option value="ttml">TTML (.ttml) — Inline Color &amp; Official YouTube Upload</option>
                <option value="ytt">YouTube YTT / SRV3 (.ytt) — Centered Full Color</option>
                <option value="vtt">WebVTT (.vtt) — HTML5 Player &amp; Web</option>
                <option value="srt">SubRip (.srt) — Plain Text Universal</option>
              </select>
              <p className="mt-1.5 text-xs text-[#64748B]">
                All four subtitle tracks (.ttml, .ytt, .vtt, .srt) plus .txt are generated simultaneously on export.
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
                <option value={5}>5 cues/sec (200 ms — balanced YouTube/Android)</option>
                <option value={10}>10 cues/sec (100 ms — standard motion)</option>
                <option value={15}>15 cues/sec (66 ms — high frequency)</option>
                <option value={30}>30 cues/sec (33 ms — sustained 30 FPS / 4K)</option>
                <option value={48}>48 cues/sec (21 ms — high-motion HTML5)</option>
                <option value={60}>60 cues/sec (16 ms — ultra-smooth HTML5)</option>
              </select>
              <p className="mt-1.5 text-xs text-[#94A3B8]">
                {captions.cueRateFps >= 30
                  ? 'Sustains 30+ FPS frame-by-frame cues in local HTML5/TTML playback. Note: YouTube uploads may coalesce >15 cues/sec.'
                  : captions.cueRateFps > 15
                    ? 'Advisory: YouTube normalizes rapid subtitle cues above ~10-15 cues/sec. 5-10 cues/sec is safest for YouTube uploads.'
                    : 'Independent of the 30+ FPS black-screen video stream. 5-10 cues/sec balances motion fluidity and subtitle parser stability.'}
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
                Sets 24 columns × 10-14 rows calibrated for square block glyphs (░▒▓█), 5 cues/sec, and Deep Color so Android YouTube does not squash the frame flat or collapse spaces into a pyramid.
              </p>
              {androidPresetApplied && (
                <p className="text-xs font-mono text-emerald-300">
                  Applied: 24 cols × {conversion.rows} rows · Solid Blocks (░▒▓█) · 5 cues/sec · Inline Color TTML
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
                Sustained Render Frame Rate
              </label>
              <select
                id="export-target-fps"
                disabled={disabled}
                value={exportConfig.targetVideoFpsMode}
                onChange={(e) => {
                  const mode = e.target.value as TargetVideoFpsMode;
                  onChangeExport({
                    ...exportConfig,
                    targetVideoFpsMode: mode,
                    targetVideoFps: resolveSustainedRenderFps(mode, metadata?.estimatedFps ?? null),
                  });
                }}
                className="mt-1.5 w-full rounded-lg border border-[#262B3B] bg-[#0B0D12] px-3 py-2 text-sm text-[#F1F5F9] focus:border-indigo-500 focus:outline-none"
              >
                <option value="source">
                  Default / Auto (Sustained ≥30 FPS — {resolveSustainedRenderFps('source', metadata?.estimatedFps ?? null)} FPS)
                </option>
                <option value="30">30 FPS (Sustained Standard)</option>
                <option value="48">48 FPS (High Motion)</option>
                <option value="60">60 FPS (Ultra Smooth)</option>
                <option value="24">24 FPS (Reduced Output Size)</option>
              </select>
              <p className="mt-1.5 text-xs text-[#64748B]">
                Export encodes offline frame-by-frame, sustaining full {exportConfig.targetVideoFps} FPS even if live preview drops frames.
              </p>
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
                    blackResolutionMode: e.target.value as 'compact-640x360' | 'source-even' | '4k-uhd',
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-[#262B3B] bg-[#0B0D12] px-3 py-2 text-sm text-[#F1F5F9] focus:border-indigo-500 focus:outline-none"
              >
                <option value="4k-uhd">4K UHD (3840×2160, Auto Fallback)</option>
                <option value="source-even">Match Source Even Dimensions</option>
                <option value="compact-640x360">640×360 Compact (Fast encode, low bandwidth)</option>
              </select>
            </div>

            <fieldset className="border-t border-[#1D212D] pt-4 space-y-2.5">
              <legend className="text-xs font-medium text-[#CBD5E1]">
                Music &amp; Audio Conflict Mode
              </legend>
              <div className="space-y-2">
                {[
                  {
                    id: 'with-sound' as AudioExportMode,
                    title: 'With Sound (Original Audio)',
                    desc: 'Preserves full continuous music & audio via lossless copy or transcode.',
                  },
                  {
                    id: 'anti-conflict' as AudioExportMode,
                    title: 'Anti-Conflict (Gated / Choppy-Safe)',
                    desc: 'Keeps audible music/sound with caption-synced micro-gating so audio stays choppy-safe and never fights rapid cues.',
                  },
                  {
                    id: 'no-sound' as AudioExportMode,
                    title: 'No Sound (Silent / Mute)',
                    desc: 'Removes music & audio completely so zero sound can conflict with captions or ASR.',
                  },
                ].map((opt) => {
                  const selected = exportConfig.audioMode === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'border-indigo-500/60 bg-indigo-950/30 text-[#F8FAFC]'
                          : 'border-[#222737] bg-[#0B0D12] text-[#CBD5E1] hover:border-[#30374C]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="audio-conflict-mode"
                        disabled={disabled}
                        checked={selected}
                        onChange={() =>
                          onChangeExport({
                            ...exportConfig,
                            audioMode: opt.id,
                            preserveAudio: opt.id !== 'no-sound',
                          })
                        }
                        className="mt-0.5 border-[#333A4E] bg-[#0B0D12]"
                      />
                      <span>
                        <span className="block font-medium">{opt.title}</span>
                        <span className="mt-0.5 block text-[#64748B]">{opt.desc}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>
        )}
      </div>
    </aside>
  );
};
