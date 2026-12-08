# YouTube Caption Architecture & ASCII Animation Feasibility Research

## Purpose

This document records technical findings from researching YouTube's official captioning and subtitle documentation (`support.google.com/youtube/answer/6373554`, `support.google.com/youtube/answer/2734698`, `support.google.com/youtube/answer/2734796`, and the YouTube Data API v3 Captions resource at `developers.google.com/youtube/v3/docs/captions`) prior to implementing ASCII Motion Studio.

---

## 1. Distinction Between Caption Systems

A frequent misconception is that uploading a black-screen video with audio will cause YouTube's automatic captioning to generate visual ASCII art, or that device live captions behave identically to uploaded subtitle tracks. These are four distinct systems:

| System | Signal Source | Can Reproduce Arbitrary Visual ASCII Frames? | Notes |
| :--- | :--- | :--- | :--- |
| **YouTube Automatic Captions (ASR)** | Video audio track (Automatic Speech Recognition ML models) | **No.** ASR only transcribes spoken words and select audio events (`[music]`, `[applause]`). | Cannot infer visual shapes or arbitrary character matrices from a black video or audio track. |
| **Manually Uploaded Subtitle / Caption Tracks** | Creator-supplied timed text file (`.srt`, `.vtt`, `.ttml`, `.sbv`, `.scc`, `.smi`) | **Yes, as timed text cues** within YouTube's subtitle parser limits. | The officially supported workflow for displaying pre-rendered ASCII frames over a black-screen video. |
| **Device-Level Live Captions** (Chrome Live Caption, Android Live Caption, iOS Live Captions) | Local OS/browser audio output stream transcribed on-device | **No.** Transcribes spoken speech locally; ignores visual frames and uploaded subtitle tracks. | Useful only for spoken audio accessibility. |
| **In-App HTML5 / Canvas ASCII Player** | Client-side `<video>` + `<track>` or `<canvas>` renderer | **Yes, full 30 FPS + full RGB color.** | Runs locally inside the website without YouTube's server-side subtitle sanitizer or cue-rate throttling. |

---

## 2. YouTube Supported Subtitle Formats & Capabilities

Based on YouTube Help Center documentation (`answer/2734698`), YouTube accepts basic text, web, and broadcast caption formats. Their actual behavior for multi-line ASCII art differs significantly:

### A. SubRip (`.srt`)
- **Timing syntax:** `HH:MM:SS,mmm --> HH:MM:SS,mmm`
- **Multi-line & Unicode:** Supported (`UTF-8` recommended). Preserves standard ASCII and Unicode block characters (`█`, `▓`, `▒`, `░`).
- **Styling & Colors:** **Not reliably supported.** YouTube's SRT parser focuses on plain text and timestamps and strips or ignores arbitrary HTML/CSS tags (`<font color="...">`, inline styles). ASCII Motion Studio exports `.srt` strictly as plain text without misleading HTML/CSS color tags.
- **Line wrapping risk:** Because YouTube's default caption font is often proportional sans-serif unless overridden by viewer settings or TTML, wide lines (>40–48 columns) may wrap unpredictably on narrow mobile viewports.

### B. WebVTT (`.vtt`)
- **Timing syntax:** `HH:MM:SS.mmm --> HH:MM:SS.mmm`
- **Multi-line & Unicode:** Supported (`UTF-8`).
- **Positioning & Styling:** WebVTT supports cue settings (`line:`, `position:`, `align:`) and `STYLE` blocks (`::cue { font-family: monospace; }`). In HTML5 `<video>` players (including ASCII Motion Studio's built-in verification player), `::cue` CSS and `<c.hex>` color classes work cleanly. On YouTube, WebVTT styling support is partial—YouTube respects basic cues and positioning, while custom CSS color rules in `STYLE` blocks may be sanitized or overridden by viewer caption preferences.

### C. TTML / DFXP (`.ttml`)
- **Timing syntax:** `HH:MM:SS.mmm` or `00:00:00.000` XML attributes (`begin`, `end`) on `<p>` elements.
- **Multi-line & Unicode:** Supported via `<br/>` inside `<p>` elements with UTF-8 XML encoding.
- **Styling & Colors:** **Best officially documented support on YouTube.** TTML (`http://www.w3.org/ns/ttml` with `tts:` styling namespace) explicitly supports `<style>` definitions for `tts:fontFamily="monospace"`, `tts:color="#RRGGBB"`, `tts:backgroundColor="#000000CC"`, and inline `<span style="...">` runs for per-character or run-length colored ASCII art.
- **Caveat:** Viewer-level YouTube caption appearance overrides (when a viewer forces a custom font or font size in YouTube Settings -> Captions -> Options) can override creator font-family hints.

### D. SAMI (`.smi`)
- Legacy Microsoft Synchronized Accessible Media Interchange format accepted for broadcast ingestion, largely superseded by WebVTT and TTML for modern web and YouTube workflows. ASCII Motion Studio focuses on **WebVTT**, **SRT**, and **TTML** as the clean, standards-compliant trio.

---

## 3. Cue Frequency, Reading Speed, and 30 FPS Reality Check

A critical technical question is whether **30 caption updates per second (33.33 ms per cue)** can be rendered reliably on YouTube:

1. **In the browser (`<video>` + `<track>` or Canvas preview):**
   - Yes, 30 FPS ASCII animation runs smoothly in our Canvas preview engine, and modern Chromium `<track>` cue rendering can step through rapid VTT cues (though DOM caption overlay repaints at 30 Hz with 40x20 character grids can be heavy on mobile CPUs).
2. **On YouTube's server-side caption pipeline and player:**
   - YouTube is engineered for human reading speeds (typically 15–21 characters per second, 1–6 second cue durations, and <= 42 characters per line).
   - Submitting 30 cues/second (1,800 cues/minute, e.g., 5,400 cues for a 3-minute video) with 800–2,400 characters per cue can trigger:
     - **Dropped or coalesced cues** in YouTube's caption ingestion normalizer when cue durations fall below ~100 ms.
     - **Caption overlay flicker or frame skipping** in YouTube's DOM caption renderer.
     - **Excessive file sizes** when every 33 ms cue repeats an entire 2D colored XML grid.
3. **Architectural Decision:**
   - **Independent Frame Rates:** Keep the black-screen video export targeted at **30 FPS** (for smooth container playback and clean keyframe cadence), while giving the user an **independent Caption Cue Rate selector (`1, 2, 5, 10, 15, or 30 FPS`)** with explicit guidance:
     - `5 FPS`–`10 FPS` (100–200 ms per cue) is the practical sweet spot for YouTube uploaded caption tracks to minimize dropped cues while preserving recognizable motion.
     - `30 FPS` is available for maximum temporal fidelity in local HTML5 players and experimental subtitle workflows, accompanied by a clear warning about YouTube parser throttling.
   - **Grid Compactness & Run-Length Color Grouping:** Group adjacent characters sharing quantized colors into single `<span>` or `<c>` tags in TTML/WebVTT to drastically reduce cue byte size without losing visual structure.
