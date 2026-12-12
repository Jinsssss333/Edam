# AGENTS.md — Edam Prototype Rules

Read `docs/EDAM-ARCHITECTURE.md` (including the build gates and Stage E schema), `docs/EDAM-WEB-WORKFLOW.md` and `docs/EDAM-PITCH.md` before writing code. Work directly in the repository root.

English only. Open directly on a single large Play button. Keep the moving sound usable without reading, a settings visit, a check-in or a caregiver. Keep technical details and secondary tools optional. Use the local English copy and font. The labelled test tone supports development without the MP3. Only demonstrate narration after verifying the recording.

Follow Stages B through F in strict dependency order and do not expand scope while a prior exit check fails.

## Hard Architectural Constraints
- **Static export only:** Next.js App Router with `output: 'export'` and `images: { unoptimized: true }`. Do not enable Cache Components or partial prerendering. No Server Actions, cookies/headers reads or dynamic API routes.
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
- Fetch `/audio/kochi-boat-mono.mp3` first. For absent, invalid, unreachable or non-mono audio use the labelled 16 s, 44.1 kHz mono fallback with real 0.6 s pauses specified in the architecture. A user-cancelled load must stay stopped.
- Listener at the origin, facing negative Z, up positive Y. Use unit radius, inverse distance and reference distance 1. Compute both coordinates from the same smoothstep angle samples.
- Schedule paired `setValueCurveAtTime` curves or dense `linearRampToValueAtTime` segments on the audio clock. No overlapping automation or independent exponential glides. Use drawing frames only for UI/SVG and measured RMS, never for audio scheduling.
- On a mode change, replace old automation from the current phase. Feature-detect cancellation support. Stop, view exit and page hide invalidate pending work, disconnect sources, cancel automation, clear timers and zero meters. No autoplay on return.

## Check-in and storage
- Use `performance.now()` from the first visible target frame. Settle each trial ID once. A hit at or past 3,500 ms is a timeout. Stop, navigation, tab hide or disruptive resize aborts incomplete runs without saving.
- Keep the Stage E version 1 schema. Accept only complete live `quick4` runs in production. Practice and fixtures never enter the store.
- Save is off by default. Only explicit consent allows atomic replacement of `edam-db/runs/latest`. Show success after transaction completion. On failure or no consent, keep the current result in memory as “Session only”. Never substitute an older saved run.

## Offline release
- Generate `out/sw.js` after static export. Use root-relative, forward-slash URLs on Windows. Exclude the worker itself. Optional media must never block the app shell.
- Verify worker control and required cache entries before claiming offline availability. “Offline ready · story” also needs a cached, successfully decoded mono recording. “Offline ready · test tone” requires a working generated buffer. Report database status independently.
