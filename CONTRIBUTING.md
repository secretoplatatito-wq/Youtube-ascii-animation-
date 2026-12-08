# Contributing to ASCII Motion Studio

Thank you for your interest in contributing to ASCII Motion Studio.

## Development Workflow

1. Fork the repository and clone it locally.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the local development server:
   ```bash
   npm run dev
   ```
4. Verify TypeScript types, unit tests, and production bundle before opening a pull request:
   ```bash
   npm run lint
   npm test
   npm run build
   ```

## Engineering Guidelines

- **Pure Core Logic:** Keep pixel math, ASCII mapping, and subtitle serialization decoupled from React/DOM APIs inside `src/core/` so every rule remains unit-testable with `node:test`.
- **Honest Compatibility:** Never claim unsupported YouTube ASR or codec capabilities. Document browser or platform constraints clearly in `research/` and the UI.
- **Memory Discipline:** Always `.close()` WebCodecs `VideoFrame`/`VideoSample` instances and revoke temporary `URL.createObjectURL()` handles.
- **Static Hosting Compatibility:** Keep all features client-side with zero mandatory backend dependencies or COOP/COEP server header requirements so GitHub Pages builds remain self-contained.
