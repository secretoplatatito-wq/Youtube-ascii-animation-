# Browser Video-Processing Architecture Research

## Overview

ASCII Motion Studio performs all video inspection, frame decoding, ASCII conversion, black-screen video synthesis, audio preservation, and caption generation **100% locally in the user's browser**. No private video files are uploaded to external servers.

---

## 1. Core Browser APIs Evaluated

### A. `HTMLVideoElement` + `CanvasRenderingContext2D`
- **Role:** Universal baseline decoder and pixel extractor.
- **Strengths:** Works across all desktop and mobile browsers (Chrome, Safari, Firefox, Edge, Android Chrome) for any container/codec the host browser natively decodes (`MP4 H.264/AAC`, `WebM VP8/VP9/Opus`, `MOV` on Safari/supported Chromium builds).
- **Limitations:** `video.currentTime = t` seeking is asynchronous and keyframe-bound, making high-speed offline frame extraction slower than WebCodecs when seeking sequentially.

### B. `WebCodecs API` (`VideoDecoder`, `VideoEncoder`, `VideoFrame`, `AudioDecoder`, `AudioEncoder`)
- **Reference:** [MDN WebCodecs API](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API)
- **Strengths:**
  - Hardware-accelerated, non-realtime frame-by-frame decoding and encoding.
  - Explicit control over frame timestamps (`microseconds`), target frame rate (`30 FPS`), bitrate/quality, and keyframe intervals.
  - Frames (`VideoFrame`) can be drawn onto `OffscreenCanvas` or closed immediately via `.close()` to prevent GPU/RAM memory leaks.
- **Limitations:**
  - Requires a **Secure Context** (`HTTPS` or `localhost` — satisfied by GitHub Pages and local dev).
  - Produces raw `EncodedVideoChunk` / `EncodedAudioChunk` streams, **not** playable MP4/WebM containers; requires a container muxer/demuxer.
  - Codec support varies by OS/GPU/browser (e.g., H.264 `avc1` encoding may be unavailable in some Linux headless builds or older Firefox versions, whereas VP8/VP9 in WebM is widely supported).

### C. Container Demuxing & Muxing: `Mediabunny`
- **Choice:** `mediabunny` (zero-dependency pure TypeScript library replacing deprecated `mp4-muxer` and `webm-muxer`).
- **Why Mediabunny instead of `ffmpeg.wasm`:**
  - `ffmpeg.wasm` downloads 25–32 MB of WASM binaries and often requires `SharedArrayBuffer` (`Cross-Origin-Opener-Policy` + `Cross-Origin-Embedder-Policy` HTTP headers), which **GitHub Pages static hosting cannot configure**.
  - `mediabunny` is lightweight, tree-shakable, requires **zero COOP/COEP headers**, streams directly from `BlobSource` without loading huge videos completely into RAM, and runs cleanly on GitHub Pages and Android Chrome.
- **Audio Preservation Strategy:**
  - Primary path (`Mediabunny Conversion`): Uses `Conversion.init()` with `video: { frameRate: 30, forceTranscode: true, process: ... }` to replace video frames with pure `#000000` black frames while leaving `audio` in default copy/compatible mode. If the source audio codec is already container-compatible (e.g., AAC in MP4, Opus in WebM), Mediabunny copies the compressed audio packets bit-for-bit without re-encoding loss. If converting e.g. Opus audio into an MP4 container (where AAC is required), Mediabunny automatically transcodes audio cleanly when `AudioEncoder` supports the target codec.
  - Fallback path (`MediaRecorder` + `Canvas` + `Web Audio` / `captureStream`): When WebCodecs `VideoEncoder` is unavailable or rejects a codec in a specific browser, the exporter falls back to recording a black `<canvas>` at 30 FPS combined with the `<video>` element's audio stream via `MediaRecorder` (`video/mp4` or `video/webm`), clearly reporting the fallback codec and re-encoding status in the UI and `processing-report.json`.

### D. Web Workers & `OffscreenCanvas`
- **Role:** Offload heavy per-pixel luminance calculation, 3x3 sharpening convolution, RGB-to-HEX quantization, and temporal anti-flicker comparison off the UI thread.
- **Fallback:** If `Worker` initialization fails in restricted environments, `frame-processor.ts` seamlessly runs the identical pure TypeScript `ascii-engine.ts` functions asynchronously on the main thread with event-loop yields (`setTimeout(0)`).

---

## 2. Memory & Resource Management Rules

1. **Immediate Frame Disposal:** Every `VideoFrame` or `VideoSample` decoded via WebCodecs/Mediabunny must be `.close()`d immediately after pixel extraction in a `try { ... } finally { sample.close(); }` block.
2. **Bounded Sequential Processing:** During batch ASCII caption extraction and black-screen encoding, frames are processed sequentially (or with bounded buffering), never decoding an entire video's raw RGBA frames into memory simultaneously.
3. **Object URL Lifecycle:** All `URL.createObjectURL(...)` handles (uploaded source video, generated MP4/WebM, generated subtitle blobs) are tracked and revoked via `URL.revokeObjectURL(...)` on clear, replace, or unmount.
4. **Explicit Cancellation:** `AbortController` + `Conversion.cancel()` allow immediate cancellation mid-export without orphaned encoders or memory leaks.
