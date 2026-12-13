# Edam · Listener and presenter workflows

[Architecture](EDAM-ARCHITECTURE.md) · [Pitch and Q&A](EDAM-PITCH.md)

## 1. Listen · /#listen

**Listener** — Put on headphones, start quietly and press **Play**. Follow the sound without looking at the screen. The same button becomes **Stop**. No login, reading task, test, language choice or setup is needed. All controls are in English. The background is still. The patterned rail brightens as the sound reaches the left side.

**Presenter** — Use **Ear Check** after connecting the projector. Open **How sound moves**, select **Centre**, play and choose **Right to left** without restarting. Leave one sweep uninterrupted. The dot shows the commanded position. The bars measure audio, so they can go silent while the source continues moving. No gaze or attention is measured.

| Control | Behaviour |
|---|---|
| Play / Replay | Start a new session. Default to right-to-left movement at standard speed. The release can play a local mono recording. With no recording, a labelled generated tone loops. |
| Stop / Escape | Silence playback, clear indicators and cancel loading. Stop remains in the same place as Play. |
| Pause / Resume | Keep the current position and motion phase. Stop remains reachable while paused. |
| Ear Check | Choose **Left** or **Right** for one short tone. During playback, the story pauses. Choose **Resume** to continue. |
| Volume | The slider adjusts the recording and the ear checks. Zero mutes both. |
| Captions | Show the current phrase only during playback. Hide it without interrupting the audio. |
| Reduce motion | Initially follows the device setting. Hides the arc and retains the numerical position and measured signal. |
| Load local audio | Choose one audio file, optionally together with one TXT, SRT or VTT file. Stereo input is mixed down to mono. Load captions later if needed. TXT timing is estimated. |
| Replace local audio / Play default audio | Choose a new recording or return to the bundled voice. A failed replacement clears the previous recording and captions. |
| How sound moves | Reveal or hide the virtual source, measured L/R signal and source information. Keep the main listening action available. |
| Centre / Right to left | Change spatial position without changing playback speed. |
| Standard / Slow | Choose an 8 or 12 second cycle. The pace of the audio stays the same. |
| Navigation | Use the four desktop links or **Menu** on small screens. Changing views or opening the menu stops sound. Never require opening this menu to hear the sound. |

**Leaving Listen** — Playback stays stopped. Volume, speed, motion, caption choice and local files stay in this tab through navigation. Reloading resets them. For an offline demonstration, wait for **App cached**, play once and check for **Offline ready · story** or **Offline ready · test tone**. Only the bundled recording is cached.

**Showcase** — Listen → Check-in → Review this run → Paper strip. Opt in to saving your own run before starting if demonstrating a reload. Reload only after both local saving and offline readiness are confirmed.

## 2. Check-in · /#checkin

One screen with four states. No audio, directional hints, charts, decorative movement or visible countdown during the activity.

| State | Controls and text | Behaviour |
|---|---|---|
| Ready | “Tap the circle when it appears.” **Try one practice tap**, **Start four taps**, **Save this run on this device** (off), **Back to listening** | If saving is selected, explain that completing the run replaces the previous saved run. Lock the choice when starting. |
| Practice | One central circle, **Skip practice**, **Stop** | Untimed. On tap or skip, return to Ready with the save choice available before **Start four taps**. No practice data is retained. |
| Active | One stable target area, a quiet progress label such as “2 of 4”, and **Stop** outside the area | One equal-size circle at a time. Only that circle counts. Stop or interruption returns to Ready with “Run cancelled. Nothing saved.” Consent resets to off. A cosmetic resize leaves the run intact. |
| Complete | **Done**, save status, **Review this run**, **Back to listening** | The reader sees no score. Provide immediate in-memory review and update storage status only after the transaction settles. |

```text
                     Tap the circle when it appears.                  1 of 4

             ·                 ·                  ●                 ·

                                                                   [ Stop ]
```

The dots above identify potential positions in the design sketch only. The real screen shows **one** target. Order is near right → far left → far right → near left. Keep the same screen area for all four. A miss is permitted. The check-in can be skipped entirely.

## 3. Review · /#review

Lead with the shortened run ID, **Quiet · four targets** and **Saved on this device** or **Session only**. For a saved result loaded after refresh, say **Previously saved run**. Use four aligned labels in physical left-to-right order, even though the presentation order was different. On phones the four labelled rows stack vertically. Open **Show trial details** for the full ID.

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

**Paper guide** — Show one A4 portrait sheet. Put the cut-out strip beside the excerpt, with the same patterned rule and notch as the listening view. The built-in guide has the five English sentences and placement cue. A local recording uses a short excerpt of its captions. Without captions the sheet contains just the guide and placement instructions. Use a readable proof at normal zoom and allow browser zoom. Keep navigation outside the printable area.

**Print / Save as PDF** — Open the native print dialog from a deliberate click after the local font is ready. Use A4, millimetre dimensions, adequate printer margins, grayscale-safe boundaries and actual-size guidance. Verify the page count and cut line in print preview. Never imply an automatic download. **Back to listening** returns with sound stopped.

**Physical demonstration** — carry a pre-cut spare. Place it beside “The boat glided along the calm backwaters of Kochi.” Move to the next line, then leave the page visible beside the closing slide. Do not make the audience wait for a printer.

For timing, fallback lines and the physical handoff, use the [pitch guide](EDAM-PITCH.md).
