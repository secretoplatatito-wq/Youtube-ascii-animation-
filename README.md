<div align="center">

<a href="https://secretoplatatito-wq.github.io/Youtube-ascii-animation-/">
  <img src="assets/repository-banner.svg" alt="ASCII Motion Studio Material 3 Expressive Banner" width="100%" />
</a>

<br />
<br />

<img src="assets/logo.svg" alt="ASCII Motion Studio Logo" width="96" height="96" />

# ASCII Motion Studio

<p>
  <a href="https://github.com/secretoplatatito-wq/Youtube-ascii-animation-/actions/workflows/deploy.yml">
    <img src="https://github.com/secretoplatatito-wq/Youtube-ascii-animation-/actions/workflows/deploy.yml/badge.svg" alt="Deploy to GitHub Pages" />
  </a>
  <a href="https://github.com/secretoplatatito-wq/Youtube-ascii-animation-/actions/workflows/tests.yml">
    <img src="https://github.com/secretoplatatito-wq/Youtube-ascii-animation-/actions/workflows/tests.yml/badge.svg" alt="CI Typecheck, Unit Tests & Build" />
  </a>
  <a href="https://github.com/secretoplatatito-wq/Youtube-ascii-animation-/actions/workflows/dynamic-readme.yml">
    <img src="https://github.com/secretoplatatito-wq/Youtube-ascii-animation-/actions/workflows/dynamic-readme.yml/badge.svg" alt="Dynamic README Sync" />
  </a>
  <a href="https://github.com/secretoplatatito-wq/Youtube-ascii-animation-/stargazers">
    <img src="https://img.shields.io/github/stars/secretoplatatito-wq/Youtube-ascii-animation-?style=flat-square&logo=github&color=6366F1" alt="GitHub Stars" />
  </a>
  <a href="https://github.com/secretoplatatito-wq/Youtube-ascii-animation-/network/members">
    <img src="https://img.shields.io/github/forks/secretoplatatito-wq/Youtube-ascii-animation-?style=flat-square&logo=github&color=84CC16" alt="GitHub Forks" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-8B5CF6?style=flat-square" alt="License MIT" />
  </a>
</p>

<h3>
  A browser-native video-to-ASCII engine built around WebCodecs frame processing,
  30 FPS pure black-screen video export with preserved audio, and synchronized TTML, WebVTT, and SRT caption tracks.
  <br />
  100% client-side. Zero uploads.
</h3>

<p>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TYPESCRIPT-7.0-434ECA?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7.0" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/REACT-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" /></a>
  <a href="https://vitejs.dev/"><img src="https://img.shields.io/badge/VITE-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8.3" /></a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API"><img src="https://img.shields.io/badge/WEBCODECS-HARDWARE_API-3C6B09?style=for-the-badge&logo=googlechrome&logoColor=white" alt="WebCodecs" /></a>
  <a href="https://mediabunny.dev/"><img src="https://img.shields.io/badge/MEDIABUNNY-MP4_&_WEBM-0E7490?style=for-the-badge" alt="Mediabunny" /></a>
  <a href="SECURITY.md"><img src="https://img.shields.io/badge/ZERO_TRACKERS-LOCAL_ONLY-9F1239?style=for-the-badge" alt="Zero Trackers" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/OPEN_SOURCE-MIT-0284C7?style=for-the-badge" alt="Open Source" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/VERSION-v1.0.0-4F46E5?style=for-the-badge&logo=github" alt="Version v1.0.0" />
  <a href="https://secretoplatatito-wq.github.io/Youtube-ascii-animation-/"><img src="https://img.shields.io/badge/LIVE_DEMO-GITHUB_PAGES-EC4899?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live Demo" /></a>
  <img src="https://img.shields.io/badge/TARGET-DESKTOP_·_ANDROID_·_YOUTUBE-10B981?style=for-the-badge" alt="Target Platforms" />
</p>

<h4>Core Architecture &amp; Inspiration</h4>

<p>
  <a href="#6-video-processing-architecture"><img src="https://img.shields.io/badge/WEBCODECS_CORE-1F2937?style=for-the-badge&logo=github" alt="WebCodecs Core" /></a>
  <a href="#7-youtube-caption-architecture"><img src="https://img.shields.io/badge/YOUTUBE_TTML_SPEC-EA580C?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube TTML Spec" /></a>
  <a href="#10-error--failure-log--diagnostics"><img src="https://img.shields.io/badge/ERROR_DIAGNOSTICS-0284C7?style=for-the-badge&logo=dependabot&logoColor=white" alt="Diagnostics" /></a>
  <a href="#2-live-project-telemetry--ascii-bonsai"><img src="https://img.shields.io/badge/DYNAMIC_README_SYNC-059669?style=for-the-badge&logo=githubactions&logoColor=white" alt="Dynamic README Sync" /></a>
</p>

<p>
  <strong>Made with ❤️ by <kbd>secretoplatatito-wq</kbd> / <kbd>Yuangames77</kbd></strong>
</p>

<p>
  <a href="#1-live-animated-preview">Animated Preview</a> •
  <a href="#2-live-project-telemetry--ascii-bonsai">Telemetry &amp; Bonsai</a> •
  <a href="#3-interactive-preset--format-explorer">Interactive Explorer</a> •
  <a href="#4-screenshots">Screenshots</a> •
  <a href="#7-youtube-caption-architecture">YouTube Captions</a> •
  <a href="#10-error--failure-log--diagnostics">Failure Logs</a> •
  <a href="#14-installation--github-pages-deployment">Deploy</a>
</p>

</div>

---

<details>
<summary><strong>🔍 ASCII Motion Studio does not have any trackers or server uploads — verify everything it runs!</strong></summary>

- **Zero Server Uploads:** Every MP4, WebM, or MOV file you drop into the studio is streamed locally through `File` and `mediabunny`'s `BlobSource` directly inside your browser tab.
- **Zero WASM/COOP Bloat:** No 25+ MB `ffmpeg.wasm` downloads and zero `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` server header requirements—making static GitHub Pages deployment work out of the box.
- **Decoupled Audio-Safe Muxing:** When exporting the `30 FPS` `#000000` black-screen video, `export-manager.ts` uses an independent `CanvasSource` video track paired with `Conversion({ video: { discard: true } })` (`composable: true`), preventing strict video decoder crashes from breaking audio preservation.
- **Full Failure Telemetry:** Any WebCodecs rejection, HEVC decode error, odd-dimension codec adjustment, or HTML5 fallback transition is captured live inside the built-in **Error & Failure Log** panel (`Copy`, `Save`, `Clear`).

</details>

---

## Table of Contents

1. [Live Animated Preview](#1-live-animated-preview)
2. [Live Project Telemetry & ASCII Bonsai](#2-live-project-telemetry--ascii-bonsai)
3. [Interactive Preset & Format Explorer](#3-interactive-preset--format-explorer)
4. [Screenshots](#4-screenshots)
5. [Key Studio Modules](#5-key-studio-modules)
6. [Video Processing Architecture](#6-video-processing-architecture)
7. [YouTube Caption Architecture](#7-youtube-caption-architecture)
8. [Supported Subtitle & Video Formats](#8-supported-subtitle--video-formats)
9. [Performance & Anti-Flicker Engine](#9-performance--anti-flicker-engine)
10. [Error & Failure Log & Diagnostics](#10-error--failure-log--diagnostics)
11. [Browser & Android Compatibility](#11-browser--android-compatibility)
12. [Project Structure](#12-project-structure)
13. [Configuration & Engine Defaults](#13-configuration--engine-defaults)
14. [Installation & GitHub Pages Deployment](#14-installation--github-pages-deployment)
15. [Automated Testing & Self-Updating README](#15-automated-testing--self-updating-readme)
16. [Troubleshooting & FAQ](#16-troubleshooting--faq)
17. [Roadmap, Contributing, License & Credits](#17-roadmap-contributing-license--credits)

---

## 1. Live Animated Preview

Watch how **ASCII Motion Studio** turns frames into colored ASCII subtitle cues overlaid onto a synchronized **30 FPS `#000000` black-screen video** while keeping the original soundtrack intact:

<p align="center">
  <img src="assets/ascii-demo-terminal.svg" alt="Animated 4-Frame ASCII Motion and Synchronized TTML Preview" width="100%" />
</p>

<p align="center">
  <img src="assets/pipeline-showcase.svg" alt="4-Stage Client-Side Media Pipeline" width="100%" />
</p>

### Why Black-Screen Video + Timed ASCII Captions?

Standard video platforms and HTML5 media players allow creators to upload timed closed-caption tracks alongside video files. When a viewer turns captions on over a pure `#000000` video carrying the original audio track, **the subtitle box becomes the display canvas**, animating frame-accurate character matrices in sync with music, dialogue, or sound effects.

Inside the studio, every workflow happens in one cohesive workspace:
1. **Load a local video** (MP4, WebM, MOV, or synthesize a local 4-second 30 FPS stereo sample clip with one click).
2. **Tune ASCII rendering** live at up to **30 FPS** with side-by-side comparison, timeline scrubbing, and `-1f`/`+1f` frame stepping.
3. **Export the synchronized bundle** (`ascii-black-screen.mp4`/`.webm` + `.ttml` + `.vtt` + `.srt` + `.txt` + `processing-report.json`) with live stage progress and cancel support.
4. **Verify immediately** inside **Verify Export** before uploading anything to YouTube Studio.

---

## 2. Live Project Telemetry & ASCII Bonsai

Inspired by dynamic README generators and procedural developer cards, this section is automatically refreshed by [`scripts/update-readme.mjs`](scripts/update-readme.mjs) and [`.github/workflows/dynamic-readme.yml`](.github/workflows/dynamic-readme.yml) directly from the live repository source files and unit test suites.

<p align="center">
  <img src="assets/project-metrics-card.svg" alt="Dynamic Repository Metrics & Test Integrity Card" width="100%" />
</p>

### Live Codebase Snapshot

<!-- DYNAMIC:STATS:START -->
| Metric | Live Value | Scope & Source |
| :--- | :---: | :--- |
| **Studio Version** | `v1.0.0` | `package.json` · GitHub Pages SPA |
| **TypeScript Modules** | `24 files` (`6,927 lines`) | `11` core · `7` UI · `1` worker · `3` utils |
| **Automated Unit Tests** | `31 tests` across `5 suites` | `node:test` via `tsx` (`npm test`) |
| **Curated ASCII Palettes** | `5 presets + custom` | Parsed live from `src/core/types.ts` |
| **Research & CI Automation** | `3 specs` · `3 workflows` | `research/*.md` + `.github/workflows/*.yml` |
| **Export Bundle Outputs** | `5 files` @ `30 FPS` | `.mp4/.webm`, `.ttml`, `.vtt`, `.srt`, `.txt`, `.json` |
<!-- DYNAMIC:STATS:END -->

### Procedural Codebase ASCII Bonsai

Every branch of the garden card below is seeded from real directory counts across `src/core/`, `src/components/`, `src/workers/`, `tests/`, and `research/`:

<p align="center">
  <img src="assets/ascii-motion-garden.svg" alt="Procedural ASCII Bonsai Tree Seeded From Repository Structure" width="100%" />
</p>

<details>
<summary><strong>🌱 Expand Inline ASCII Bonsai &amp; Telemetry Marker Automation Details</strong></summary>

```text
                 .  *  ░▒▓█▓▒░  +  .    *  ░▒▓█▓▒░
              ░▒▓██▓▒░  *  ░▒▓███▓▒░  +  ░▒▓███▓▒░
            ░▒▓█████▓▒░░▒▓██████▓▒░░▒▓█████▓▒░
             ░▒▓███▓▒░   \    |    /   ░▒▓███▓▒░
               ░▒▓▒░      \   |   /       ░▒▓▒░
                           \  |  /
                            \ | /
                             |||          <-- Pure Core (src/core)
                            /|||\
                  +-----------------------+
                  |   ASCII MOTION CORE   |
                  +-----------------------+
```

- **How it auto-updates:** Pushing changes to `src/**`, `tests/**`, or `scripts/**` triggers `.github/workflows/dynamic-readme.yml`, which executes `node scripts/update-readme.mjs`, updates the `<!-- DYNAMIC:STATS:START -->` and `<!-- DYNAMIC:PALETTES:START -->
| Preset ID | Display Label | Ramp Levels | Character Sequence | Recommended Use Case |
| :--- | :--- | :---: | :--- | :--- |
| `standard` | **Standard ASCII** | `12` | ` .,:;+*?%S#@` | Balanced 12-step ramp for crisp shapes across dark backgrounds. |
| `dense` | **Dense ASCII** | `70` | ` .'\`^",:;Il!i><~+_-?][}{1)(\|\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$` | 70-level gradient for smooth shading on detailed footage. |
| `minimal` | **Minimal ASCII** | `10` | ` .:-=+*#%@` | Compact 10-step ramp optimized for low-bitrate subtitle readability. |
| `high-contrast` | **High-Contrast** | `8` | `  .:*#%@` | Punchy dark-to-bright separation for silhouettes and high-motion clips. |
| `blocks` | **Unicode Blocks** | `5` | ` ░▒▓█` | Clean Unicode block shading (supported in UTF-8 VTT, SRT, and TTML). |
<!-- DYNAMIC:PALETTES:END -->

### Interactive Palette Visual Comparison

<details open>
<summary><strong>🎨 Compare Rendered Output Across Character Ramps</strong></summary>

#### Standard ASCII (` .,:;+*?%S#@`)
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

#### Unicode Blocks (` ░▒▓█`)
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

#### High-Contrast Silhouette (`  .:*#%@`)
```text
                ..::**##@@@@@@@@##**::..
            ..:**%@@@@@@@@@@@@@@@@@@@@%**:..
          .::*%@@@@@%#*::......::*#%@@@@@%*:.
         .:*#@@@@#*:                :*#@@@@#*:.
         :*%@@@#*.    ASCII MOTION    .*#@@@%*:
         .:*#@@@@#*:                :*#@@@@#*:.
          .::*%@@@@@%#*::......::*#%@@@@@%*:.
            ..:**%@@@@@@@@@@@@@@@@@@@@%**:..
                ..::**##@@@@@@@@##**::..
```

</details>

### Interactive Export Artifact Previewer

<details>
<summary><strong>📄 Inspect Real Generated Samples: TTML vs. WebVTT vs. SRT vs. JSON Report</strong></summary>

#### 1. YouTube TTML (`ascii-animation.ttml`) — Preserves Hex Colors & Monospace Hints
```xml
<?xml version="1.0" encoding="UTF-8"?>
<tt xmlns="http://www.w3.org/ns/ttml" xmlns:tts="http://www.w3.org/ns/ttml#styling" xml:lang="en">
  <head>
    <styling>
      <style xml:id="base" tts:fontFamily="monospace" tts:backgroundColor="#000000" tts:color="#E0E7FF" />
      <style xml:id="c6366F1" tts:color="#6366F1" />
    </styling>
  </head>
  <body>
    <div>
      <p begin="00:00:01.000" end="00:00:01.100" style="base">
        <span style="c6366F1">..::;;++**??%%SS##@@</span><br/>
      </p>
    </div>
  </body>
</tt>
```

#### 2. HTML5 WebVTT (`ascii-animation.vtt`) — Used by In-App `Verify Export`
```vtt
WEBVTT

STYLE
::cue {
  font-family: "JetBrains Mono", monospace;
  background-color: rgba(0, 0, 0, 0.92);
}
::cue(.c6366F1) { color: #6366F1; }

00:00:01.000 --> 00:00:01.100
<c.c6366F1>..::;;++**??%%SS##@@</c>
```

#### 3. Universal SubRip (`ascii-animation.srt`) — Plain UTF-8 Safe
```srt
1
00:00:01,000 --> 00:00:01,100
..::;;++**??%%SS##@@
```

</details>

---

## 4. Screenshots

All screenshots below are real browser captures of the running **ASCII Motion Studio** workspace:

### Live ASCII Workspace & Real-Time Controls
<img src="assets/screenshots/workspace-preview.png" alt="ASCII Motion Studio Workspace Preview" width="100%" />

### Side-by-Side Source vs. ASCII Canvas Comparison
<img src="assets/screenshots/side-by-side.png" alt="Side-by-Side Source and ASCII Comparison" width="100%" />

### Exported Black-Screen Video + Colored WebVTT Verification Player
<img src="assets/screenshots/verify-export.png" alt="Verify Export Black Screen with Colored ASCII Captions" width="100%" />

### Download Manager & Validated Deliverables
<img src="assets/screenshots/export-manager.png" alt="Export Manager and Downloadable Deliverables" width="100%" />

### YouTube Caption Architecture & Local Device Diagnostics
<img src="assets/screenshots/architecture.png" alt="YouTube Caption Architecture and Device Capabilities" width="100%" />

<details>
<summary><strong>📱 Mobile Responsive Layout (390×844 · Zero Horizontal Overflow)</strong></summary>

<p align="center">
  <img src="assets/screenshots/mobile-studio.png" alt="Mobile Responsive Layout" width="360" />
</p>

</details>

---

## 5. Key Studio Modules

| Module | Capabilities |
| :--- | :--- |
| **Local Video Ingestion** | Drag-and-drop & file picker for MP4, WebM, and MOV; track, codec, resolution, duration, and packet-rate inspection via `mediabunny` + HTML5 fallback; local 4-second synthetic sample generator with stereo audio. |
| **ASCII Conversion Engine** | 5 curated ramps (`Standard`, `Dense`, `Minimal`, `High-Contrast`, `Unicode Blocks`) + custom user ramps; RGB/HEX quantization, grayscale, indigo monochrome, and custom foreground colors; brightness, contrast, saturation, 3×3 unsharp edge sharpening, inversion, aspect-locked grids, and anti-flicker temporal luminance deadband. |
| **Real-Time 30 FPS Preview** | High-DPI `<canvas>` renderer driven off-main-thread via Web Workers; Side-by-Side compare; play/pause, restart, timeline scrubber, `-1f`/`+1f` frame stepping, zoom scaling (`0.8×`, `1×`, `1.25×`), copy-frame-to-clipboard, fullscreen expansion, and honest requested-vs-actual FPS telemetry. |
| **Black-Screen Video Exporter** | Encodes a pure `#000000` video track targeting `30 FPS` (`640×360` compact or source even dimensions) using decoupled `CanvasSource` muxing while preserving audio losslessly or transcoding when required (`MP4` with `WebM` & `MediaRecorder` fallbacks). |
| **Synchronized Caption Generator** | Independent cue-rate selector (`1, 2, 5, 10, 15, 30 cues/sec`), consecutive identical-frame deduplication, RLE color grouping, and validated exports to **`.ttml`**, **`.vtt`**, **`.srt`**, **`.txt`**, and **`processing-report.json`**. |
| **Verify Export & Failure Log** | Dedicated **Verify Export** player plays the exported black-screen video with its generated `.vtt` track overlaid in colored monospace typography; integrated **Error & Failure Log** captures every stage diagnostic with copy/save/clear tools. |

---

## 6. Video Processing Architecture

Unlike heavy WebAssembly ports (`ffmpeg.wasm`) requiring 25+ MB downloads and COOP/COEP server headers that static GitHub Pages does not support, **ASCII Motion Studio** uses:

- **[Mediabunny](https://mediabunny.dev/)**: Pure TypeScript MP4, MOV, and WebM container demuxer/muxer via `BlobSource` streaming.
- **WebCodecs API + Resilient HTML5 Fallback**: Hardware-accelerated frame sampling (`CanvasSink`) that seamlessly falls back to `<video>` frame seeking when WebCodecs rejects a codec (such as HEVC/H.265 on software-only browsers).
- **Decoupled Black-Screen Video Muxing**: Uses `mediabunny`'s `CanvasSource` for `#000000` video frames paired with `Conversion({ video: { discard: true } })` (`composable: true`) so audio packets are preserved without requiring the host browser to decode the source video frames during black-frame synthesis.

```mermaid
flowchart LR
    A[Source Video File\nMP4 / WebM / MOV] --> B[Mediabunny Inspector\nMetadata & Codec Probe]
    B --> C{WebCodecs Decode\nSupported?}
    C -- Yes --> D[CanvasSink\nHardware Sample]
    C -- Fallback --> E[HTMLVideoElement\nOpaque Surface Probe]
    D --> F[OffscreenCanvas\nGrid Resize cols x rows]
    E --> F
    F --> G[Web Worker\nRGB + Luminance + 3x3 Sharpen]
    G --> H[Live 30 FPS ASCII Canvas]
    G --> I[Caption Generator\nTTML · WebVTT · SRT · TXT]
    A --> J[Decoupled CanvasSource\n30 FPS #000000 + Audio]
    I --> K[Verify Export & Downloads]
    J --> K
```

<details>
<summary><strong>🔁 View Export Pipeline Sequence Diagram</strong></summary>

```mermaid
sequenceDiagram
    participant UI as Studio UI
    participant S as Frame Sampler (WebCodecs / Video)
    participant W as Frame Worker (ASCII Engine)
    participant C as Caption Serializer
    participant M as Mediabunny CanvasSource + Conversion
    participant L as Error & Failure Log

    UI->>S: Start Export (cueRateFps, 30 FPS video)
    alt WebCodecs decode fails
        S->>L: Log warn + switch to HTML5 fallback
        S->>S: Verify opaque pixels (alpha > 0)
    end
    loop For each cue timestamp
        S->>W: Transfer downscaled RGBA buffer
        W-->>UI: Return AsciiFrame + RLE colorRuns
    end
    UI->>C: Build TTML, WebVTT, SRT, TXT
    UI->>M: Emit #000000 @ 30 FPS + Copy/Transcode Audio
    M-->>UI: Finalized MP4 / WebM ArrayBuffer
    UI->>UI: Validate byte sizes & emit processing-report.json
```

</details>

---

## 7. YouTube Caption Architecture

Understanding the four distinct captioning mechanisms avoids false claims and broken uploads:

1. **YouTube Automatic Captions (ASR):** Driven strictly by machine-learning speech recognition over spoken audio. **Cannot** read visual images or synthesize ASCII art from audio.
2. **Manually Uploaded Caption Tracks (`.ttml`, `.vtt`, `.srt`):** The **only** officially supported mechanism on YouTube for displaying synchronized ASCII character frames over a black-screen video.
3. **Device-Level Live Captions (Android / Chrome / iOS):** OS/browser speech-to-text accessibility overlays that ignore uploaded closed-caption tracks.
4. **In-App HTML5 Verification Player:** Full 30 FPS RGB ASCII preview and synchronized WebVTT `<track>` playback inside ASCII Motion Studio.

### Uploading to YouTube Studio (Step-by-Step)
1. Upload `ascii-black-screen.mp4` (or `.webm`) as your video in YouTube Studio.
2. Open **Subtitles** → **Add Language** → **Upload file** → **With timing**.
3. Upload `ascii-animation.ttml` (recommended for monospace & `tts:color` hints) or `ascii-animation.srt` / `ascii-animation.vtt`.
4. Keep caption cue rate at **5–10 cues/sec** (`100–200 ms` per frame) and **Columns ≤ 56** for best YouTube player ingestion.

---

## 8. Supported Subtitle & Video Formats

| Format | Extension | Unicode (`░▒▓█`) | Multi-Line | Color Styling | Monospace Hint | YouTube Studio Behavior |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **TTML / DFXP** | `.ttml` | Yes (UTF-8 XML) | Yes (`<br/>`) | Yes (`<style tts:color>`) | Yes (`tts:fontFamily="monospace"`) | **Best YouTube styling support** (viewer caption overrides still apply). |
| **WebVTT** | `.vtt` | Yes (UTF-8) | Yes | Yes (`STYLE ::cue` + `<c.cHEX>`) | Yes (`::cue` CSS) | Full color & 30 FPS in HTML5 players; partial styling on YouTube. |
| **SubRip** | `.srt` | Yes (UTF-8) | Yes | **No** (plain text only) | No | Universal compatibility; YouTube strips HTML/CSS tags from `.srt`. |
| **Text Storyboard** | `.txt` | Yes (UTF-8) | Yes | No | N/A | Reference frame dump (not a timed subtitle track). |

| Video Container | Input Upload | Black-Screen Export | Notes |
| :--- | :---: | :---: | :--- |
| **MP4** (`.mp4`, `.m4v`) | Yes | Primary Target | H.264 + AAC via WebCodecs when supported by browser/OS. |
| **WebM** (`.webm`) | Yes | Supported / Auto-Fallback | VP9/VP8 + Opus; used automatically when H.264/AAC encoding is unavailable. |
| **QuickTime** (`.mov`) | Browser-dependent | Exports MP4/WebM | Supported when browser/Mediabunny can decode the inner video/audio tracks. |

---

## 9. Performance & Anti-Flicker Engine

- **Honest FPS Telemetry:** `PerformanceManager` tracks real render timestamps over a rolling 1.5-second window against the `30 FPS` target. If hardware drops below 72%, an adaptive warning with a one-click grid reduction appears—never falsely reporting `30 FPS`.
- **Anti-Flicker Temporal Deadband:** Suppresses character jitter caused by subtle H.264/VP9 compression noise between consecutive frames (`antiFlickerThreshold`).
- **Ultra-Low Pixel Footprint:** Frames are downscaled to grid dimensions (`56×22`, ~4.9 KB RGBA) via `OffscreenCanvas` *before* calling `getImageData` or transferring to `src/workers/frame-worker.ts`.

---

## 10. Error & Failure Log & Diagnostics

Built directly into the workspace (and surfaced automatically whenever a stage emits warnings or errors), the **Error & Failure Log** ([`src/components/ErrorLogPanel.tsx`](src/components/ErrorLogPanel.tsx) + [`src/core/diagnostics.ts`](src/core/diagnostics.ts)) records:

- **Stage-Tagged Entries:** `inspection`, `preview`, `frame-sampling`, `captions`, `black-video`, and `export`.
- **Actionable Codec Guidance:** Detects undecoded frames (`videoWidth === 0` or transparent `alpha === 0` canvas readbacks via `inspectCanvasPixelSurface`) and diagnoses **HEVC/H.265** decode gaps cleanly instead of failing with opaque `Decoding error.` messages.
- **One-Click Triage Controls:** Expand stack traces & browser capability probes, **Copy Log** to clipboard, **Save `.txt`** diagnostic report, or **Clear** entries.

---

## 11. Browser & Android Compatibility

| Browser | Live ASCII Preview | Black-Screen Export | Audio Preservation |
| :--- | :---: | :---: | :--- |
| **Chrome / Edge (Desktop 94+)** | Full (WebCodecs + Worker) | Full (MP4 or WebM) | Packet copy / AAC or Opus transcode |
| **Android Chrome (100+)** | Full (Adaptive Grid) | Full (Even-aligned dims) | Supported via WebCodecs / fallback |
| **Safari / iOS Safari (16.4+)** | Full | MP4 (H.264 + AAC) | Supported on H.264/AAC hardware |
| **Firefox (Desktop 130+)** | Full (HTMLVideo / WebCodecs) | WebM (VP8/VP9 + MediaRecorder) | Opus via WebM / MediaRecorder |

Mobile hardening includes **even-integer dimension alignment** (`640×360` or `makeEven(source)`) to satisfy Android MediaCodec H.264 requirements and **44px minimum touch targets** verified at `390×844`.

---

## 12. Project Structure

<details>
<summary><strong>📁 Expand Full Repository Tree</strong></summary>

```text
Youtube-ascii-animation-/
├── .github/
│   └── workflows/
│       ├── deploy.yml                     # GitHub Pages build & deploy workflow
│       ├── dynamic-readme.yml             # Automated dynamic README & SVG metrics sync
│       └── tests.yml                      # CI typecheck, unit tests, and bundle build
├── assets/
│   ├── ascii-demo-terminal.svg            # Animated 4-frame CSS SVG terminal preview
│   ├── ascii-motion-garden.svg            # Procedural codebase ASCII bonsai card
│   ├── logo.svg                           # Project icon mark
│   ├── pipeline-showcase.svg              # 4-stage media pipeline visual
│   ├── project-metrics-card.svg           # Dynamic telemetry & test streak card
│   ├── repository-banner.svg              # Material 3 Expressive hero banner
│   ├── social-preview.svg                 # Repository OpenGraph card
│   └── screenshots/                       # Real browser captures of the studio
├── research/
│   ├── youtube-caption-research.md        # YouTube ASR vs uploaded tracks research
│   ├── video-processing-architecture.md   # WebCodecs, Mediabunny & memory architecture
│   └── browser-compatibility.md           # Desktop, Android & GitHub Pages matrix
├── scripts/
│   ├── readme-stats-lib.mjs               # Pure repository telemetry & SVG generator
│   └── update-readme.mjs                  # CLI updater for README markers & SVG cards
├── src/
│   ├── components/
│   │   ├── AsciiPreview.tsx               # Live 30 FPS canvas + Verify Export player
│   │   ├── CompatibilitySection.tsx       # YouTube matrix & live device probes
│   │   ├── DownloadManager.tsx            # Progress bar, cancel & artifact downloads
│   │   ├── ErrorLogPanel.tsx              # Collapsible Failure Log + copy/save/clear
│   │   ├── SettingsPanel.tsx              # ASCII, Caption & Export controls
│   │   ├── TopBar.tsx                     # Sticky navigation header & log badge
│   │   └── VideoUploader.tsx              # Drag-drop uploader, metadata & sample loader
│   ├── core/
│   │   ├── ascii-engine.ts                # Pure RGB/luminance/sharpness ASCII engine
│   │   ├── caption-generator.ts           # VTT, SRT, TTML, and TXT serializers
│   │   ├── diagnostics.ts                 # Stage logger, pixel probe & HEVC diagnostics
│   │   ├── export-manager.ts              # 30 FPS black-screen + audio + caption muxer
│   │   ├── frame-processor.ts             # WebCodecs + HTML5 sampler + Worker bridge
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
│   ├── diagnostics.test.ts                # Error formatting & pixel probe unit tests
│   ├── readme-stats.test.ts               # Dynamic README & SVG telemetry unit tests
│   └── validation-format.test.ts          # File validation & formatting tests
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── SECURITY.md
├── package.json
├── tsconfig.json
└── vite.config.ts
```

</details>

---

## 13. Configuration & Engine Defaults

Default engine parameters live in [`src/core/types.ts`](src/core/types.ts):
- `DEFAULT_CONVERSION_SETTINGS`: `standard` palette, `original-rgb` color mode, `56×22` aspect-locked grid, contrast `+15`, saturation `+10`, sharpness `15`, anti-flicker `4`, `30 FPS` preview target.
- `DEFAULT_CAPTION_SETTINGS`: `ttml` primary recommendation, `10 cues/sec`, `includeColors: true`, `includeStyleBlock: true`, `deduplicateIdenticalFrames: true`, `maxCueLines: 24`.
- `DEFAULT_EXPORT_SETTINGS`: `30 FPS` target video, `mp4` preferred container (with automatic `webm` fallback), `preserveAudio: true`, `compact-640x360` black frame resolution.

---

## 14. Installation & GitHub Pages Deployment

### Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/secretoplatatito-wq/Youtube-ascii-animation-.git
cd Youtube-ascii-animation-

# 2. Install dependencies (Node.js 20+ or 22+)
npm install

# 3. Start local dev server on port 3000
npm run dev
```

### All Available npm Scripts

```bash
npm run dev          # Start Vite dev server at http://localhost:3000
npm run lint         # Run TypeScript compiler check (tsc --noEmit)
npm test             # Run all Node built-in unit test suites (tsx --test)
npm run build        # Build production static site into ./dist
npm run preview      # Preview production bundle locally
npm run readme:sync  # Refresh dynamic README tables and SVG telemetry cards
```

### Zero-Backend GitHub Pages Deployment

`vite.config.ts` configures `base: './'` so JS bundles, Web Workers, CSS, and SVG assets resolve cleanly at `https://secretoplatatito-wq.github.io/Youtube-ascii-animation-/`.

```mermaid
flowchart LR
    P[Push to main] --> A[GitHub Actions\nnpm ci / npm install]
    A --> B[Typecheck + Unit Tests]
    B --> C[vite build -> ./dist]
    C --> D[actions/upload-pages-artifact]
    D --> E[actions/deploy-pages]
    E --> F[Live on GitHub Pages]
```

**Enabling Pages in Your Repository:**
1. Open **Settings → Pages** in `secretoplatatito-wq/Youtube-ascii-animation-`.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push to `main` (or trigger **Deploy ASCII Motion Studio to GitHub Pages** manually via `workflow_dispatch`).

---

## 15. Automated Testing & Self-Updating README

Deterministic core logic and README automation are verified using Node's built-in test runner (`node:test` via `tsx`):

```bash
npm test
```

- `tests/ascii-engine.test.ts` — Luminance mapping, 3×3 unsharp sharpening, anti-flicker hysteresis, RGB quantization, and aspect-ratio row math.
- `tests/caption-generator.test.ts` — TTML XML + `tts:color`, WebVTT `STYLE ::cue`, plain-text SRT, frame deduplication, and storyboard text output.
- `tests/diagnostics.test.ts` — Structured `Error` formatting, HTML5 `MediaError` messages, transparent vs dark pixel probes (`inspectCanvasPixelSurface`), and log summary counts.
- `tests/readme-stats.test.ts` — Live repository scanning, palette extraction from `src/core/types.ts`, marker replacement, and dynamic SVG validation.
- `tests/validation-format.test.ts` — Byte/duration/timecode formatters and file/palette input validators.

---

## 16. Troubleshooting & FAQ

<details>
<summary><strong>❓ Why did a 4K HEVC/H.265 clip fail to decode in Chrome Linux/Android?</strong></summary>

Certain browser builds (such as Chromium on Linux or headless Chrome) lack a software/hardware **HEVC (H.265)** decoder for both WebCodecs `VideoDecoder` and HTML5 `<video>`. The **Error & Failure Log** detects this condition cleanly (`buildUnsupportedCodecMessage`) and advises re-encoding to **H.264/AVC MP4** or **VP9 WebM**, or opening the studio in Safari / Edge / Desktop Chrome with OS HEVC extensions installed.

</details>

<details>
<summary><strong>❓ Can YouTube Automatic Captions generate ASCII art from audio?</strong></summary>

No. YouTube Automatic Captions (ASR) only transcribe spoken words. You must upload `ascii-animation.ttml`, `ascii-animation.vtt`, or `ascii-animation.srt` manually under **YouTube Studio → Subtitles → Upload file → With timing**.

</details>

<details>
<summary><strong>❓ Why did my export produce `.webm` instead of `.mp4`?</strong></summary>

If your browser's `VideoEncoder` / `AudioEncoder` does not expose H.264 + AAC in WebCodecs, the exporter automatically switches to **WebM (VP9/VP8 + Opus)** so your 30 FPS black-screen video and original soundtrack still export cleanly and upload directly to YouTube.

</details>

<details>
<summary><strong>❓ How is the black-screen video generated so fast?</strong></summary>

`exportBlackScreenVideo` uses an independent `#000000` `CanvasSource` track paired with `Conversion({ video: { discard: true } })`, skipping heavy source video pixel decoding while preserving compatible audio tracks directly.

</details>

---

## 17. Roadmap, Contributing, License & Credits

### Roadmap
- [ ] Optional `FileSystemWritableFileStream` direct-to-disk streaming for multi-hour desktop exports.
- [ ] Braille Unicode (`⠀-⣿`) 2×4 dot-matrix mode for doubled vertical/horizontal density inside compact caption grids.
- [ ] Optional ASS/SSA subtitle profile for desktop media players (`mpv` / VLC).

### Contributing & Security
- See [CONTRIBUTING.md](CONTRIBUTING.md) for architecture rules and PR checks (`npm run lint`, `npm test`, `npm run build`).
- See [SECURITY.md](SECURITY.md) for privacy guarantees and security reporting.
- See [CHANGELOG.md](CHANGELOG.md) for release notes.

### License & Credits
- Distributed under the **MIT License** ([LICENSE](LICENSE)).
- Built with [Mediabunny](https://mediabunny.dev/), [React](https://react.dev/), [Lucide Icons](https://lucide.dev/), [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans), and [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono).
- Created by **secretoplatatito-wq / Yuangames77**.
