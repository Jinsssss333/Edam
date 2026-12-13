# Edam

*TechX CogniCraft 2026 · Accessibility prototype*

> Where does the next line begin?

Edam explores a simple cue for readers with left-sided spatial neglect after stroke. Through stereo headphones, an English recording moves from right to left. A printable strip marks the left edge of a book or newspaper and can be used on its own.

**[Try Edam on Manus](https://edamapp-dtvdcdgy.manus.space/#listen)** · [Pitch deck (PDF)](docs/EDAM-PITCH-DECK.pdf) · [Demo walkthrough](docs/EDAM-LIVE-AND-VIDEO.md)

## Try it

1. Put on stereo headphones and start at a low volume.
2. Press **Play** and follow the sound.
3. Press **Stop** when you’re done.

The current build includes a collapsible **How to use Edam** guide below Play. Open **How sound moves** to compare the centred and moving voice and see the virtual source and measured left/right signals.

| View | What you can do |
|---|---|
| **Listen** | Start, pause or stop the moving cue. Set the sweep speed, check each ear, toggle captions or load local audio. |
| **Check-in** | Try one practice tap, then tap four circles as they appear. The activity is optional and runs in silence. |
| **Review** | Inspect taps and timeouts, export a CSV, or clear a saved run. A completed check-in is temporary unless you opt to save it. |
| **Paper strip** | Print the A4 sheet at actual size, cut out the strip and place it along the left edge of the page. |

For offline use, open the app online and press Play once. Check for **Offline ready · story** or **Offline ready · test tone** before disconnecting.

## How it works

- **Next.js static export** serves the four views from a single page.
- **Web Audio** spatialises the same mono recording with a head-related transfer function (HRTF). Its meters sample the stereo output.
- **A service worker** caches the app and bundled audio. **IndexedDB** keeps at most one completed run in this browser when the user opts in. The interface requires no account or backend.
- **A4 print layout** carries the left-edge cue onto a page. The saved check-in and audio player are independent of the strip.

## What we have tested

Browser tests exercise playback, the measured signals, opt-in saving, offline reloads and the print layout. A four-tap demo describes one interaction. Comfort, use by intended readers and clinical benefit remain unevaluated.

We’re seeking an introduction to an occupational therapist in Kochi to review the reading routine and help plan a consented usability evaluation. The first questions are whether readers can start and stop comfortably and which cue they choose to use again. See the [verification checklist](docs/EDAM-DEPLOYMENT-AUDIT.md) and [pitch evidence and Q&A](docs/EDAM-PITCH.md).

## Run locally

Use Node.js 24 and npm. Run `npm ci` to install dependencies. Run `npm run dev` for development on port 3001. To test the offline release, run `npm run build` and then `npm run preview`. Open the [static preview](http://127.0.0.1:3000/#listen).

Run `npm run typecheck` and `npm test` for static and unit checks. With a current build and Chrome installed, `npm run test:e2e` starts its own preview on port 3000. If a preview is already running, point `EDAM_PREVIEW` at that URL.

### Project references

- [Architecture and build order](docs/EDAM-ARCHITECTURE.md)
- [Screen and button walkthrough](docs/EDAM-WEB-WORKFLOW.md)
- [Repository rules](AGENTS.md)

The bundled English recording is a 44.1 kHz mono MP3 synthesized offline with Kokoro ONNX v1.0 int8, voice `af_heart`, at speed 0.9. If you replace it, align `src/audio/captions.ts` and the English excerpt before rebuilding. Missing audio uses the labelled built-in tone. Uploaded audio and optional TXT, SRT or VTT captions stay in the current tab. TXT uses estimated timings. [Kokoro ONNX](https://github.com/thewh1teagle/kokoro-onnx)
