# Pushup Quest

A gamified, RPG-flavored pushup trainer. Get in front of your camera, do
pushups, and each rep deals damage to the monster you're facing. Defeat it,
earn XP, level up. Mobile-first web app today; packaged with Tauri for Android
later.

## Why this stack

The packaging target decides the architecture. **Tauri ships a static web
bundle in a webview — it does not run SSR.** So the frontend is a client-first
**SPA** (the path Tauri itself recommends with Vite), and any future multiplayer
backend is a separate service rather than colocated server routes.

| Layer | Choice |
| --- | --- |
| Frontend | Vite + React 19 + TypeScript (SPA), TanStack Router |
| Pose detection | MediaPipe Pose Landmarker (`@mediapipe/tasks-vision`) |
| State | Zustand |
| Styling | Tailwind CSS v4 |
| Tests | Vitest |
| Runtime / tooling | Bun |

## How it works

```mermaid
graph LR
  Cam[useCamera<br/>front getUserMedia] --> MP[PoseProvider.detect<br/>MediaPipe]
  MP -->|33 landmarks + visibility| EA[elbowAngleDegrees]
  EA --> RC[repCounter<br/>state machine]
  RC -->|counted rep| GS[gameStore<br/>Zustand]
  GS --> UI[BattleScreen<br/>monster · HP · XP]
  MP -.draw.-> OV[canvas skeleton overlay]
```

Front-view pushups are read from the **elbow angle** (shoulder→elbow→wrist):
near-straight at the top, bent past ~100° at the bottom. A hysteresis + debounce
state machine turns that oscillation into reps, ignoring low-visibility frames.
The whole pipeline is a set of pure functions, so it is unit-tested without a
camera; only the camera/MediaPipe wiring needs a real device.

## Getting started

```bash
bun install
bun run dev        # http://localhost:5173
```

Open it on `localhost` or over HTTPS — browsers only grant camera access in a
secure context. Allow the camera, then face the phone/webcam **straight on**
(not from the side) in a plank position.

## Scripts

| Command | What it does |
| --- | --- |
| `bun run dev` | Dev server with HMR |
| `bun run test` | Vitest suite (headless) |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run build` | Typecheck + production bundle into `dist/` |
| `bun run preview` | Serve the built bundle |

## Project layout

```
src/
  pose/     geometry, landmark indices, elbow angle, rep counter,
            PoseProvider interface + MediaPipe impl, config
  game/     monsters, XP progression, Zustand store
  hooks/    useCamera, usePushupDetection (requestAnimationFrame loop)
  ui/       HP/XP bars, monster card, camera view, canvas overlay
  routes/   BattleScreen (composition root)
  app/      router
```

## Roadmap

- Front-camera rep detection + 5 HP monster + XP — **done (MVP)**
- Persist progress (localStorage), installable PWA
- Tauri v2 packaging for Android (vendor MediaPipe WASM + model locally)
- MMORPG layer: skill trees (strength, speed), multiplayer backend (Bun + WS)

## License

Private / unlicensed (early prototype).
