# Edam | Verification checklist · 13 December 2026

## Local candidate after fixes

**Branch** `fix/edam-audit` · **App commit** `5d9eeaf` · **Tested export** `edam-release-e2d85c37cdf243e6d1`. These results apply to the local static build. The Manus site below still needs a new deployment and its own checks.

TypeScript, static export, 7 unit tests and 42 Chrome browser tests passed. See the [web workflow](EDAM-WEB-WORKFLOW.md) and [four-minute rehearsal](EDAM-LIVE-AND-VIDEO.md).

| Check | Local evidence |
|---|---|
| [x] U1–U3 · controls | Play is centred or right of centre. Stop remained visible and clickable with a local recording and the drawer open at widths of 320, 390, 640, 1024 and 1280 px. The 56 px volume slider, early headphone hint, one navigation menu and stacked mobile Review were checked. The expanded story view fits 1280 × 720. |
| [x] A1–A2 · audio | Navigation stops sound and preserves the selected recording, mute, speed, captions and motion in the tab. Ear Check pauses narration until Resume. An invalid replacement clears the prior audio and cues. |
| [x] Narration and captions | Locally generated Kokoro English narration, 22.84 seconds, mono 44.1 kHz. Chrome displayed all ten cues in transcript order, measured both directions and silence, and ended at Replay. Three warm starts showed button feedback in 7–9 ms and crossed 0.001 RMS in 132–141 ms. The first start took about 748 ms to cross that threshold during concurrent testing. These are desktop browser timings. |
| [x] C1–C3 · check-in | Keyboard Stop retains focus. Cancelling resets consent. An unchanged target area survives a cosmetic resize. Geometry changes, hiding the page and navigation discard incomplete trials. |
| [x] D1–D2 · data | A second tab can replace or clear the saved result without leaving a stale selection. Denied storage stays distinct from an empty record. An unsuccessful write keeps the new result in memory. Wait for **Saved run cleared.** before reloading after a deletion. |
| [x] Print and local files | TXT, SRT and VTT load locally. A paired recording and transcript update the paper excerpt. Audio alone produces a generic guide. Both A4 PDFs fit one page. Grayscale proof inspected. Filenames stay outside the printable sheet. |
| [x] F1–F3 · offline | A stalled optional file leaves the shell available. Removing both caches triggers the labelled tone. Retry restores the checked MP3. An upgrade from a tone-only worker kept the saved ID. A later broken install left the working release available offline. |
| [x] Three automated disconnected runs | Chrome 158 on Windows, fresh profiles, separate temporary servers. Primed online, closed the tab, stopped each server, disconnected and reopened. All four hashes, the moving story, practice and four trials, CSV, reload and paper worked. A saved run with one timeout survived until confirmed deletion. A temporary run disappeared on reload. A blocked store with four timeouts kept CSV available and all timeout timings blank. |
| [x] Browser without Web Audio | Playwright WebKit 27.2 on Windows lacked the Web Audio API. The fallback explained how to listen elsewhere and opened the paper guide. Offline reload, taps and saved ID persistence worked there. |
| [ ] Presentation setup | Verify actual headphone direction, intelligibility, comfort, projector output, phone locking and rotation, iPhone Safari if used, and one physical print. Rehearse on the equipment going on stage. |
| [ ] Published release | After publishing, close old tabs, verify the new worker, play online, reopen offline and repeat the save, export and clear checks on the deployed origin. |
| [ ] Reader evaluation | Observe intended readers and record feedback with consent. Engineering tests establish no clinical effect. |

## Original hosted audit · before these changes

The following findings describe the earlier deployment. Keep them as reproduction steps for the next hosted comparison.

[Published app](https://edamapp-dtvdcdgy.manus.space/#listen) · GitHub dev `8e334a3` · Manus staging `6958a1b` · observed cache `edam-release-493f4be267e064310f`

**Verdict — usable for a rehearsed desktop demonstration. Revise before independent patient use.** The audio, optional interaction, local review and paper handoff are real. The design still assumes the listener will find a control on the left, remember their settings and recover from unexpected state changes.

### Evidence

- Clean, signed-out Chrome 158 on Windows reached the public page over HTTPS. All 49 tracked files matched in the local Manus staging snapshot and dev. The live site was tested separately. No third-party runtime origin appeared during the observed page load and playback.
- Local type check and static build passed. **7/7 unit tests, 22/22 local browser tests, 21/22 hosted browser tests.** The live failure was an incorrect assumption about missing audio. See F2 below. The other faults came from additional manual and scripted checks outside the suite.
- Browser tests used disposable profiles and automated taps. Timing values are test data. Phone and projector views were simulated using viewport sizes. No patient testing, hearing assessment, physical printer or real-device sign-off.

### Checklist against our agreed workflow

| Commitment | Result | Verification |
|---|---|---|
| English, direct Listen, no account or mandatory task | Pass | Guest access, one tap, no static paragraph or story badge in the player. |
| Person can readily find and stop playback | **Fail** | Play and Stop sit in the left quarter on desktop. Phone scrolling hides them. See U1–U2. |
| Play, Pause, Resume, Stop, Replay, Escape, Menu | Pass | Normal playback and delayed-load cancellation work. Changing views stops sound. No auto-resume. |
| Centre, Moving R→L, Standard 8s, Slow 12s | Pass | Actual moving source and stereo measurements. Ten mode changes kept one source. Sampled slow path reached +60°, centre, −60° and returned. |
| Ear Check, volume, reduced motion | Partial | Isolated left/right outputs and real mute verified. Reduced motion hides the arc. Settings reset on route changes. An ear check during playback ends the story and leaves Play. |
| How sound moves | Pass | Virtual source, L/R signal and marker at −45°. Real signal falls to zero during silence. Expanded view fits 1280×720. No tracking of gaze or attention. |
| Narration and captions | Partial | Bundled 28.5 s Microsoft Zira mono English MP3. Captions disappear during pauses and on Stop. Sarvam and the replacement narration were discussed but never supplied or integrated. The existing voice remains a presentation weakness. |
| Import audio plus TXT, SRT or VTT | Partial | All three formats display. TXT timing is estimated. Loading a valid new source clears old captions. Invalid replacement can replay the previous file. No persistent custom story. |
| Optional quiet practice and four taps | Pass | Practice excluded. Fixed near right → far left → far right → near left. Double-tap and deadline guards pass. Cancel and hide discard partial results. No directional marker during the task. |
| Stable and accessible check-in | **Fail** | Target steals Stop focus. A cosmetic resize cancels the run. See C1 and C3. |
| Save off by default, local data only | Partial | Fresh visit defaults off. Session-only result disappears on reload. Cancelled attempts retain opt-in. Storage denial keeps the current result downloadable. |
| Review, hit-only side median, no invented results | Pass | Known fixture passed. Live mixed hit/timeout run excluded the timeout. Live four-timeout run showed 0/2 per side and dashes. No diagnostic grade. |
| Saved A / temporary B, CSV, clear | Partial | Selection, explicit download and confirmed deletion work in one tab. Offline CSV contained four ordered rows with empty input and time for timeouts. Cross-tab deletion and blocked storage give stale or misleading status. |
| Paper handoff | Partial | One-page grayscale A4 PDF with readable text, cut guide and chevrons verified. Printed notch differs from the screen rail. The page always uses the default story, even with imported audio. Physical print and newspaper handoff untested. |
| Offline operation | Partial | After priming, closed the live tab and reopened offline. All four hashes reloaded. Story, save, ID match, CSV and clear worked. Optional MP3 faults below. |
| No cloud API, clinician backend or login | Pass | Web Audio and IndexedDB were the chosen local design. No remote database, history or account was promised for this version. |
| Three-to-five-minute pitch | Partial | The sequence is demonstrable. No verified three-run rehearsal, current full walkthrough film, real listener feedback or therapist endorsement. The Manus concept clip illustrates the idea. It is not user evidence. |

### Faults and acceptance checks

**First priority — fix before handing the app to a listener.** Reproduced on the published site.

| ID | Reproduction and impact | Acceptance check | Code |
|---|---|---|---|
| U1 | At 1280×720, Play/Stop centre x=333 (26%). At 1024×768, x=234 (23%). The primary action sits on the side the design expects may be missed. | Keep the left rail and simple two-button player. Put the main action near centre or centre-right. Verify discoverability with intended readers. | `src/app/globals.css` .stage, .controls |
| U2 | At 390×844 open How sound moves, scroll to the meters. Stop is at y=−175.5, completely outside the viewport. | Keep a reachable Stop while playing, including with a drawer open, zoom and a local file loaded. | `src/app/globals.css` mobile layout |
| A1 | Mute, enable Reduce motion, choose Centre and Slow, visit Review, return to Listen. Volume is back at 80%, moving 8 s, manual motion reduction off. No autoplay, but the next Play is audible. The imported recording is also lost. | Preserve session settings and source across views. Require an explicit action to restore defaults. | `src/views/Listen.tsx` initial state, `src/app/page.tsx` view switch |
| A2 | Load recording A and caption A. Import invalid B. Press Retry. A plays with its old caption. | Retry must identify and retry B or request a new file. Never silently replay A. | `src/audio/engine.ts` useFile and play |
| C1 | After tapping the first circle, focus Stop during the gap. The next circle takes focus. Enter advanced to “3 of 4” instead of cancelling. | Preserve explicit Stop focus. Enter must cancel. Escape should continue working. | `src/views/CheckIn.tsx` target.focus |
| C2 | Check Save, start, then Stop. The box stays checked. Completing the next run without touching the box saved it. | Reset consent after cancellation and verify that a second person cannot accidentally replace a previous record. The incomplete attempt itself was not saved. | `src/views/CheckIn.tsx` save state |

**Second priority — reliability and clarity.**

| ID | Observation | Acceptance check |
|---|---|---|
| C3 | A 1280×1200 → 1280×1199 viewport change cancelled the activity while the arena stayed exactly 1006×290 at the same position. | Abort only when usable target geometry changes. |
| D1 | Save in A. Clear in B. A still said “Saved on this device” and allowed download. Reload confirmed the stored record was gone. | Revalidate on focus or page restore. Invalidate stale saved selections across tabs. |
| D2 | With IndexedDB denied, Review initially said unavailable. Complete and discard a temporary run and it says “No check-in saved.” | Maintain unavailable separately from empty, including after discard. |
| F1 | A simulated 14.5 s stall of the MP3 on the published origin left the worker installing after 12.5 s with 16 shell entries, no controller and “Online only”. It recovered after the forced media failure. | Bound or decouple optional media so a stalled MP3 cannot hold shell installation open. See `scripts/generate-sw.mjs` install. |
| F2 | Hosted test `offline.spec.ts:32` deleted the worker's MP3 entry only. Chrome still played narration from its HTTP cache (90-day max-age), so the expected tone label never appeared. Clearing both copies produced the correct labelled fallback. | Fix the test setup to remove both copies in an isolated test profile. This failure alone does not mean audio was silent. |
| F3 | After both copies were cleared, Retry recording online played the story but did not refill the worker cache. Dropping the HTTP copy again left only the tone offline. | Cache a successful complete MP3 retry, verify decoding and storage, then restore the story-ready badge. See the worker fetch handler. |
| U3 | Settings and status text are about 12 px at 1280×720. Volume input height is 32 px. Review pushes CSV and Clear partially below the fold. Phone Review has a narrow grid and no separate labelled list. | Enlarge secondary controls and text, give the slider a 56 px interaction area, and prioritise readable results over the long run ID. |

### UI and missing options

- **Keep** the high-contrast Play button, the uncluttered caption area, the quiet single target and the measured sound drawer. Pause being disabled before playback is correct.
- **Change** the empty desktop card and left-biased layout. The controls panel competes with Play. Move infrequent setup into an optional section, keeping Ear Check easy to find. Desktop Menu duplicates the four visible navigation tabs.
- **Missing or hard to find** — no visible headphone/low-volume hint before the first play, no visible selected local filename, and no option to hide captions while keeping audio. The caption import appears only after a local audio load. There is no one-click swap of narration, timed text and paper content as a set. These are usability recommendations, not all original requirements.
- **Docs** — `EDAM-PITCH.md` still calls Check-in and Review previews. `EDAM-WEB-WORKFLOW.md` mentions a retired ear-check dialog. Rehearse from `EDAM-LIVE-AND-VIDEO.md` and update the references before sharing them.

### Go / no-go for the stage

**Go for a controlled desktop demo.** Use one tab and the bundled story. Check Left and Right at a low volume, prime until “Offline ready · story”, disconnect and reload. Show Centre → Moving → left hold → Stop. Run an optional check-in with your own data, match the saved ID after reload and finish with the pre-cut strip. If the story-ready label is absent, skip that claim.

**Hold patient-readiness claims.** Still outstanding are a human listening and comfort check, actual phone lock/rotation and WebKit, projector routing, physical A4 proof, release-upgrade and interrupted-update checks, preview-server shutdown, three rehearsals and observed usability with intended readers. No test establishes a clinical effect.

**Performance sample** — in a warm desktop Chrome session, three replays changed the button in 2 ms and crossed 0.001 RMS in 171–180 ms. First start took about 493 ms to cross that threshold. Those are browser measurements, not ear-level latency or a phone benchmark.
