# AGENTS.md — Edam Prototype Rules

Read `docs/EDAM-BUILD-PLAN.md` before writing code. Follow Stages B through F in strict dependency order and do not expand scope while a prior exit check fails.

## Hard Architectural Constraints
- **Static export only:** Next.js App Router with `output: 'export'`, `images: { unoptimized: true }`, and NO `cacheComponents`, `partialPrefetching`, Server Actions, cookies/headers reads, or dynamic API routes.
- **Single entry document:** Render all four views (`listen`, `checkin`, `review`, `print`) inside the single root page using client-side hash routing (`/#listen`, `/#checkin`, `/#review`, `/#print`) so one HTML entry caches cleanly offline.
- **Zero remote runtime dependencies:** No external CDNs, Google Fonts network requests, live AI calls, analytics, or backend servers. All audio, fonts, icons, and labels must be served from `public/` or bundled into `out/`.
- **Strict honesty / clinical boundaries:**
  - Never add left-side visual fog/dimming, synthetic recovery curves, clinical grades, percentages on 1-trial bands, or diagnostic claims.
  - Label channel bars "L/R signal" and the position indicator "Virtual source".
  - Never convert a check-in timeout into `0 ms` or `3500 ms`; store `responseMs: null` and compute median over hits only.

## Web Audio & Timing Rules
- Create/resume a single `AudioContext` strictly inside a user gesture handler.
- Graph: `AudioBufferSourceNode` -> `PannerNode (panningModel: 'HRTF')` -> `GainNode (master)` -> `audioContext.destination`.
- Parallel meter tap: `GainNode (master)` -> `ChannelSplitterNode(2)` -> two `AnalyserNode`s (NEVER connect analysers back to `destination`).
- Schedule `PannerNode` coordinates using `AudioParam` methods (`setValueAtTime` / `setTargetAtTime`) driven by the audio clock; use `requestAnimationFrame` strictly for UI/SVG drawing and RMS meter sampling.
- Use `performance.now()` (monotonic clock) for check-in trials and ensure each `trialId` settles at most once.
- Stopping or switching views must always stop playback, cancel scheduled `AudioParam` automation, clear timers, and zero out meters.