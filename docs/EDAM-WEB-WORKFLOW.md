# Edam · What the judges will see

**Proposed interaction design** · [Architecture](EDAM-ARCHITECTURE.md) · [Pitch and Q&A](EDAM-PITCH.md)

## The opening frame

Open directly on **ആദ്യത്തെ ബോട്ട് · The First Boat**. Give the reader the first line, an unmistakable place to begin, and one large Play button. The left edge of this page should be recognisable when the presenter lifts the cut-out strip. No sign-in, splash screen, feature carousel or patient dashboard.

Use warm paper (#F8F7F1), deep ink (#182D31), a dark teal primary action and a narrow amber band with a solid dark rule and a distinctive triangular notch. Keep the same band, notch and first line on the printed sheet. Use a quiet original silhouette of a Kochi ferry and a few water lines in the story header. Keep the illustration static. Only the actual sound indicators move.

### Listen on a projector

```text
 Edam    Listen      Check-in      Review      Paper strip       മലയാളം / English
                                                              App cached
 ┃◀  ആദ്യത്തെ ബോട്ട്                          ┌─ How sound moves ─────────────┐
 ┃   The First Boat                       │ Virtual source              │
 ┃                                        │          Centre             │
 ┃   ജെട്ടിയിൽ ആദ്യത്തെ ബോട്ട് എത്തി.          │       . ─ ─ ● ─ ─ .          │
 ┃   At the jetty, the first boat         │ Left                 Right  │
 ┃   arrived.                             │                             │
 ┃                                        │ L/R signal                  │
 ┃   [ Centre ] [ Move right to left ]    │ L  ░░░░░░░░░░░              │
 ┃                                        │ R  ░░░░░░░░░░░              │
 ┃        [ ▶ Play ]   [ ■ Stop ]         │                             │
 ┃                                        │ Source and speed            │
 ┃   [ Check L / R ears ]                 └─────────────────────────────┘
     [ Open paper strip ]                    [ Optional check-in ]
```

This sketch shows the expanded technical view with the player stopped. The opening view keeps this panel collapsed. For judging, open it before speaking. The centre dot and empty meters are truthful at rest. Play and Stop stay in the same place. Screen content never shifts sideways when the left marker changes.

**Phone layout** — brand, language and readiness, then a labelled 2×2 navigation block if four labels will not fit. Stack story, mode, transport, ear check, technical disclosure and next actions. Keep transport reachable at the centre/right. On a short screen, prioritise Stop over the illustration. Never overlay controls on a trial or require a far-left tap to exit. At large zoom let Malayalam labels wrap. Aim for 56 px minimum targets, visible keyboard focus and no horizontal page scrolling.

## Two paths through the same product

**At home** — open Listen → choose language → optionally check the ears → play → choose motion if wanted → stop → take the paper strip. Check-in is never required. Paper is available immediately, even if audio fails.

**On stage** — Listen → Check-in → Review → Paper strip. Use the prepared device to play the change, record four real events, show the current result and put the marker on a real page. In the longer pitch, opt into saving your own run before starting and reload Review only after confirming persistence and offline readiness. No hidden judge mode, forced success, simulated vision loss or preloaded results.

## 1. Listen · /#listen

| Visible control | Result | Edge case to design for |
|---|---|---|
| മലയാളം / English | Switch the controls, instructions and accessibility names. Keep the approved story in Malayalam. English shows the supplied first-line gloss. | Do not promise English narration or restart audio on a language change. |
| Availability text | Displays the verified app and audio status. Details show the active release and what needs setup. | Offline capability and successful database saving are separate facts. |
| Check L / R ears | Expand a short check with **Left**, **Right**, **Stop** and **Done**. Play one gentle channel at a time. | Pause any story first. Done returns to the player without autoplay. Offer Centre or the strip if separation is unclear. |
| Centre · selected initially | Hold the source directly ahead, using the same story and signal path. | Selecting a mode when stopped only changes the next playback setting. |
| Move right to left | Keep the phrase playing. Ease into the right start, sweep left, hold and return. Strengthen the patterned marker near the left. | Repeated taps do not create a second source. The marker never covers text. |
| Play → Pause → Resume | Start sound, pause at this position or continue from it. Loading gives immediate feedback. | Stop remains available when loading. After a real story finishes, offer Replay. |
| Stop | Silence, clear meters, reset the playable position and return the edge to its resting appearance. | Also exits the ear check. No late start if decoding finishes later. |
| How sound moves | Reveal **Virtual source**, **L/R signal**, active source, **Standard · 8 s** and **Slow · 12 s**. Collapse without changing audio. | Keep the expanded view readable from a distance. Respect reduced motion with a stationary position label and restrained meter updates. |
| Open paper strip / Optional check-in | Take the selected path. | Both stop audio. Going straight to print from the main navigation works without Play. |

**The most convincing engineering moment** — centre the sound, switch to motion without losing the phrase, then let a pause pass. The source can keep moving while both real signal bars fall. A listener may hear direction differently. The interface shows the command and the measured signal separately.

If the recording is absent, show **Test tone** near the transport and the exact full replacement badge inside the disclosure. Keep developer instructions out of the normal reading surface. For the pitch use “This sound is generated locally. It lets you hear the spatial processing while the narration is being prepared.” Never call the tone a Malayalam recording.

## 2. Check-in · /#checkin

One screen with four states. No audio, directional hints, charts, decorative movement or visible countdown during the activity.

| State | Controls and text | Behaviour |
|---|---|---|
| Ready | “Tap the circle when it appears.” **Try one practice tap**, **Start four taps**, **Save this run on this device** (off), **Back to listening** | If saving is selected, explain that completing the run replaces the previous saved run. Lock the choice when starting. |
| Practice | One central circle, **Skip practice**, **Stop** | Untimed. On tap or skip, return to Ready with the save choice available before **Start four taps**. No practice data is retained. |
| Active | One stable target area, a quiet progress label such as “2 of 4”, and **Stop** outside the area | One equal-size circle at a time. Only that circle counts. Stop or interruption returns to Ready with “Run cancelled. Nothing saved.” |
| Complete | **Done**, save status, **Review this run**, **Back to listening** | The reader sees no score. Provide immediate in-memory review and update storage status only after the transaction settles. |

```text
                     Tap the circle when it appears.                  1 of 4

             ·                 ·                  ●                 ·

                                                                   [ Stop ]
```

The dots above identify potential positions in the design sketch only. The real screen shows **one** target. Order is near right → far left → far right → near left. Keep the same screen area for all four. A miss is permitted. The check-in can be skipped entirely.

## 3. Review · /#review

Lead with the selected run ID, **Quiet · four targets** and **Saved on this device** or **Session only**. For a saved result loaded after refresh, say **Previously saved run**. Use four aligned labels in physical left-to-right order, even though the presentation order was different. On phones use a spatial overview above an accessible labelled list.

| Control or region | What it should show or do |
|---|---|
| Four bands | Far left · Near left · Near right · Far right. Show Hit and approximate milliseconds, or Timed out and —. No single-trial percentages, grades, red failure badges or patient score. |
| Left / Right summary | Counts out of two and hit-only median per side with input context. Show — when no valid hit exists. Flag mixed methods. |
| Show trial details | Reveal the real order, input, outcome and timing for each event. Let judges trace one result from tap to record. |
| Download CSV | Generate a file for the selected run only. Explain that a download leaves a copy outside the app. |
| Discard this session | Clear the temporary run, leaving any different saved record intact. |
| View previously saved run | Show only when there is a different saved record. Make selection explicit and retain separate labels. |
| Clear saved run | Confirm the selected saved ID. Offer **Cancel** and **Clear**. Show success only after actual deletion. |
| No run | “No check-in saved.” Offer **Start a check-in** and **Listen**. If storage is unavailable, explain that distinction instead. |

Use the review as an audit of the interaction. If the judge taps all four, show all four. If one times out, show the missing response honestly. Give the panel this line if asked about the result — “These are the events this device recorded. They don't tell us whether someone's condition changed.”

## 4. Paper strip · /#print

**Preview** — Show one A4 portrait sheet. Put the cut-out strip beside the excerpt, with the same patterned rule and notch as the listening view. Display all five approved Malayalam lines and bilingual cue and placement text. Use a readable proof at normal zoom and allow browser zoom. Keep navigation outside the printable area.

**Print / Save as PDF** — Open the native print dialog from a deliberate click after the local font is ready. Use A4, millimetre dimensions, adequate printer margins, grayscale-safe boundaries and actual-size guidance. Verify the page count and cut line in print preview. Never imply an automatic download. **Back to listening** returns with sound stopped.

**Physical demonstration** — carry a pre-cut spare. Place it beside “ജെട്ടിയിൽ ആദ്യത്തെ ബോട്ട് എത്തി.” Move to the next line, then leave the page visible beside the closing slide. Do not make the audience wait for a printer.

For timing, fallback lines and the physical handoff, use the [pitch guide](EDAM-PITCH.md).
