# Changelog

All notable changes to ASCII Motion Studio are documented in this file.

## [1.0.0] - 2026-12-08

### Added
- **Local Video Ingestion & Inspection:** MP4, WebM, and MOV parsing via `mediabunny` (`BlobSource`) with HTML5 `<video>` metadata fallback, file validation, replace/clear controls, and built-in 4-second synthetic sample generator with stereo audio.
- **ASCII Conversion Engine (`src/core/ascii-engine.ts`):** Pure TypeScript luminance, RGB/HEX quantization, 3×3 unsharp-mask edge sharpening, brightness/contrast/saturation/inversion, proportional monospace aspect ratio locking, and temporal anti-flicker luminance deadband.
- **Web Worker Offloading (`src/workers/frame-worker.ts`):** Non-blocking off-main-thread pixel-to-ASCII conversion with `OffscreenCanvas` downsampling and automatic main-thread fallback.
- **Real-Time 30 FPS Preview (`src/components/AsciiPreview.tsx`):** High-DPI canvas preview with side-by-side source compare, frame-by-frame stepping, timeline scrubbing, fullscreen expansion, and honest requested-vs-actual FPS measurement.
- **Black-Screen Video Exporter (`src/core/export-manager.ts`):** 30 FPS pure `#000000` video export via Mediabunny `Conversion` + WebCodecs (`Mp4OutputFormat` / `WebMOutputFormat` fallback) and `MediaRecorder` backup, preserving original audio via packet copy or compatible transcode.
- **Synchronized Caption Track Generator (`src/core/caption-generator.ts`):** Independent cue-rate sampling (`1–30 cues/sec`), frame deduplication, and validated exports for `.ttml` (W3C TTML 1.0 with `tts:` color/monospace styles), `.vtt` (WebVTT with `STYLE` block), `.srt` (clean UTF-8 plain text), `.txt` sequence preview, and `processing-report.json`.
- **In-App Export Verification Player:** Plays exported `ascii-black-screen.*` video with synchronized `ascii-animation.vtt` cues directly inside the browser.
- **GitHub Pages CI/CD:** Relative Vite base (`./`) and `.github/workflows/deploy.yml` + `tests.yml`.
