# Edam · ഇടം

Edam explores a simple reading task for someone with left spatial inattention after stroke. A Malayalam story plays through a moving virtual sound source. A patterned marker on the screen has a matching cut-out strip for a real page.

**Architecture and interaction design stage.** This branch documents the proposed prototype. It does not yet contain a runnable application or a verified recording.

## Start here

1. [Architecture decisions](docs/EDAM-ARCHITECTURE.md) — runtime boundaries, clocks, consent, local database, offline releases and verification gates.
2. [Screen and button walkthrough](docs/EDAM-WEB-WORKFLOW.md) — the four views, accessibility, controls, states and live demonstration.
3. [Build plan](docs/EDAM-BUILD-PLAN.md) — original evidence, implementation stages, run types, fieldwork and scope.
4. [Pitch and Q&A](docs/EDAM-PITCH.md) — three, four and five-minute presentation variants.

## Implementation contract

Read [AGENTS.md](AGENTS.md) before writing code. Work from the repository root in order from shell through audio, check-in, local review and print, then offline release. Keep the microphone, remote APIs, sign-in and uploaded records out of the runtime.

The future recording belongs at `public/audio/kochi-boat-mono.mp3`. Until it is available, the planned fallback is a clearly labelled mono test tone. The optional tap task records interactions only. The prototype cannot establish a diagnosis or demonstrate recovery.
