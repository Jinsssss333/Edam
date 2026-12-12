# Edam

Edam is an English, sound-first prototype for exploring spatial attention after stroke. Put on stereo headphones and press **Play**. The sound moves from right to left. Press the same button to **Stop**. No reading or check-in is required.

**Working now** — playback, pause and resume, independent left/right headphone checks, the optional **How sound moves** panel, two sweep speeds and actual stereo signal levels. The player uses a labelled, locally generated tone when no mono recording is available. Check-in, Review and Paper strip are previews. Saving, printable output and service-worker offline installation are pending.

## Run locally

Use Node.js 24 and npm. Install with `npm ci`. Run `npm run dev` for development on port 3001. For a presentation build, run `npm run build` and then `npm run preview`. Open [the static preview](http://127.0.0.1:3000/#listen).

Run `npm run typecheck` and `npm test` for static and unit checks. With a current build and Chrome installed, `npm run test:e2e` starts a temporary preview on port 3000. Stop any existing preview on that port first, or set `EDAM_PREVIEW` to an already running local preview URL.

## Start here

1. [Architecture and build order](docs/EDAM-ARCHITECTURE.md) — runtime boundaries, audio scheduling, run types, consent, storage and release checks.
2. [Screen and button walkthrough](docs/EDAM-WEB-WORKFLOW.md) — the four views, accessibility, controls and states.
3. [Pitch and Q&A](docs/EDAM-PITCH.md) — evidence, fieldwork and three, four and five-minute presentations.

## Implementation contract

Read [AGENTS.md](AGENTS.md) before writing code. Work from the repository root in order from shell through audio, check-in, local review and print, then offline release. Keep the microphone, remote APIs, sign-in and uploaded records out of the runtime.

An optional English mono recording belongs at `public/audio/kochi-boat-mono.mp3`. Rebuild after adding it. A 404 on this file is expected during tone-only playback. The prototype cannot establish a diagnosis or demonstrate recovery.
