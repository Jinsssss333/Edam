# Edam · Architecture decisions

**Status** — The four views, offline worker and local data store are implemented. See the [local release checks](EDAM-DEPLOYMENT-AUDIT.md). Physical headphone, print and user testing remain open.

**Implementation reference** — [Run types](#run-schema) · [Build order](#build-order) · [Screen and button walkthrough](EDAM-WEB-WORKFLOW.md) · [Pitch script](EDAM-PITCH.md)

## 1. Choose the proof before the infrastructure

Give the panel one thing they can change, one thing they can verify and one thing they can keep. Change where the same sound appears to come from. Verify a new run survives an offline reload with permission. Take the patterned strip to a real page. Each of those actions must still work if the other two are skipped.

**Decision** — deploy one static, offline-capable Next.js application. All processing and records stay on the device. There are two independent activities, listening and an optional quiet tap task. They share presentation and lifecycle management. A listening session never writes a tap result. A tap never changes the audio or marker. This separation prevents the UI from suggesting a causal relationship between the two.

| Lock for version 1 | Why it is expensive to change | Keep interchangeable |
|---|---|---|
| One HTTPS origin, one HTML document and four hash views | The origin owns browser data and workers. A different deployment URL starts with a different store. | Static host, laptop preview, phone install |
| One owner of sound and one owner of active trial timing | Multiple audio contexts and competing timers can keep running after navigation. | Recording, speed preset, arc styling |
| Explicit retention choice, versioned raw trials and one saved slot | Changing how results are identified or mixed can misrepresent old data. | Display, CSV formatting, future protocols behind new validation |
| One copy source and one patterned left marker | A mismatch between narration, story and print breaks the demonstration. | Text size, colour, print arrangement, additional reviewed stories |
| Separate release cache, in-memory session and local database | A software update must never clear a person's saved result. | Caching implementation, persistence adapter and release host |

## 2. Runtime boundaries

```mermaid
flowchart TB
  subgraph Build["Build on Windows"]
    assets["Approved copy, local fonts, icons, optional mono MP3"] --> build["Next static export"]
    build --> files["out/ and versioned sw.js"]
  end
  files --> cache["Service worker and release cache"]
  cache --> shell["Root shell · current route, lifecycle"]
  shell --> player["Listen"]
  shell --> check["Check-in"]
  shell --> review["Review"]
  shell --> paper["Paper strip"]
  player --> engine["Audio engine · one audio clock"]
  engine --> ears["Stereo output"]
  engine --> meter["Measured L/R signal"]
  engine --> arc["Requested position and edge cue"]
  check --> reducer["Trial reducer · monotonic clock"]
  reducer -->|complete only| current["Current run in memory"]
  current -->|opt-in only| store["IndexedDB · latest"]
  current --> selected["Explicitly selected run"]
  store --> selected
  selected --> summary["Counts and hit medians"]
  summary --> review
  selected -->|user action| csv["CSV file"]
  paper --> sheet["A4 print"]
```

| Module | Owns | Must stay outside |
|---|---|---|
| `src/app/layout.tsx`, `page.tsx` | Static metadata, local DM Sans, one client shell, hash changes, focus, availability and active session | Browser APIs at build time, audio sample data in React state |
| `src/content/approved-copy.json` | Local audio path, English sample page and strip cue | Claims that the generated sound is narration. |
| `src/views/` | Listen, CheckIn, Review, PrintKit and accessible control states | Scoring formulas, database calls scattered across buttons, sound scheduling |
| `src/audio/` | Engine lifecycle, source preparation, trajectory, samples and meter smoothing | React, route parsing, scoring and storage |
| `src/checkin/` | Stage E types, fixed band order, reducer, validation and summary as pure functions | Browser events, mutable global clocks or audio dependencies |
| `src/storage/` | IndexedDB transactions, version checks and CSV serialisation | Automatic uploads, fixtures, computed grades |
| `scripts/generate-sw.mjs` | Generate the worker from the completed static export | Compilation of app UI, access to saved runs |

**Stack choices.** Next.js App Router with static export and unoptimised images meets the repository contract. React and strict TypeScript handle a few discrete UI states. Plain CSS with shared tokens and a dedicated print stylesheet is sufficient for the four views. No global state library or chart dependency is needed. Native Web Audio handles signal processing. Native IndexedDB handles atomic replacement of a single structured record. SQLite with a WebAssembly runtime would add files and migrations without a relational query to serve. Vitest checks the pure logic. Playwright drives the production build. Manus can prepare content outside the runtime.

## 3. App lifecycle and smoothness

- **First render.** Static English Listen view. Start with moving sound selected and technical details closed. The central Play button becomes Stop in place. Use direct links on desktop. On small screens Menu opens the optional tools and stops playback. Read the URL after mounting. Map only `#listen`, `#checkin`, `#review` and `#print`. Empty or invalid hashes land on Listen. Block active controls until the initial hash is resolved. Do not autoplay or open an audio context at startup.
- **Navigation.** Handle links, browser back/forward and direct hashes through one transition. Cancel the outgoing operation, invalidate pending work, stop sound, abort unfinished trials and remove timers/listeners before showing the next view. Move focus to its heading. Keep a completed run available across views. Keep the player's settings, decoded clip and caption cues in memory until refresh or replacement. A local transcript also supplies the paper excerpt.
- **Race protection.** Give each playback request a generation number and each trial an attempt ID plus index. A fetch, decode, timer, end event or double tap carrying an old identity is ignored. An old database read must never overwrite a newer in-memory run. Test delayed responses explicitly.
- **Interruptions.** On page hide, stop sound and abort incomplete tasks. On return, require an explicit restart. No background timeouts. A disruptive change to the target area's geometry aborts an active run. Ignore cosmetic viewport changes if the target stays put.
- **Performance.** Reuse the decoded buffer, analyser sample arrays and graph. Update just SVG attributes and meter fills on drawing frames. React updates play status and mode on transitions. Close the drawing loop when hidden or stopped. Never make the whole page render at audio or animation frequency. Preload the local font and reserve space for the main button, marker and meters.
- **Design targets to measure.** On a named demo phone and laptop, test warm playback feedback within 100 ms of a press, first sound within 300 ms once decoded, no overlapping sound through ten toggles, and no accumulating timers after ten route cycles. Measure first-load, warm and offline separately. Record actual numbers before using any performance claim.

## 4. Audio contract

### Loading and fallback

1. On Play, create or resume the single AudioContext inside the gesture. Enter Loading immediately. Fetch the complete `/audio/kochi-boat-mono.mp3` first. Use a bounded wait and allow Stop to cancel. No cloud fallback.
2. Decode and require one channel, a positive duration and valid audio data. Keep the selected buffer for the session. For missing, unreachable, invalid or non-mono audio, select the labelled fallback. Distinguish a 404 from decode or network failure in the technical panel. A missing MP3 must never prevent installation.
3. Generate one 44,100 Hz, 705,600-sample, mono buffer. Four phrases each occupy 3.4 seconds followed by 26,460 genuinely zero samples (0.6 seconds). Use a gently varying fundamental, quieter harmonics and short onset/release fades. Keep headroom. Loop the 16-second buffer. Never insert noise into a pause. The real story plays through once, with Replay at the end.
4. Show the exact badge **Built-in test tone (drop public/audio/kochi-boat-mono.mp3 to replace)** in How sound moves and a short test-tone label beside Play. The printed text remains a sample. Do not imply any narration or synchronised words in this state.
5. Distinguish missing media from unavailable audio hardware. If context creation, resume or HRTF setup fails, offer Retry and Paper strip. Never start fake channel bars. If a real asset exists but cannot be loaded, allow retry without a page reset. Swapping sources always requires stopping the old one.

### Signal path and transport

```text
mono buffer source → HRTF PannerNode → master GainNode → destination
                                             └→ ChannelSplitter(2)
                                                 ├→ left analyser
                                                 └→ right analyser
```

Both analysers are terminal taps. A separate, exclusive ear check routes a brief low-level signal to the requested channel via a stereo channel merger and the same master gain. It pauses an active story until the user presses Resume. Ear check tests routing, not hearing. Stop cancels either source.

| Command | Behaviour |
|---|---|
| Play / Resume | Use a new source node for the cached buffer. Start at zero or the preserved offset. Prevent duplicate starts. |
| Pause | Retain sample position and sweep phase. Silence the source, cancel scheduled changes and clear levels. |
| Stop / route exit / page hide | Invalidate pending loads, stop and disconnect sources, clear schedules and timers, reset offset, marker and meters. Idempotent. |
| Centre ↔ Move | Preserve the narration position. Smoothly centre or begin a fresh sweep from the right. Changing the mode while paused must not start playback. |
| Standard ↔ Slow | Scale the sweep duration only, preserving its phase. Never change speech pitch or rate. |

### Motion and interruption

1. Pin the listener at (0, 0, 0), facing (0, 0, −1) with up (0, 1, 0). Position the source at unit radius using `distanceModel: 'inverse'`, `refDistance: 1` and `rolloffFactor: 1`. At Centre use (0, 0, −1). Check support for HRTF and automated position parameters before offering motion.
2. Use one audio clock origin for the sweep. Keep the clip offset independent of sweep time. Play starts at +60° in moving mode. When changing from Centre during playback, ease to +60° before the timed glide. In each moving phase clamp progress u to [0, 1] and interpolate the angle with `u²(3 − 2u)`. Hold a constant angle between phases.
3. Sample the angle every 10 ms including exact phase endpoints. Derive X and Z together and schedule [paired curves](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/setValueCurveAtTime) with identical start times and durations, or use dense linear ramps through those same points. Interpolation approximates the unit circle. Test the maximum radius error between samples against 0.001. Do not chase X and Z independently with exponential targets.
4. Schedule contiguous, non-overlapping segments ahead of playback on `AudioContext.currentTime`. Track the scheduled end to avoid duplicates. Refill before that boundary. If late, resume at the current phase without replaying missed segments. Draw the dot, angle and marker from the same trajectory and clock. Drawing frames never move the audio.
5. For a mode or speed change, capture the current direction from the model at one audio timestamp. Cancel both axes together. Feature-detect [cancelAndHoldAtTime](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/cancelAndHoldAtTime). If unavailable, clear the owned position timelines with `cancelScheduledValues(0)` and explicitly seed both current values with `setValueAtTime` before scheduling the replacement. If an engine cannot safely replace active curves, select the linear-ramp implementation. Verify both paths in a browser.
6. Stop, route exit or page hide cancels outstanding loads and automation, retires the source, stops the refill timer and drawing loop, resets the marker and clears meters. Check the operation generation after every await, including failed loads. A cancellation must never trigger test-tone playback. Pause alone preserves offset and phase.

| Phase | Standard | Slow | Virtual source |
|---|---|---|---|
| Glide | 0–5.6 s | 0–8.4 s | +60° to −60°, smoothstep, crossing zero at 2.8 or 4.2 s |
| Hold | 5.6–7.2 s | 8.4–10.8 s | −60° |
| Return | 7.2–8 s | 10.8–12 s | −60° to +60° |

Use unit radius, x = sin(θ), y = 0, z = −cos(θ), with degrees converted to radians. The left marker grows stronger at θ ≤ −45°. Reduce visual motion on request. Never hide words. **Virtual source** means requested position. **L/R signal** means actual samples after gain. Compute RMS per channel, smooth briefly and snap to zero after a sustained silent window. Allow for the filter tail. Prove both bars return to zero during each built-in pause while the position can still move. Never derive a bar from the angle.

## 5. Check-in, database and export

<a id="run-schema"></a>

### Stage E · Run schema

```ts
type Trial = {
  index: number
  band: 'farLeft' | 'nearLeft' | 'nearRight' | 'farRight'
  condition: 'quiet' | 'centred' | 'moving'
  input: 'touch' | 'mouse' | 'keyboard' | null
  outcome: 'hit' | 'timeout'
  responseMs: number | null
}
type Run = {
  version: 1
  runId: string
  origin: 'live-demo' | 'test-fixture'
  protocol: 'quick4' | 'paired8'
  deadlineMs: number
  trials: Trial[]
}
```

The first release accepts only completed live `quick4` records with four quiet trials. Reject fixtures from the runtime. Keep IDs for active attempts separate from the stored record. Do not infer eye movements, listening performance or recovery.

1. Ready → optional practice → explicit Start → 250 ms gap → visible → hit or timeout → repeat → complete. Practice is unscored. Target order is near right, far left, far right, near left. One fixed-height row, four band centres at 12.5%, 37.5%, 62.5% and 87.5% of usable width. Never randomise the stage run.
2. Anchor the active trial's start to the first display frame using `performance.now()`. One target button accepts pointer or keyboard activation. Ignore outside taps, repeated keydowns, compatibility clicks and any old ID. Check the clock inside the handler. At or beyond 3,500 ms settle as a timeout even if the timer is late. Timeouts have null input and null response. Settling once invalidates the trial.
3. Stop, navigation, hidden document or disruptive resize aborts without persisting partial results. A completed valid run enters memory immediately. Only an explicit pre-run choice permits a write. Await the transaction's completion before showing Saved.
4. Compute summaries from the same selected immutable run as the CSV. Group by band, side and condition. Count hits, timeouts and presentations. Compute timeout fraction as timeouts divided by presentations, or null for an empty group. Median uses hits only. Display — when a median is unavailable. Preserve input method and flag mixed methods rather than pooling them for comparisons. No per-band percentages or arrows implying improvement.

**Unit fixture only** — near right 610 ms, far left timeout, far right 730 ms, near left 820 ms. Expect one left hit out of two with a median of 820 ms and two right hits with a median of 670 ms. All timeouts yield null medians. Never preload example events into the app.

### Who owns what

| Data | Location | Lifetime and rules |
|---|---|---|
| Bundled files, including MP3 when supplied | Cache Storage, separate release name | Replace on verified release change, never store interaction data here |
| Audio nodes, active trials and current result | Memory | Cancel active work on exit. Clear current result on discard or reload. |
| Latest opted-in record | IndexedDB `edam-db`, schema 1, store `runs`, out-of-line key `latest` | One validated Run. Single read/write transaction replaces only that key. No account or history. |
| CSV | User's download destination | Export only the visible run on explicit click. Clearing the app cannot delete an exported copy. |

**One difficult case to get right** — somebody else has already saved run A. The next reader completes B without saving. Review this run always opens B with Session only. A remains untouched. An explicit control can open the previously saved run, clearly labelled with its own ID. Reload loses B. Show A only as a previous saved run, never as B. Likewise if B fails to save. No personal identifier is requested. The browser profile is shared storage, not a private account.

Use a single serial queue for writes and clear operations. Guard selection against late reads and use a run-ID check before deletion so a different tab cannot silently erase a newer result. When IndexedDB is denied, blocked, full, missing or invalid, keep the live result and its download available. Show a failed clear honestly. Confirm erasure before announcing it. CSV columns in order are `runId,protocol,condition,index,band,outcome,input,responseMs`. Use blank timeout fields, quote cells, validate IDs and enums and release the Blob URL.

## 6. Offline release protocol

1. Build static output using Next with `output: 'export'` and `images.unoptimized: true`. Run the worker generator after the build. Register only in the release preview or deployed release. Local development must not inherit stale worker assets. Use a separate port/profile or clear test workers between environments.
2. Walk regular files under `out/`. Ignore the worker itself and non-runtime artefacts. Derive relative paths, replace Windows backslashes with forward slashes, encode path segments, reject traversal and sort. Hash content plus canonical URL and worker version for a deterministic release. Account for the root document and its index alias. Test with paths containing spaces and Windows separators.
3. Precache the shell, referenced script chunks, styles, icons, font, manifest, story data and fallback generator. After the shell is active, warm the optional MP3 independently with a bounded request. Check its SHA-256 against the exported file before caching. Refill on a successful retry. Never add a nonexistent file to a mandatory batch, turn a 404 into cached audio, or return index HTML for an asset request.
4. Keep the previous worker active if mandatory installation fails. Avoid replacing an active session mid-run. On activation remove only obsolete Edam release caches. Use matching same-origin GETs and map document navigation to the cached root. Restrict cache lookups to the active release. A release without the file must satisfy the fetch attempt with an honest missing response offline.
5. Distinguish **Preparing offline**, **App cached**, **Offline ready · story**, **Offline ready · test tone**, and **Online only**. Verify worker control and required assets via a worker message. Story readiness additionally needs cached audio and successful decoding after a gesture. Test-tone readiness requires the working generator. Save status is independent. Never infer readiness from browser connectivity alone.
6. Adding the real MP3 requires a new build and priming each origin again. Verify the release ID changes, close the old client, reopen, play, and disconnect. Keep the transcript and timing windows aligned with any new recording. Preserve the database and its saved run. A fallback-only release must be usable without a network timeout.

<a id="build-order"></a>

## 7. Build gates and deliberate limits

**Stage A · Content in parallel.** Bundle `@fontsource-variable/dm-sans` locally in B. The listener can use Play without a story, paper or setup. If narration is added, prepare a permission-cleared English mono recording. Check the opening line, leading silence and audibility during the left hold. Compare the marked excerpt on paper and screen. The labelled tone can satisfy the engineering tests while this work continues.

**Stages B–F · Work at the repository root.** Finish each row before expanding scope. Use `src/app`, `src/views`, `src/audio`, `src/checkin`, `src/storage`, `src/content`, `public`, `scripts` and `tests`. Keep the manifest, icons and optional recording local. At Stage F append `node scripts/generate-sw.mjs` to the static build. Preview the export with `npm run preview`. Separate unit tests from the Playwright release suite.

| Stage | Small implementation commits | Required evidence before advancing |
|---|---|---|
| B | Shell and English controls, then hash routing and layout | Static build, refresh all hashes, keyboard and touch navigation, 320 px width, 200% zoom and projector layout |
| C | Trajectory and mono fallback, then graph and transport, then indicators | Unit boundaries, 16 s mono buffer with 0.6 s pauses, measured channel decay, stop during load, ten switches without doubled sound, human stereo and comfort check |
| D | Reducer and schedule, then visible activity | Practice excluded, exactly four outcomes, at-deadline tap, late timer, double tap, tab hide and resize abort tests |
| E | Storage and consent, then summary and CSV, then print | Verify the Stage E fixture, all timeouts, A/B selection, failed writes and deletes, export and a single grayscale A4 sheet with unclipped English text and cut guides. |
| F | Worker and readiness, then browser tests and rehearsal | Production preview, prime, go offline, reload all views, play, complete and save, reload same ID, export, clear and verify after reload. Repeat without consent, with storage blocked and with the server stopped. |

### Device checks

| Target | Evidence to collect |
|---|---|
| Windows Chrome or Edge, actual projector and stereo earphones | Launch the production preview, connect display, recheck output, change modes mid-glide, stop during loading and refresh each hash offline. |
| Actual demo phone | Prime its HTTPS origin separately. Test one-handed Stop, screen lock and return, rotation during a trial, playback after a new gesture, local save, offline reopen and clear. |
| WebKit if targeting iPhone | Exercise interrupted playback and both automation cancellation paths. Check storage denial and reopen in the actual browser or installed mode used on stage. Record any unsupported path. |
| Release change | Prove that a tone-only install upgrades to a cached story on the next release without deleting the opted-in record. Verify an incomplete update leaves the previous shell usable. |

Run three disconnected rehearsals on the presentation setup. Include a closed-tab reopen and a pass with the preview server stopped after priming. Record browser, device, release and any failed check. If only a running local server works, describe the demo as local.

Keep the main demo independent of external services. Defer paired tasks, clinical sync, accounts, automated adjustment, volunteer features and extra content until there is field evidence. The first extension points are the content dictionary, audio source provider, versioned protocol and storage adapter. Do not build inactive infrastructure.

**Release decision** — label a tone-only rehearsal as a signal demonstration. A story demonstration needs a real reviewed recording, intelligible playback on the actual device and a matching printed excerpt. Capture one consented observation and the design response separately from the app. Record a fallback video only from working software.
