# Browser, Android & GitHub Pages Compatibility Matrix

## 1. Browser API Support Summary

| Capability | Desktop Chrome / Edge (94+) | Android Chrome (100+) | Safari / iOS Safari (16.4+) | Desktop Firefox (130+) |
| :--- | :--- | :--- | :--- | :--- |
| **File API / Drag & Drop / Blob** | Full | Full (File Picker) | Full | Full |
| **HTMLVideoElement + Canvas 2D** | Full | Full | Full | Full |
| **WebCodecs (`VideoEncoder` / `VideoDecoder`)** | Full | Full (HW codecs vary by SoC) | Partial (16.4+ H.264/HEVC; codec constraints) | Partial (Desktop 130+ progressive rollout) |
| **MP4 Muxing (H.264 + AAC via Mediabunny)** | Full (when H.264 HW/SW encoder available) | Full on most devices | Full (AAC/H.264) | Depends on `VideoEncoder` H.264 availability |
| **WebM Muxing (VP8/VP9 + Opus)** | Full | Full | Limited (WebM VP9 varies by iOS version) | Full via WebM/MediaRecorder |
| **Web Workers & OffscreenCanvas** | Full | Full | Full (16.4+) | Full |

*Note: ASCII Motion Studio probes `VideoEncoder.isConfigSupported(...)` and `MediaRecorder.isTypeSupported(...)` dynamically at runtime in the user's browser rather than assuming static support.*

---

## 2. Android Browser Considerations

1. **Hardware Encoder Limits:** Android devices vary widely in hardware `VideoEncoder` profiles (e.g., MediaTek, Snapdragon, Exynos). Some devices reject odd dimensions or non-even widths/heights for H.264 (`avc1`).
   - **Mitigation:** Black-screen export dimensions are rounded to even integers (e.g., `640x360` or source even dimensions, defaulting to compact black-frame dimensions or source dimensions aligned to multiples of 2) so hardware encoders never fail on odd pixel dimensions.
2. **Thermal & Memory Constraints:** Mobile browsers enforce stricter tab memory limits.
   - **Mitigation:** ASCII sampling downscales directly to the target character grid (e.g., `64x24` pixels) before reading `ImageData`, keeping per-frame pixel buffers under ~10 KB instead of reading 1080p buffers (~8 MB/frame).
3. **Adaptive FPS:** The `PerformanceManager` measures actual rendered preview FPS vs. the requested `30 FPS` target and never misreports `30 FPS` if the device renders slower.

---

## 3. GitHub Pages Static Hosting Constraints

- **Subpath Hosting:** Project sites live at `https://<username>.github.io/<repository>/`.
  - `vite.config.ts` sets `base: './'` so all JS, CSS, worker bundles, and SVG assets resolve relative to `index.html` regardless of repository name.
- **No Custom Response Headers:** GitHub Pages does not allow setting `Cross-Origin-Opener-Policy` or `Cross-Origin-Embedder-Policy` HTTP headers.
  - Because `mediabunny` + WebCodecs + standard Web Workers do **not** require `SharedArrayBuffer`, the entire video pipeline runs natively on GitHub Pages without a proxy or COOP/COEP workarounds.
- **Automated Deployment:** `.github/workflows/deploy.yml` builds with `npm run build` and deploys `./dist` via `actions/upload-pages-artifact@v3` and `actions/deploy-pages@v4`.
