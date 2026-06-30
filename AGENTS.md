# Pushup Quest — agent guide

Gamified RPG pushup trainer. A front-facing camera counts pushups; each rep
damages a monster and awards XP. Mobile-first React SPA (Vite), to be packaged
with Tauri later (so the frontend stays a static SPA — no SSR).

## Stack

- Vite + React 19 + TypeScript (SPA) with TanStack Router
- MediaPipe Pose Landmarker (`@mediapipe/tasks-vision`) behind a `PoseProvider`
  seam so MoveNet/TF.js can replace it without touching game logic
- Zustand game store, Tailwind v4, Vitest

## Architecture (data flow)

```
useCamera ─▶ PoseProvider.detect (image + 3D world landmarks) ─▶ pushupDetector
(measure + ROM rep state machine) ─▶ gameStore.registerRep ─▶ React UI
```

The pure pipeline — `src/pose/{geometry,pushupDetector}`, `src/game/
{progression,monsters,gameStore}` — is framework-free and unit-tested. The
camera + MediaPipe layer (`src/hooks`, `mediapipePoseProvider`) is the only
edge that needs a real device, so keep logic out of it.

## Commands

- Dev server: `bun run dev`
- Test (headless): `bun run test`
- Typecheck: `bun run typecheck`
- Build (typecheck + bundle): `bun run build`

## Map

- `src/pose/` — geometry (2D/3D angle), landmark indices, pushup detector (frame measure + rep state machine), MediaPipe provider, config
- `src/game/` — monsters, XP progression, Zustand store
- `src/hooks/` — `useCamera`, `usePushupDetection` (the rAF detection loop)
- `src/ui/` — HP/XP bars, monster card, camera view, canvas overlay
- `src/routes/BattleScreen.tsx` — composition root wiring camera + detection + store

<!-- clean-code-agents:start -->
## Coding standard (read before writing or editing code)

You are the primary reader of this code. Optimize for how an agent reads,
greps, edits, and tests it — not just for a human skimming an editor.

### Workflow (XP loop — this is the heartbeat, not optional)
- Work in small steps. One behavior change per commit.
- Write or update a test for the behavior, then implement, then run the test.
  Read the output, adjust, run again. Do not declare work done before the
  relevant tests pass.
- Every new function gets a test. Every bug fix gets a regression test.
- Tests run headless with a single command: `bun run test`.
  No manual DB seeding, no missing config, no secret credential required.
- Keep CI green. Treat a red test as a stop-the-line event.
- Do not trust plausible-looking code. The test suite is the safety net for
  your next change as much as this one.

### Code style
- Functions: 4-20 lines. Split if longer.
- Files: under 500 lines, ideally 200-300. Split by responsibility.
- One thing per function, one responsibility per module (SRP).
- Names: specific and unique. Avoid `data`, `process`, `handler`, `Manager`,
  `Service`. Prefer names that return under ~5 grep hits in the codebase —
  grep is your primary navigation API, so greppable names are load-bearing.
- Types: explicit. No untyped public functions, no `any`, no bare `Dict`.
  Explicit signatures save you from inferring types from usage.
- No duplication (DRY). Extract shared logic into a function/module — a forked
  copy is a copy you will forget to update on the next refactor.
- Early returns and guard clauses over nesting. Max ~2 levels of indentation.
- Exception messages must include the offending value and the expected shape,
  e.g. `f"invalid input: received {x!r}, expected non-empty digit string"`.
- Do not extract a function whose whole body is one expression or one `return`
  (per the project's `ts-no-tiny-functions` rule). Inline it unless the name is
  a durable contract: 3+ lockstep call sites, an exported domain concept, a
  callback identity, a type guard, a DI/test seam, or a named non-obvious formula.

### Comments
- Write WHY, not WHAT. Skip `// increment counter` above `i++`.
- Capture provenance: the bug that motivated odd logic, the upstream issue
  (`#1234`), the business constraint, the commit/PR that introduced a decision.
  This is the context that only lives in a human's head or a comment.
- Docstrings on public functions: intent + one usage example.
- Do NOT strip comments on refactor — including ones you wrote yourself. They
  carry intent and provenance you will want on the next edit. The only comment
  worth deleting is the redundant-obvious kind.

### Dependencies & structure
- Inject dependencies via constructor/parameter, not global import. It lets you
  swap a real `EmailSender` for a `FakeEmailSender` in tests without monkey-patching.
  (Here: pose detection is injected as a `PoseProvider` into `usePushupDetection`.)
- Centralize config (model names, endpoints, limits) behind named constants /
  env vars. Hardcoded values scattered across files become a multi-file refactor.
  (Here: `src/pose/poseConfig.ts` holds CDN paths and rep thresholds.)
- Follow the framework's convention (Rails, Django, Next.js, Laravel, etc.) so
  paths are predictable and you can anticipate them without listing directories.

### Formatting
- Use the language default formatter (`cargo fmt`, `gofmt`, `prettier`, `black`
  / `ruff`, `rubocop -A`). Do not discuss style beyond that. The formatter
  decides; you accept. (No formatter is wired yet — add Prettier when desired.)

### Logging & observability
- Structured JSON (named fields) when logging for debugging/observability.
  Plain text only for user-facing CLI output.
- Keep validation commands one-shot and discoverable: `bun run test`,
  `bun run typecheck`, `bun run build`.

### Defensive programming (apply when the project needs it)
- Implement retry-with-backoff, timeouts, and graceful degradation for these
  failure points: camera permission/availability (`getUserMedia`), MediaPipe
  model + WASM loading from the CDN over slow or offline mobile networks, and
  GPU-delegate unavailability. The UI already degrades to explicit overlays for
  camera-denied/error and detector-load failure — keep that contract.
<!-- clean-code-agents:end -->
