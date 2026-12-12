# Edam · Build and demonstration plan

**TechX CogniCraft 2026 · Track 01 · Solo prototype · 18-hour constraint**

**The question to build around**  
Can someone with left spatial neglect after a stroke use a familiar Malayalam story and a simple cue to find the start of a line on a page?

**The memory to leave with the judges**  
They hear a voice travel left, see where the sound lands, and hold the same marker against a real page. When the screen goes dark, the marker stays.

This is a plan. The app, recordings, tests, interviews and partnerships are still to be made. Use the [pitch and rehearsal guide](EDAM-PITCH.md) for exact stage actions, speaker notes and fallback lines. Only the pitch uses a clock. Build in the dependency order below.

## 1 · What to commit to

Use the final, smaller direction in *Edam Hackathon Strategy.md*. Make one deliberate simplification beyond it. Run the complete demonstration on one device with a static Next.js app. The browser does the audio processing, stores the run and generates the report. Leave the server off the critical path.

| Priority | What belongs here | Evidence of completion |
|---|---|---|
| **Must work** | One original Malayalam clip, English/Malayalam controls, centre versus moving playback, stop, a left-edge marker, a source-position arc and real stereo meters | The same voice moves with the network off. Switching back to centre leaves the voice audible. Stopping silences it. |
| **Must work** | One optional four-position tap activity, the latest run saved locally, a plain review screen and a matching paper reading strip | A new tap changes the review. Reload preserves it. The strip fits a real page. |
| **Must demonstrate** | One concrete home task, a real usability observation if obtainable, an honest account of what changed, and an owner for the next step | The pitch can stand even if every tap is fast and every target is hit. |
| **Add after that path passes** | Slow sweep, second clip, downloadable CSV, eight-target paired comparison in a separate test view, polished A4 PDF | Each addition still passes the offline rehearsal. No new dependency on stage. |
| **Defer** | Clinic accounts, sync, longitudinal charts, automated changes to the sweep, live radio feeds, referrals, dining and doorway applications | These introduce extra people, data or safety questions without helping demonstrate reading. |
| **Remove from the strategy** | Left-side fog, performance guarantees and a prewritten improving patient history | Dimming targets changes visibility. It cannot simulate a person's experience of neglect. A staged recovery curve tells the judges nothing about the prototype. |

**Cut order if the build gets difficult** — lose the second clip, then CSV, then paired trials, then the PDF download. Keep a physical strip even if you prepare it by hand. Keep playback, stop, visible signal evidence and a truthful result. A single well-tested language recording is enough.

### Event fit and evidence

The [event listing](https://luma.com/opt4pve5) explicitly includes attention in Track 01. The [organiser site](https://techxcognicraft.vercel.app/) also highlights neurodivergent users, an individual build, and transfer to a presentation venue after the ferry. Lead with **spatial attention during reading**. Ask a mentor whether acquired attention difficulties are within their intended audience. Avoid implying stroke is specifically listed. Design for ferry conditions and a presentation room. The SHIFT questions below come from the supplied notes, without assuming a published scoring formula.

| Evidence | Defensible use in the pitch | Limit |
|---|---|---|
| [NICE NG236, recommendations 1.5.3–4](https://www.nice.org.uk/guidance/ng236/chapter/Recommendations) | Visual inattention can affect daily tasks. A coloured line at the page edge is an example of a scanning aid. | Edam's tap task cannot assess the condition or replace a standardised assessment. |
| [Nef et al., JMIR 2025, Neglect Radio](https://www.jmir.org/2025/1/e82442/) | In a study of 37 healthy listeners, HRTF motion was rated more realistic than volume-only motion. Ten volunteers evaluated usability. | The study did not test recovery in stroke survivors. Edam uses its own browser implementation and timing. |
| [Geiser et al., 2025, matched inpatient study](https://pubmed.ncbi.nlm.nih.gov/40085736/) | A separate non-randomised study of 30 inpatients gives a reason to investigate moving sound alongside care. | A supervised, multiweek intervention cannot validate a short home demo, Malayalam narration or this combined design. |

The **hypothesis** is that someone might want this pairing in an existing routine. The **known engineering question** is whether the system renders an audible cue reliably offline. The **field question** is whether someone can set it up and would choose it again. Keep those three answers separate.

## 2 · Who uses it and what they do

Design for a Malayalam-speaking adult already identified by their care team as having left-sided spatial inattention after a stroke. Imagine a shared phone, one available hand, patchy connectivity and a newspaper at breakfast. That is a design scenario to test. No one has been interviewed for this plan.

| Person | Decision or need | Design consequence |
|---|---|---|
| Reader | “I want to start my story and stop whenever I want.” | Start and stop near the centre or right, no small left-only controls, no score on the listening screen. |
| Family member | “Can I set this up once and leave it ready?” | One locally available story, a stereo check and a strip that can stay in the newspaper. |
| Occupational therapist (OT) | “Can I see exactly what happened?” | Show tap counts, timeouts, input type and trial conditions. Let the OT decide whether the idea is appropriate. |
| Potential payer | “What do we need to supply per household?” | Existing phone, compatible stereo output and print. Obtain local prices for missing items, adapter, print and support before quoting a total. |
| Maintainer | “Who fixes a broken update?” | Builder owns the prototype, versioned static release, last working copy, test checklist and content rights. Agree a clinic owner before a wider pilot. |
| Community or peers | “Would this be comfortable to use around others?” | Ordinary story-player appearance, no public patient label, private review and the option to use only the paper. |

### Normal use and the stage shortcut

1. **First setup.** A helper opens the app while connected, selects Malayalam, waits for the story and interface to be available locally, and tries the left and right channels. Ask the listener about comfort at a low volume. If stereo is unclear, offer centred listening or paper. Skip directional claims.
2. **Listen.** The reader presses one large play button. The story starts, the source moves right to left and the marker becomes more prominent at the left. The reader can pause, stop or return to centre. The optional technical view shows the arc and channel meters to the panel.
3. **Use the page.** Lay the same patterned strip beside the first word on a real page. The reader can finish here. A check-in is never a gate to listening or printing.
4. **Try a short check-in by choice.** Explain the task, allow a practice tap, then show one identical target at a time. End with “Done”. A separate review opens only by choice.
5. **Review together.** A helper can inspect the latest activity on that device with permission, clear it or explicitly export it. The next visit opens on the player. No clinician receives anything automatically.

**On stage**, set up before the pitch, show the player and check-in, then finish the live portion with paper. This keeps the physical object as the last image. If a judge declines the earphones or tapping, demonstrate yourself.

## 3 · Architecture and stack rationale

**One app, four views, two independent local stores.** The asset cache answers “Can it start without a network?” IndexedDB answers “What happened in the last check-in?” Neither depends on a remote service.

```mermaid
flowchart TB
  subgraph Prepare["Prepare once"]
    A["Reviewed mono story, local font, labels and print layout"] --> B["Next.js static build and asset manifest"]
    B --> C["HTTPS host or laptop localhost"]
  end
  subgraph Device["Demo device · same browser and origin"]
    C --> D["Service worker and Cache Storage"]
    D --> E["React shell · listen / check-in / review / print"]
    E --> F["Story buffer → HRTF panner → master gain"]
    F --> G["Stereo earphones"]
    F --> H["Splitter → two analysers → L/R meters"]
    I["Audio clock and trajectory"] --> F
    I --> J["Angle arc and left marker"]
    E --> K["Optional timed tap activity"]
    K --> L["Completed run → IndexedDB"]
    L --> M["Summary → review and optional CSV"]
    E --> N["A4 layout → physical strip"]
  end
```

### What each technology earns

| Technology | Exact job | Why it fits Edam | What the judge can verify |
|---|---|---|---|
| **Next.js App Router, static export** | Build a single entry page with four hash views, `/#listen`, `/#checkin`, `/#review`, `/#print`. Prebuild the shell and assets into `out/`. | Keeps the strategy's React stack and has one page to cache. It avoids a server process for each session. Next.js itself is optional if the builder is already faster with Vite. Choose once. | Reload from the same URL with networking disabled. |
| **React + TypeScript** | Switch screens, disable invalid actions and represent playback, trials and results as explicit states. Keep the audio engine outside React renders. | A timeout, a tap and a view change can arrive together. Typed outcomes and one state transition prevent double counts. | Stop mid-run, reopen and see the last completed result unchanged. |
| **Tailwind CSS + small print stylesheet** | Use shared dimensions, contrast, focus styles and large controls. Use millimetres and `@media print` for A4. | Phone controls and a physical strip have different sizing needs. Reuse the same marker pattern in both. Plain CSS alone also works. | Read at larger text size and compare the printed edge to the on-screen marker. |
| **Web Audio API** | Decode one local mono clip. A `PannerNode` in HRTF mode uses direction-dependent filtering to produce spatial cues for two ears. `GainNode` controls level. | Motion is generated live from one recording. The user can change direction or centre without another file, cloud inference or streaming. HRTF means head-related transfer function. | Switch centre → motion on the same phrase. The audible direction depends on listener, headphones and device. |
| **ChannelSplitterNode + AnalyserNode + SVG** | Sample actual left/right output in the graph. Draw both meters and a separate arc from the requested angle. | Makes sound processing intelligible to everyone who cannot wear the earphones. SVG is sufficient for a dot, arc and text. | Meters respond to the voice and settle in silence. The arc describes the source position the app requested. |
| **Service worker + Cache Storage + web manifest** | Save the built page, scripts, styles, font, audio and print assets after first load. The manifest supplies app name and icons. | The ferry can lose signal. A manifest or home-screen icon alone does not cache files. | Reopen offline after one successful setup. |
| **IndexedDB** | Keep a versioned record of the latest completed run with its individual trials, using a single transaction. | Same-device review works without an account, server or sync conflict. Data can still be lost if site storage is cleared. | Refresh to see the same run ID, then clear it deliberately. |
| **Local print and optional CSV** | Use the browser's print dialog and a generated Blob download. | Paper and review remain available without uploading a record or operating a PDF service. | Hold a strip, then open the downloaded CSV if asked. |
| **Node.js + npm, Vitest and Playwright** | Develop and build, unit-test calculations with a fake clock, then automate a production offline walkthrough. | Logic tests catch scoring mistakes. A real browser catches cache, navigation and reload errors. | Keep a test log. Verify audibility manually on the actual headset too. |
| **Manus and Codex during development** | Manus can draft research notes, story variants and pitch material. Codex can implement and test the app. A person approves content, language and claims. | The app has no dependency on live AI, API keys or credits when presenting. | Bring one actual input, output, correction and resulting asset to explain the AI contribution. |

**Why no FastAPI, PostgreSQL or Next API routes in the demo?** The writer and reader are on the same device. A backend would add identity, access control, consent, hosting and conflict handling before it solves a user need. The chosen [static export](https://nextjs.org/docs/app/guides/static-exports) cannot handle per-session server writes. Do not pair it with a live POST route. This is real local processing and persistence, with no cross-device sync.

**When to revisit it.** If an OT needs another device to see a record, first validate consent, access, retention and deletion with the pilot site. Then consider one authenticated service, per-site access controls, a local outbox and a database keyed by run ID. Retrying an upload must not create a duplicate. A link or guessable alias alone must never grant access.

## 4 · Implementation in dependency order

Complete a step when its exit check passes. Do not expand scope while a preceding check fails.

### A · Validate the routine and prepare one coherent asset set

- [ ] Put a page and a strip in front of a Malayalam reader. Ask where they would place it. Ask a caregiver or OT about an actual routine and what might make headphones unwelcome. Capture an observation before polishing the UI.
- [ ] Prepare one original, permission-cleared, calm Malayalam spoken clip about a Kochi boat arriving. Aim for 35–45 seconds with speech early and across the left arrival. Prefer an understandable human recording over an unreviewed synthetic voice. No backing music or radio rip.
- [ ] Keep a short large-print excerpt of that same story on the demonstration page. The first phrase the judge hears should be the phrase you point to on paper. English gloss for the presenter only, such as “At the jetty, the first boat arrived.” Have a fluent speaker check the final Malayalam.
- [ ] Draft a plain A4 strip with a dark vertical rule, an amber band and a distinctive shape visible in grayscale. Check the print against an actual book. The Malayalam in the strategy contains damaged characters. Retype and review it instead of copying it.
- [ ] Record version, source, permission, language reviewer and waveform channel count for the clip. Store text labels locally. A short generated chime can test routing while the recording is being prepared.

**Exit** — the same story, first line and marker are recognisable on paper and screen. Any unverified text or quote stays out of the pitch.

### B · Establish one runnable shell

```text
edam/
  src/app/              layout, single page, manifest, globals and print CSS
  src/views/            Listen, CheckIn, Review, PrintKit
  src/audio/            engine, trajectory, channel levels
  src/checkin/          reducer, target schedules, summaries
  src/storage/          latest run, clear, optional CSV
  src/content/          ml and en labels, story metadata
  public/               local font, mono MP3, icons, optional PDF
  scripts/              generate versioned service worker from built files
  tests/                unit fixtures and production offline walkthrough
```

- [ ] Configure `output: 'export'` and one client-side view switch. Read browser APIs after mounting. Hash navigation leaves the same entry document in use. On view exit, stop audio and cancel trial callbacks.
- [ ] Use warm paper, dark text and a shape-plus-colour marker. Aim for 56 CSS-pixel controls and strong contrast. Keep pause/stop and language switching reachable without finding the left edge. Use real buttons, visible focus, language tags, generous Malayalam line height and a locally licensed font.
- [ ] Use familiar icons with text, short instructions, an optional spoken introduction and no required login. Allow reduced visual motion and a static marker. Hide technical meters in normal use. Label the optional view “How sound moves”.
- [ ] Test at phone width, large zoom and on a projector. Keep key controls visible. Do not claim a WCAG rating from target size or colour choices alone.

**Exit** — each view is reachable from the keyboard and by touch. Back, stop and reload never leave a hidden sound playing.

### C · Prove signal processing before polishing graphics

1. On a play gesture, create or resume one `AudioContext`. Load the complete local audio file, decode it once and inspect its channel count. Keep the decoded buffer and create a fresh buffer source on each start. Preserve the offset on pause. Stop resets it.
2. Route source → HRTF panner → master gain → output. Tap the master gain in parallel into a two-channel splitter and two analysers. Do not route the analysers back to output and double the sound. Start quietly with a short gain ramp.
3. Use a listener looking down negative Z. For angle θ in radians, set `x = sin(θ)`, `y = 0`, `z = -cos(θ)`. Right is positive, straight ahead is zero, left is negative. Keep radius constant. A centred reference uses the same graph with θ fixed at zero.
4. **Demo defaults, subject to listening tests.** Sweep +60° to −60° in 5.6 seconds, hold for 1.6, and return in 0.8 for an 8-second cycle. Smooth each ramp with `u²(3 − 2u)`. One crossing is at 2.8 seconds. If the return feels abrupt, lengthen it or fade back to centre. The optional slow setting stretches the cycle to 12 seconds without slowing speech. These are presentation parameters, never a prescription.
5. Use the audio clock to schedule position changes. Entering motion mode starts a fresh sweep even if the story is already playing. Ease into the right starting position. Derive the SVG position from the same trajectory and elapsed sweep time. Use animation frames for drawing only. Light the patterned edge when the requested angle is at or beyond −45°. Avoid flashing. When stopped, cancel schedules, reset markers and clear meters.
6. On each channel, read time-domain samples, compute `RMS = sqrt(sum(sample²) / sampleCount)`, and smooth the visible bar. Label them “L/R signal” and the arc “Virtual source”. The bars describe the browser signal before hardware mixing. They cannot prove what the person heard or where they looked.
7. Check stereo separation with known hard-left and hard-right prompts before demoing HRTF. Reversed earphones, system mono, an adapter or a projector audio switch can change the result. If HRTF fails, show a labelled ordinary stereo pan only if implemented and tested. Otherwise show the visual path and explain the limitation.

**Exit** — start, pause, resume, centre, move and stop repeatedly. There is no doubled sound. With eyes away from the arc, a listener can describe the direction or you record that the setup failed. Use actual feedback to choose the setting.

### D · Make the check-in interpretable

This is a demonstration of how interactions are recorded. A tap depends on vision, understanding, motor control, hardware and practice as well as attention. It does not measure gaze, diagnose neglect or score recovery.

**Default stage run** — four targets, one in each horizontal band. Use 12.5%, 37.5%, 62.5% and 87.5% of the usable width at the same height. Call them far left, near left, near right and far right. Keep target size, brightness and background identical. Choose a fixed mixed order such as near right → far left → far right → near left. No dimming, moving targets, hidden hitboxes or scoring by colour.

- [ ] Stop story playback before starting. Give one plain instruction, “Tap the circle when it appears.” Offer a practice tap outside the record. The four-target default is a **quiet** run. Label it accordingly. It is separate from the sound demonstration.
- [ ] Use the transitions `ready → practice → gap → visible → hit | timeout → gap → … → complete → saved`. A stop, tab hide or disruptive resize aborts the run. No timeouts accrue in the background.
- [ ] For each target, timestamp the rendering frame with a monotonic clock. Allow 3.5 seconds and about 250 ms between targets. Four complete timeouts take at most about 15 seconds plus instructions and practice. Use one trial ID and settle it once, checking elapsed time even if the timer callback is late.
- [ ] A correct activation before the deadline records a hit and elapsed milliseconds. Other taps leave the target visible. A timeout stores a null latency. Keyboard participation is welcome, but mark input method and never combine keyboard and touch comparisons. A person can skip the whole task.
- [ ] Show “Done” and a separate “Review this run”. Use four labelled columns with counts and approximate response time. Do not grade performance. If a band has a single observation, show its actual result instead of a percentage or trend.

**Optional paired exploration only after the default is stable** — two blocks of four, one target per band in each. Compare the same centred phrase with the same moving phrase. Restart the same audio segment for each trial, present the target at the same elapsed point, e.g. 2.8 seconds, then allow the same deadline. Balance order across runs and log it. Keep volume settings, target visibility, visual marker and layout constant. Hide technical visuals in both. Do not trigger a left sound only for left targets. Abort a block if the sound fails. A full comparison can exceed 50 seconds. Leave it for questions. Learning, order and the tiny sample preclude an efficacy claim.

**Exit** — a genuine miss, zero misses and all misses each produce truthful, readable output. Tapping twice, switching tabs and stopping at the deadline never create duplicate or fabricated events.

### E · Connect real events to review and print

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

- [ ] Keep raw trials as the source of truth. Validate a complete run, replace the latest demo record atomically, then show “Saved on this device”. If storage fails, show “Session only”. Never silently show an older run as current.
- [ ] For each side and condition count presented, hits and timeouts. Timeout fraction = timeouts / presented when presented > 0. Compute median response over hits only. Empty groups display “—”. Never convert a timeout to 0 ms or 3,500 ms. Omit comparative claims even when numbers look better.
- [ ] **Unit fixture only** — far left timeout, near left 820 ms, near right 610 ms, far right 730 ms. Left has 1 of 2 hits with a median of 820 ms. Right has 2 of 2 with a median of 670 ms. All timeouts yield no median. Do not load the fixture as the live run.
- [ ] On a shared device, store no names, contact details, microphone data, video or diagnoses. Ask before retaining a volunteer's run, allow in-memory use and show a clear action to erase the saved run. Keep fixtures out of production. If CSV is added, include run ID, protocol, condition, target, outcome, input and latency. Export only on request.
- [ ] Render an A4 portrait sheet with cut guides, a left-edge strip, a sample line and a brief bilingual placement cue. Use dark and patterned boundaries that survive grayscale. Print at actual size and check margins. A physical spare covers a printer failure. Keep claims limited to the reading example.

**Exit** — verify the displayed run from its underlying events, reload and confirm the ID, clear it and see an empty review. Place the cut strip beside the same first word heard in the story.

### F · Prove the system survives the venue

1. Produce a static release. Define project scripts so `npm run build` runs the Next build and then generates a versioned precache manifest and worker from the emitted assets. Use a preinstalled static file server via `npm run preview` for `out/`. Do not depend on downloading a tool on stage.
2. Serve from HTTPS or laptop localhost. Install the worker at the origin root. Cache the entry HTML, hashed scripts, styles, local font, icons, manifest, complete MP3 and any PDF. Retrieve the entire MP3 for decoding to avoid depending on streamed byte ranges. Keep optional assets from blocking core installation.
3. Show “Offline ready” only after the page is controlled, critical entries are verified and the story decodes. Report save capability separately. Cache names include a release version. Freeze the rehearsed release and avoid changing workers mid-demo.
4. Prime **each** device and origin. A laptop localhost page and a phone HTTPS page use different caches and stores. Opening a plain LAN IP over HTTP on a phone is an unreliable route to the worker. Keep a tested HTTPS installation on the phone and a local copy on the laptop.
5. Disconnect, close the tab, reopen in the same profile, refresh, listen, stop, tap, review, refresh, print-preview and erase. Repeat with the local server stopped after priming to test the cache itself. Re-enable the local copy as a backup. Run the entire path successfully three times.

**Exit** — a fresh offline reopen succeeds on the actual pitch device. If only a running laptop server works, describe it as a local demo and omit the offline-reopen claim.

### Release checklist

| Test | Pass condition | If it fails |
|---|---|---|
| Headset and projector together | Stereo check passes after the display is plugged in | Reselect output, use tested phone or explain visual-only demo |
| Quiet or silent clip section | Real meters fall even while the requested position changes | Fix analyser wiring, never animate fake levels |
| Large text, one hand, keyboard | Play, stop and exit remain reachable and readable | Remove secondary controls from the main view |
| Missing asset or blocked audio | Clear retry, no false “playing” state | Use known local recording or labelled recording of earlier demo |
| Deadline, double tap, aborted run | Exactly one outcome per completed trial, no ghost misses | Keep the previous run clearly dated or identified, omit broken check-in |
| Storage denied, offline reload | Accurate persistence message, no implied upload | Demonstrate in-memory review, disclose the limit |
| Printed copy | Legible Malayalam, correct left edge, no clipping | Precut strip and verified printed story |
| Dry run | Finish before the bell with one setup, one app view sequence and one physical handoff | Cut extras before cutting the real observation or closing ask |

## 5 · Human evidence, ownership and handoff

**Sensing** — ask a caregiver, OT or peer with relevant experience for permission to take anonymous notes. Ask “Tell me about the last time reading at home became difficult”, “What did you do next?” and “What would make you put a tool like this away?” Avoid leading with a sales pitch. Distinguish a peer opinion from a caregiver's experience.

**Harmonising** — show the paper first. Ask them to place it, then start the story and stop it unaided. Ask where the sound ended before showing the arc. Observe hesitation, reach, language, comfort and desire to repeat. Make one change because of the observation, and ask someone to retry the same task. Keep a before and after screenshot. No patient testing is needed for the demo.

**Transforming** — propose an OT-led review and a consented usability pilot if the care team finds the design appropriate. Track voluntary reuse, setup help, reasons for stopping and preference among paper, audio or both. A future adoption measure could be the fraction of consenting households choosing to use the aid again on a different day within a week. Report the denominator and household support. This cannot measure clinical recovery.

| Fill only from real encounters | Observation 1 | Retest or observation 2 |
|---|---|---|
| Role and permission to quote | | |
| Task attempted and help needed | | |
| Exact words or explicitly labelled paraphrase | | |
| Unexpected difficulty or preference | | |
| Design change and what happened after it | | |

**Monday ownership proposal** — the builder maintains the release and documentation. Approach a Kerala OT team such as [Renai Medicity occupational therapy](https://www.renaimedicity.org/occupational-therapy/) for critique of the reading task. This is an example prospect only. Ask the site who would check language and content, print replacement strips, handle support and cover costs. An open-source licence does not create a maintainer. Confirm rights before distributing the recording or font.

### Useful work for Manus and Codex

| Deliverable | Input and requested output | Acceptance criterion |
|---|---|---|
| Manus evidence brief | Give the three papers/guidelines above. Request a short table of population, method, finding, limitation and source URL. | Check every quote, sample and conclusion at the source. No claimed hospital partnerships. |
| Manus content draft | Request two original short Malayalam Kochi stories with plain English gloss and a large-print excerpt. | A fluent reader chooses and corrects one. Record it or verify a generated clip and its usage rights. |
| Codex engineering | Supply this plan and one approved asset set. Implement B–F in order with unit fixtures and release checks. | Each stage has a working exit check, including audio and offline tests on the actual device. |
| Manus pitch support | Supply real observations without personal details, screenshots, the actual design change and claims table. Request three sparse slides plus a backup evidence slide. | Every claim can be traced to a source, an observation or a clearly identified proposal. |

Keep an actual record of where AI helped and what you corrected. The planning file's credit budget and output assumptions are estimates. No external job, deployment or credit spend is part of this plan.

## 6 · Perplexity ideas awaiting approval

**None of these is part of the build list, demo script or acceptance checks.** The ordinary paper strip, bilingual audio and spatial check-in already belong to Edam.

| Candidate from the Perplexity notes | Smallest useful adaptation | Trade-off and decision |
|---|---|---|
| **Picture-based medication sheet** | Borrow the illustrated layout only. A two-picture card could show the strip beside the first word and a hand moving the strip to another page. No medical content. | Best fit if a reader struggles with placement. One print asset, no runtime changes. Check comprehension without explaining the drawings. |
| **Aphasia conversation partner** | A user-controlled picture card could tell a helper “Please give me a moment” without speaking. | Useful only if someone describes pressure to answer. More controls can also distract. No microphone, live transcription or caregiver monitoring. |
| **Fatigue state freezer** | Offer an explicit bookmark that resumes the story after closing the app. | Consider only if interrupted listening is common and the stories get longer. Shared devices complicate stored preferences. Skip passive fatigue detection. |

Do not mix tremor filtering into timed trials, a dyslexia mask into target visibility, or volunteer dispatch and time credits into the reading flow. They change the task or create dependencies the core demonstration does not need.

### Technical references for the builder

[Next.js static export](https://nextjs.org/docs/app/guides/static-exports) · [Web Audio PannerNode](https://developer.mozilla.org/en-US/docs/Web/API/PannerNode) · [Time-domain analyser data](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/getFloatTimeDomainData) · [Service worker setup and lifecycle](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers) · [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
