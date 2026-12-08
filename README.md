<div align="center">

<img src="assets/repository-banner.svg" alt="ASCII Motion Studio Banner" width="100%" />

<br />
<br />

<img src="assets/logo.svg" alt="ASCII Motion Studio Logo" width="96" height="96" />

# ASCII Motion Studio

[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![WebCodecs](https://img.shields.io/badge/WebCodecs-Hardware_Pipeline-4F46E5?style=for-the-badge&logo=googlechrome&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](LICENSE)

<h3>
  A browser-native video-to-ASCII conversion studio built around WebCodecs frame processing, 30 FPS black-screen video export with preserved audio, and synchronized WebVTT, SRT, and TTML caption tracks.
</h3>

<p>
  <img src="https://img.shields.io/badge/100%25_Client_Side-Zero_Uploads-16A34A?style=flat-square" alt="100% Client Side" />
  <img src="https://img.shields.io/badge/GitHub_Pages-Static_Deploy-2563EB?style=flat-square&logo=githubpages&logoColor=white" alt="GitHub Pages Ready" />
  <img src="https://img.shields.io/badge/Zero_Trackers-Privacy_First-BE123C?style=flat-square" alt="Zero Trackers" />
  <img src="https://img.shields.io/badge/Subtitles-TTML_%C2%B7_VTT_%C2%B7_SRT-6366F1?style=flat-square" alt="TTML VTT SRT" />
  <img src="https://img.shields.io/badge/Unit_Tests-16_Passing_(node:test)-059669?style=flat-square" alt="16 Unit Tests" />
</p>

<p>
  <a href="#3-key-features">Key Features</a> •
  <a href="#4-screenshots">Screenshots</a> •
  <a href="#9-youtube-caption-architecture">YouTube Caption Architecture</a> •
  <a href="#15-installation">Installation</a> •
  <a href="#17-github-pages-deployment">GitHub Pages Deployment</a> •
  <a href="#20-project-structure">Project Structure</a>
</p>

</div>

---

<details>
<summary><strong>🔍 ASCII Motion Studio performs zero server uploads and has zero trackers — inspect how it runs locally</strong></summary>

- Every uploaded MP4, WebM, or MOV file is read locally through the browser's `File` and `BlobSource` APIs (`mediabunny`).
- Frame decoding, downsampling (`OffscreenCanvas`), luminance/RGB ASCII conversion (`src/workers/frame-worker.ts`), black-screen video synthesis, and subtitle generation execute entirely inside your browser tab.
- No telemetry scripts, analytics beacons, API keys, or backend servers are required—making the entire application deployable as a static GitHub Pages site.

</details>

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Introduction](#2-introduction)
3. [Key Features](#3-key-features)
4. [Screenshots](#4-screenshots)
5. [Application Preview](#5-application-preview)
6. [ASCII Conversion Examples](#6-ascii-conversion-examples)
7. [How It Works](#7-how-it-works)
8. [Video Processing Architecture](#8-video-processing-architecture)
9. [YouTube Caption Architecture](#9-youtube-caption-architecture)
10. [Supported Subtitle Formats](#10-supported-subtitle-formats)
11. [Supported Video Formats](#11-supported-video-formats)
12. [Performance](#12-performance)
13. [Browser Compatibility](#13-browser-compatibility)
14. [Android Compatibility](#14-android-compatibility)
15. [Installation](#15-installation)
16. [Local Development](#16-local-development)
17. [GitHub Pages Deployment](#17-github-pages-deployment)
18. [Usage Guide](#18-usage-guide)
19. [Configuration](#19-configuration)
20. [Project Structure](#20-project-structure)
21. [Technical Architecture](#21-technical-architecture)
22. [API and Browser Capabilities](#22-api-and-browser-capabilities)
23. [Privacy and Security](#23-privacy-and-security)
24. [Known Limitations](#24-known-limitations)
25. [Troubleshooting](#25-troubleshooting)
26. [Frequently Asked Questions](#26-frequently-asked-questions)
27. [Development Roadmap](#27-development-roadmap)
28. [Testing](#28-testing)
29. [Contributing](#29-contributing)
30. [License](#30-license)
31. [Credits](#31-credits)
32. [Changelog](#32-changelog)

---

## 1. Project Overview

**ASCII Motion Studio** is a specialized browser-based media engineering tool that transforms ordinary videos into synchronized animated ASCII art—and exports the two core deliverables required to experience ASCII art through standard video caption tracks:

1. **A pure black-screen video (`ascii-black-screen.mp4` or `.webm`)** targeting **30 FPS** that strips all original visual frames while **preserving the original audio track**.
2. **Synchronized timed caption files (`ascii-animation.ttml`, `ascii-animation.vtt`, `ascii-animation.srt`)** containing the frame-accurate ASCII character frames generated from the source video.

Rather than sending private media to a cloud transcoding cluster or requiring heavy desktop CLI binaries, ASCII Motion Studio executes container demuxing, WebCodecs hardware-accelerated decoding/encoding, Web Worker pixel-to-ASCII conversion, and XML/VTT/SRT subtitle serialization directly inside modern desktop and mobile browsers.

---

## 2. Introduction

Why export a black-screen video paired with an ASCII subtitle track?

Standard video platforms and HTML5 media players allow creators to upload timed closed-caption tracks alongside video files. When a viewer enables captions on a pure `#000000` black-screen video carrying the original soundtrack, the subtitle overlay itself becomes the visual canvas—animating character matrices in lockstep with the audio.

Building this legitimately requires honoring real platform engineering constraints:
- **YouTube Automatic Speech Recognition (ASR)** cannot read images or invent ASCII frames from audio; creators must upload an explicit timed subtitle file (`.ttml`, `.vtt`, or `.srt`) in YouTube Studio.
- **Subtitle formats differ drastically** in color and styling support (`.srt` strips CSS/HTML colors; `.ttml` preserves monospace hints and hex color spans on YouTube; `.vtt` supports full CSS `::cue` styling in HTML5 players).
- **Video frame rate and caption cue rate must be decoupled**: exporting a smooth **30 FPS** black-screen video does not force the caption track to emit 30 cues/second if the target platform (like YouTube) throttles cues above 10–15 Hz.

ASCII Motion Studio was architected around these exact technical realities.

---

## 3. Key Features

| Module | Capabilities |
| :--- | :--- |
| **Local Video Ingestion** | Drag-and-drop & file picker for MP4, WebM, and MOV; automatic track, codec, resolution, duration, and packet-rate inspection via `mediabunny`; built-in 4-second synthetic sample clip generator with stereo audio. |
| **ASCII Conversion Engine** | 5 curated character density ramps (`Standard`, `Dense`, `Minimal`, `High-Contrast`, `Unicode Blocks`) plus custom user ramps; RGB/HEX quantization, grayscale, indigo monochrome, and custom foreground color modes; brightness, contrast, saturation, 3×3 unsharp edge sharpening, inversion, aspect-locked grids, and anti-flicker temporal luminance deadband. |
| **Real-Time 30 FPS Preview** | High-DPI `<canvas>` renderer driven off-main-thread via Web Workers; Side-by-Side source comparison; play/pause, restart, timeline scrubber, `-1f`/`+1f` frame stepping, zoom scaling (`0.8×`, `1×`, `1.25×`), copy-frame-to-clipboard, fullscreen expansion, and honest requested-vs-actual FPS telemetry. |
| **Black-Screen Video Exporter** | Encodes a pure `#000000` video track targeting 30 FPS (`640×360` compact or source even dimensions) while copying compatible audio packets losslessly or transcoding when required (`MP4` with automatic `WebM` & `MediaRecorder` fallbacks). |
| **Synchronized Caption Generator** | Independent cue-rate selector (`1, 2, 5, 10, 15, 30 cues/sec`), consecutive identical-frame deduplication, run-length color grouping, and validated export to **TTML (`.ttml`)**, **WebVTT (`.vtt`)**, **SubRip (`.srt`)**, **ASCII Sequence (`.txt`)**, and **Processing Report (`.json`)**. |
| **In-Browser Export Verification** | Dedicated **Verify Export** mode plays the exported black-screen video file directly with its generated `.vtt` `<track>` overlaid in colored monospace typography so users can confirm audio + caption sync before uploading anywhere. |

---

## 4. Screenshots

All screenshots below are captured directly from the live running application in Chromium:

### Live ASCII Workspace & Real-Time Controls
<img src="assets/screenshots/workspace-preview.png" alt="ASCII Motion Studio Workspace Preview" width="100%" />

### Side-by-Side Source vs. ASCII Canvas Comparison
<img src="assets/screenshots/side-by-side.png" alt="Side-by-Side Source and ASCII Comparison" width="100%" />

### Exported Black-Screen Video + Colored WebVTT Verification Player
<img src="assets/screenshots/verify-export.png" alt="Verify Export Black Screen with Colored ASCII Captions" width="100%" />

### Download Manager & Validated Artifacts
<img src="assets/screenshots/export-manager.png" alt="Export Manager and Downloadable Deliverables" width="100%" />

### YouTube Caption Architecture & Local Device Diagnostics
<img src="assets/screenshots/architecture.png" alt="YouTube Caption Architecture and Device Capabilities" width="100%" />

<details>
<summary><strong>📱 Mobile Responsive Layout (390×844)</strong></summary>

<p align="center">
  <img src="assets/screenshots/mobile-studio.png" alt="Mobile Responsive Layout" width="360" />
</p>

</details>

---

## 5. Application Preview

Inside the studio, every workflow happens in a single cohesive workspace:
1. **Load a local video** (or click **Load Sample Clip** to synthesize a 4-second 30 FPS video with stereo audio locally).
2. **Inspect & tune** the character palette, grid density, color quantization, edge sharpness, and anti-flicker threshold while scrubbing or playing at up to 30 FPS.
3. **Export the bundle**—watch real stage-by-stage progress (`sampling` → `captions` → `black-video` → `finalizing`) with full cancellation support.
4. **Verify immediately** inside the **Verify Export** tab before downloading the individual video and subtitle tracks.

---

## 6. ASCII Conversion Examples

### Standard ASCII (` .,:;+*?%S#@`)
```text
              .:;+*?%S#@@@@@@@@#S%?*;:.
           .:+*S@@@@@@@@@@@@@@@@@@@@@@S*+:.
         :+?%@@@@@#S%?****++****?%S#@@@@@%?+:
        .*S@@@@%*;:.              .:;*%@@@@S*.
        *#@@@S+.     ASCII MOTION     .+S@@@#*
        .*S@@@@%*;:.              .:;*%@@@@S*.
         :+?%@@@@@#S%?****++****?%S#@@@@@%?+:
           .:+*S@@@@@@@@@@@@@@@@@@@@@@S*+:.
              .:;+*?%S#@@@@@@@@#S%?*;:.
```

### Unicode Blocks (` ░▒▓█`)
```text
              ░░▒▒▓▓████████████▓▓▒▒░░
           ░▒▓████████████████████████▓▒░
         ▒▓█████▓▓▒▒░░        ░░▒▒▓▓█████▓▒
        ▓████▓▒░                    ░▒▓████▓
        ████▓░      ASCII MOTION      ░▓████
        ▓████▓▒░                    ░▒▓████▓
         ▒▓█████▓▓▒▒░░        ░░▒▒▓▓█████▓▒
           ░▒▓████████████████████████▓▒░
              ░░▒▒▓▓████████████▓▓▒▒░░
```

---

## 7. How It Works

```mermaid
flowchart LR
    A[Source Video File\nMP4 / WebM / MOV] --> B[Mediabunny Inspector\nMetadata & Codecs]
    B --> C[Frame Sampler\nWebCodecs CanvasSink / HTMLVideo]
    C --> D[OffscreenCanvas\nGrid Resize cols x rows]
    D --> E[Web Worker\nRGB + Luminance + 3x3 Sharpen]
    E --> F[Live 30 FPS ASCII Canvas]
    E --> G[Caption Generator\nTTML · WebVTT · SRT · TXT]
    A --> H[Black-Screen Conversion\n30 FPS #000000 + Original Audio]
    G --> I[Download Manager & Verification Player]
    H --> I
```

---

## 8. Video Processing Architecture

Unlike heavy WebAssembly ports (`ffmpeg.wasm`) that require downloading 25+ MB payloads and configuring `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` HTTP headers (which static GitHub Pages does not support), ASCII Motion Studio uses:

- **[Mediabunny](https://mediabunny.dev/)**: A zero-dependency pure TypeScript container demuxer/muxer supporting MP4, MOV, and WebM via `BlobSource` streaming.
- **WebCodecs API (`VideoDecoder`, `VideoEncoder`, `AudioEncoder`)**: Hardware-accelerated, non-realtime frame extraction and black-screen video encoding.
- **OffscreenCanvas + Web Workers**: Downscales video frames directly to the target ASCII grid dimensions (typically `56×22`, ~4.9 KB of RGBA pixels) before transferring buffers to `src/workers/frame-worker.ts`.
- **Graceful Fallbacks**: Automatically falls back to `HTMLVideoElement` frame seeking when WebCodecs cannot decode a legacy codec, and falls back from `MP4` → `WebM` → `MediaRecorder` if the browser lacks H.264/AAC WebCodecs encoding.

### Export Pipeline Diagram

```mermaid
sequenceDiagram
    participant UI as Studio UI
    participant S as Frame Sampler (WebCodecs / Video)
    participant W as Frame Worker (ASCII Engine)
    participant C as Caption Serializer
    participant M as Mediabunny Conversion

    UI->>S: Start Export (cueRateFps, 30 FPS video)
    loop For each cue timestamp
        S->>W: Transfer downscaled RGBA buffer
        W-->>UI: Return AsciiFrame + RLE colorRuns
    end
    UI->>C: Build TTML, WebVTT, SRT, TXT
    UI->>M: Convert source to #000000 @ 30 FPS + Copy/Transcode Audio
    M-->>UI: Finalized MP4 / WebM ArrayBuffer
    UI->>UI: Validate byte sizes & emit processing-report.json
```

---

## 9. YouTube Caption Architecture

Understanding the four distinct captioning mechanisms is critical to avoiding false expectations:

1. **YouTube Automatic Captions (ASR):** Driven strictly by machine-learning speech recognition over the audio track. **Cannot** convert visual shapes or black-screen audio into ASCII art.
2. **Manually Uploaded Caption Tracks (`.ttml`, `.vtt`, `.srt`):** The **only** officially supported mechanism on YouTube for displaying pre-computed timed ASCII frames over a black-screen video.
3. **Device-Level Live Captions (Android / Chrome / iOS):** OS/browser speech-to-text accessibility overlays that ignore uploaded subtitle tracks.
4. **In-App HTML5 / Canvas Player:** Full 30 FPS RGB ASCII preview and synchronized WebVTT `<track>` playback inside ASCII Motion Studio.

### Uploading to YouTube Studio (Step-by-Step)
1. Upload `ascii-black-screen.mp4` (or `.webm`) as your video in YouTube Studio.
2. Open **Subtitles** for the video and click **Add Language** → **Upload file** → **With timing**.
3. Select `ascii-animation.ttml` (recommended for monospace & color hints) or `ascii-animation.srt` / `ascii-animation.vtt`.
4. Recommended cue rate for YouTube Studio ingestion is **5–10 cues/sec** (`100–200 ms` per frame). Higher rates (`15–30 cues/sec`) work reliably in our local HTML5 Verification Player, but YouTube's subtitle normalizer may coalesce or drop cues shorter than ~100 ms.

---

## 10. Supported Subtitle Formats

| Format | Extension | Unicode (`░▒▓█`) | Multi-Line | Color Styling | Monospace Hint | YouTube Behavior |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **TTML / DFXP** | `.ttml` | Yes (UTF-8 XML) | Yes (`<br/>`) | Yes (`<style tts:color>`) | Yes (`tts:fontFamily="monospace"`) | **Best YouTube styling support** (viewer player overrides still apply). |
| **WebVTT** | `.vtt` | Yes (UTF-8) | Yes | Yes (`STYLE ::cue` + `<c.cHEX>`) | Yes (`::cue` CSS) | Full color & 30 FPS in HTML5 players; partial styling on YouTube. |
| **SubRip** | `.srt` | Yes (UTF-8) | Yes | **No** (intentionally plain text) | No | Universal compatibility; YouTube strips HTML/CSS tags from `.srt`. |
| **Text Storyboard** | `.txt` | Yes (UTF-8) | Yes | No | N/A | Reference frame dump (not a timed subtitle track). |

---

## 11. Supported Video Formats

| Format | Input Upload | Black-Screen Export | Notes |
| :--- | :---: | :---: | :--- |
| **MP4** (`.mp4`, `.m4v`) | Yes | Primary Target | H.264 + AAC via WebCodecs when supported by the host browser. |
| **WebM** (`.webm`) | Yes | Supported / Auto-Fallback | VP9/VP8 + Opus; used automatically if browser lacks H.264/AAC WebCodecs encoding. |
| **QuickTime** (`.mov`) | Browser-dependent | N/A (exports MP4/WebM) | Supported when the browser/Mediabunny can decode the inner H.264/AAC/HEVC tracks. |

---

## 12. Performance

- **Target vs. Actual FPS Integrity:** `PerformanceManager` tracks real frame-render timestamps over a rolling 1.5-second window and compares against the requested `30 FPS` target. If hardware falls below 72% of target FPS, the studio surfaces an adaptive warning with a one-click grid reduction action—never falsely reporting `30 FPS`.
- **Anti-Flicker Temporal Deadband:** Suppresses character oscillation caused by subtle H.264/VP9 compression noise between consecutive frames (`antiFlickerThreshold`).
- **Low Memory Footprint:** Downscales frames to the ASCII grid size (`~56×22` pixels) *before* reading `ImageData`, keeping pixel buffers under ~10 KB per frame rather than buffering full 1080p bitmaps.

---

## 13. Browser Compatibility

| Browser | Live ASCII Preview | Black-Screen Export | Audio Preservation |
| :--- | :---: | :---: | :---: |
| **Chrome / Edge (Desktop 94+)** | Full (WebCodecs + Worker) | Full (MP4 or WebM) | Packet copy / AAC or Opus transcode |
| **Android Chrome (100+)** | Full (Adaptive Grid) | Full (Even-aligned dims) | Supported via WebCodecs / fallback |
| **Safari / iOS Safari (16.4+)** | Full | MP4 (H.264 + AAC) | Supported on H.264/AAC hardware |
| **Firefox (Desktop 130+)** | Full (HTMLVideo / WebCodecs) | WebM (VP8/VP9 + MediaRecorder) | Opus via WebM / MediaRecorder |

---

## 14. Android Compatibility

Mobile browsers impose stricter GPU encoder alignment and memory quotas:
- **Even-Dimension Alignment:** Output widths and heights are forced to even integers (`640×360` compact default or `makeEven(source)`), preventing Android MediaCodec H.264 encoder rejections on odd dimensions.
- **44px Touch Targets & Zero Horizontal Overflow:** Verified at `390×844` mobile viewport width with responsive toolbar wrapping.
- **Duration Guidance:** For responsive mobile processing, keep input clips concise (under ~3 minutes) to remain within mobile tab memory budgets.

---

## 15. Installation

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/ascii-motion-studio.git
cd ascii-motion-studio

# 2. Install dependencies
npm install
```

Requirements:
- **Node.js** `20+` or `22+`
- **npm** `10+`

---

## 16. Local Development

```bash
# Start the local Vite development server on port 3000
npm run dev

# Run TypeScript typechecking
npm run lint

# Run the unit test suite (node:test via tsx)
npm test

# Build static production assets into ./dist
npm run build

# Preview production build locally
npm run preview
```

---

## 17. GitHub Pages Deployment

ASCII Motion Studio is pre-configured for zero-backend static hosting on **GitHub Pages**:

1. `vite.config.ts` sets `base: './'` so all bundle chunks, Web Workers, CSS, and SVG assets resolve correctly under both `https://<user>.github.io/<repo>/` subpaths and custom root domains.
2. `.github/workflows/deploy.yml` builds and publishes `./dist` automatically on every push to `main`:

```mermaid
flowchart LR
    P[Push to main] --> A[GitHub Actions: npm ci]
    A --> B[Typecheck + Unit Tests]
    B --> C[vite build -> ./dist]
    C --> D[actions/upload-pages-artifact]
    D --> E[actions/deploy-pages]
    E --> F[Static Site Live on GitHub Pages]
```

**Repository Setup Steps:**
1. Open your GitHub repository → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Push to `main` (or trigger **Deploy ASCII Motion Studio to GitHub Pages** manually via `workflow_dispatch`).

---

## 18. Usage Guide

1. **Upload or Sample:** Drag and drop an MP4, WebM, or MOV file into the upload zone, or click **Load Sample Clip**.
2. **Tune ASCII Rendering:** Adjust palette preset, color mode, grid columns/rows, brightness, contrast, saturation, sharpness, and anti-flicker threshold while watching the live canvas preview.
3. **Configure Captions & Video Export:** Choose your target caption cue rate (`1–30 cues/sec`), color styling, and black-screen container (`MP4` or `WebM`) + audio preservation toggle.
4. **Export Bundle:** Click **Export Black Video & Captions**. Cancel anytime with **Cancel Processing**.
5. **Verify & Download:** Switch to **Verify Export** to preview the exported black-screen video with synchronized colored WebVTT captions and audio, then download any or all deliverables.

---

## 19. Configuration

Default engine parameters live in `src/core/types.ts`:
- `DEFAULT_CONVERSION_SETTINGS`: `standard` palette, `original-rgb` color mode, `56×22` aspect-locked grid, contrast `+15`, saturation `+10`, sharpness `15`, anti-flicker `4`, `30 FPS` preview target.
- `DEFAULT_CAPTION_SETTINGS`: `ttml` primary recommendation, `10 cues/sec`, `includeColors: true`, `includeStyleBlock: true`, `deduplicateIdenticalFrames: true`, `maxCueLines: 24`.
- `DEFAULT_EXPORT_SETTINGS`: `30 FPS` target video, `mp4` preferred container (with automatic `webm` fallback), `preserveAudio: true`, `compact-640x360` black frame resolution.

---

## 20. Project Structure

```text
ascii-motion-studio/
├── .github/
│   └── workflows/
│       ├── deploy.yml                     # GitHub Pages build & deploy workflow
│       └── tests.yml                      # CI typecheck, unit tests, and build
├── assets/
│   ├── logo.svg                           # Project icon mark
│   ├── repository-banner.svg              # Custom GitHub repository banner
│   ├── social-preview.svg                 # Repository OpenGraph social preview
│   └── screenshots/                       # Real browser captures of the app
├── public/
│   ├── favicon.svg
│   └── logo.svg
├── research/
│   ├── youtube-caption-research.md        # YouTube ASR vs uploaded tracks research
│   ├── video-processing-architecture.md   # WebCodecs, Mediabunny & memory architecture
│   └── browser-compatibility.md           # Desktop, Android & GitHub Pages matrix
├── src/
│   ├── components/
│   │   ├── AsciiPreview.tsx               # Live 30 FPS canvas + Verify Export player
│   │   ├── CompatibilitySection.tsx       # YouTube matrix & live device probes
│   │   ├── DownloadManager.tsx            # Progress bar, cancel & artifact downloads
│   │   ├── SettingsPanel.tsx              # ASCII, Caption & Export controls
│   │   ├── TopBar.tsx                     # 3-zone sticky navigation header
│   │   └── VideoUploader.tsx              # Drag-drop uploader, metadata & sample loader
│   ├── core/
│   │   ├── ascii-engine.ts                # Pure RGB/luminance/sharpness ASCII engine
│   │   ├── caption-generator.ts           # VTT, SRT, TTML, and TXT serializers
│   │   ├── export-manager.ts              # 30 FPS black-screen + audio + caption orchestrator
│   │   ├── frame-processor.ts             # OffscreenCanvas sampler + Worker bridge
│   │   ├── performance-manager.ts         # Real vs requested FPS tracker
│   │   ├── sample-generator.ts            # Local synthetic MP4/WebM + stereo audio clip
│   │   ├── types.ts                       # Shared domain types & defaults
│   │   └── video-inspector.ts             # Mediabunny + HTMLVideo metadata inspector
│   ├── utils/
│   │   ├── compatibility.ts               # Runtime WebCodecs & MediaRecorder probing
│   │   ├── format.ts                      # Byte, duration & timecode formatters
│   │   └── validation.ts                  # File & custom palette validators
│   ├── workers/
│   │   └── frame-worker.ts                # Dedicated Web Worker for ASCII conversion
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── tests/
│   ├── ascii-engine.test.ts               # Pure ASCII conversion unit tests
│   ├── caption-generator.test.ts          # VTT/SRT/TTML/TXT unit tests
│   └── validation-format.test.ts          # File validation & formatting tests
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── SECURITY.md
└── README.md
```

---

## 21. Technical Architecture

1. **Decoupled Pure Core (`src/core/ascii-engine.ts`, `src/core/caption-generator.ts`):** Zero DOM or browser globals, enabling deterministic Node unit testing and clean execution inside Web Workers.
2. **ASCII Rendering Pipeline:**
   - Source frame → downsampled to `columns × rows` via `OffscreenCanvas`.
   - Pixel-level brightness/contrast/saturation transform → Rec.709 luminance (`0.2126R + 0.7152G + 0.0722B`).
   - 3×3 unsharp-mask convolution on luminance buffer.
   - Temporal anti-flicker luminance deadband comparison against previous frame.
   - Character ramp mapping + 16-level or 64-level RGB quantization + per-row Run-Length Encoding (`colorRuns`).
3. **Caption Generation Pipeline:**
   - Independent cue-rate sampling (`1–30 cues/sec`) across video duration.
   - Optional consecutive identical-frame merging (`buildCompactCues`).
   - Parallel emission of `.ttml`, `.vtt`, `.srt`, `.txt`, and `processing-report.json`.

---

## 22. API and Browser Capabilities

At startup, `src/utils/compatibility.ts` executes live feature detection:
- `window.isSecureContext`
- `VideoDecoder`, `VideoEncoder`, `AudioDecoder`, `AudioEncoder`
- `VideoEncoder.isConfigSupported` for H.264 (`avc1.42001E`) and VP9 (`vp09.00.10.08`)
- `AudioEncoder.isConfigSupported` for AAC (`mp4a.40.2`) and Opus (`opus`)
- `OffscreenCanvas`, `Worker`, and `MediaRecorder.isTypeSupported(...)`

---

## 23. Privacy and Security

- **100% Local Processing:** Source videos never leave the browser.
- **No Unsanitized HTML Injection:** WebVTT color tags (`<c.cXXXXXX>`) in the verification player and XML entities in TTML are escaped and parsed into safe React elements rather than `dangerouslySetInnerHTML`.
- **Automatic Cleanup:** Object URLs (`URL.createObjectURL`) and WebCodecs frame handles are explicitly revoked and `.close()`d on clear, replace, cancel, or component unmount.

---

## 24. Known Limitations

1. **YouTube Player Subtitle Normalization:** YouTube does not guarantee frame-exact rendering for caption cue rates above ~10–15 cues/sec and allows viewer-side caption settings (font family, font size, background opacity) to override creator TTML styling.
2. **Firefox & Headless Linux H.264 Encoding:** When `VideoEncoder` lacks H.264/AAC encoding support on a given OS/browser build, the exporter automatically produces a YouTube-compatible WebM (VP9/VP8 + Opus) black-screen file instead of MP4.
3. **Long Video Memory Limits:** Very long high-bitrate videos (e.g., >30 minutes) may exceed browser `ArrayBuffer` limits during in-memory muxing; keeping source clips under a few minutes is recommended.

---

## 25. Troubleshooting

- **Export produces `.webm` instead of `.mp4`:** Your browser's WebCodecs `VideoEncoder` or `AudioEncoder` does not expose H.264/AAC in this environment. The exported `.webm` preserves audio and uploads directly to YouTube.
- **Preview FPS is below 30 FPS:** Your device CPU/software canvas is taking longer than 33 ms per frame. Lower **Columns** (e.g., from `80` to `48`), set **Edge Sharpness** to `0`, or click **Reduce Grid Automatically**.
- **Captions look misaligned on YouTube:** Ensure you uploaded `ascii-animation.ttml` (not `.srt`) and keep **Columns ≤ 56** so lines do not wrap on smaller viewports.

---

## 26. Frequently Asked Questions

<details>
<summary><strong>Can YouTube Automatic Captions generate ASCII art from my black-screen video?</strong></summary>

No. YouTube's automatic captions use speech recognition on spoken audio and can only transcribe speech or basic sound tags. You must upload the generated `.ttml`, `.vtt`, or `.srt` subtitle file manually in YouTube Studio.

</details>

<details>
<summary><strong>Why is the caption cue rate separate from the 30 FPS black-screen video rate?</strong></summary>

A 30 FPS video track ensures smooth container timing and reliable YouTube ingestion, while decoupling the subtitle cue rate (`1–30 cues/sec`) lets you choose `5–10 cues/sec` for reliable YouTube subtitle playback or `30 cues/sec` for local HTML5 players.

</details>

<details>
<summary><strong>Does the black-screen video strip my audio?</strong></summary>

No. When **Preserve Original Audio Track** is enabled, Mediabunny copies compatible compressed audio packets losslessly or transcodes them cleanly for the output container.

</details>

---

## 27. Development Roadmap

- [ ] Optional `FileSystemWritableFileStream` direct-to-disk streaming target for multi-hour desktop exports.
- [ ] Braille Unicode (`⠀-⣿`) 2×4 dot-matrix mode for doubled vertical/horizontal resolution inside compact caption grids.
- [ ] Optional ASS/SSA subtitle export profile for desktop media players (mpv / VLC).

---

## 28. Testing

Deterministic pure logic is verified via Node's built-in test runner (`node:test`):

```bash
npm test
```

Current automated unit test coverage (`16/16` passing):
- `tests/ascii-engine.test.ts` — RGB-to-HEX conversion, monospace aspect-ratio row calculation, luminance-to-character mapping, anti-flicker hysteresis, 3×3 unsharp sharpening, color adjustments, and RGB quantization.
- `tests/caption-generator.test.ts` — WebVTT/SRT millisecond formatting, consecutive frame deduplication, WebVTT `STYLE` + color cue serialization, SRT plain-text tag stripping + UTF-8 block preservation, TTML XML + `tts:color` styling, and plain-text preview formatting.
- `tests/validation-format.test.ts` — byte/duration/timecode formatting, empty/non-video rejection, MOV/MP4/WebM extension validation, and custom palette sanitization.

---

## 29. Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on pure core separation, memory cleanup, and pull request checks (`npm run lint`, `npm test`, `npm run build`).

---

## 30. License

Distributed under the **MIT License**. See [LICENSE](LICENSE) for full details.

---

## 31. Credits

- Built with [Mediabunny](https://mediabunny.dev/) for pure TypeScript browser MP4/WebM/MOV demuxing and WebCodecs muxing.
- Icons by [Lucide](https://lucide.dev/).
- Typography in [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) and [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono).

---

## 32. Changelog

See [CHANGELOG.md](CHANGELOG.md) for the complete version history.
