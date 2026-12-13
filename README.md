# Edam

Edam is an English, sound-first prototype for exploring spatial attention after stroke. Put on stereo headphones and press **Play**. The sound moves from right to left. Press the same button to **Stop**. No reading or check-in is required.

**Working now** — the English player supports spatial playback, an optional three-step guide, ear checks, measured channel levels, local audio import, a quiet four-target check-in, opt-in IndexedDB storage, CSV export and a printable A4 marker. The production build caches the app for offline use. Play once and verify the source-specific readiness badge before disconnecting. Human headphone comfort and user evaluation remain open.

**Rehearsal** — view the [TechX CogniCraft 2026 pitch deck (PDF)](docs/EDAM-PITCH-DECK.pdf) alongside the [live walkthrough and three-minute video edit](docs/EDAM-LIVE-AND-VIDEO.md) for the current controls and sample. See the [verification checklist](docs/EDAM-DEPLOYMENT-AUDIT.md) for the differences between the local release and the published build.

## Run locally

Use Node.js 24 and npm. Install with `npm ci`. Run `npm run dev` for development on port 3001. For a presentation build, run `npm run build` and then `npm run preview`. Open [the static preview](http://127.0.0.1:3000/#listen).

Run `npm run typecheck` and `npm test` for static and unit checks. With a current build and Chrome installed, `npm run test:e2e` starts a temporary preview on port 3000. Stop any existing preview on that port first, or set `EDAM_PREVIEW` to an already running local preview URL.

## Start here

1. [Architecture and build order](docs/EDAM-ARCHITECTURE.md) — runtime boundaries, audio scheduling, run types, consent, storage and release checks.
2. [Screen and button walkthrough](docs/EDAM-WEB-WORKFLOW.md) — the four views, accessibility, controls and states.
3. [Pitch deck (PDF)](docs/EDAM-PITCH-DECK.pdf) — seven-slide TechX CogniCraft 2026 pitch deck plus three appendix slides (architecture, eight design lenses and judge Q&A).
4. [Pitch and Q&A](docs/EDAM-PITCH.md) — evidence, fieldwork and three, four and five-minute presentations.

## Implementation contract

Read [AGENTS.md](AGENTS.md) before writing code. Work from the repository root in order from shell through audio, check-in, local review and print, then offline release. Keep the microphone, remote APIs, sign-in and uploaded records out of the runtime.

The included `public/audio/kochi-boat-mono.mp3` is a 44.1 kHz mono English narration synthesized offline with [Kokoro ONNX](https://github.com/thewh1teagle/kokoro-onnx) v1.0 int8, voice `af_heart`, speed 0.9. No voice model runs in the app. After replacing it, align `src/audio/captions.ts` and the English excerpt with your new recording and rebuild. A missing file triggers the built-in test tone. For a temporary replacement, choose **Load local audio** with one recording and an optional TXT, SRT or VTT file. TXT timing is estimated. Edam uses an excerpt on the paper guide. Files stay in the current tab and disappear on reload.

The prototype cannot establish a diagnosis or demonstrate recovery.
