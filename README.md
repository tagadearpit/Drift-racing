# Nightfall Run — Drift Racing

A browser-based 3D drift-racing game built with Next.js, React, TypeScript, and Three.js. The core loop is fully client-side: drive the procedural highway, build speed, link drifts, hit radar gates, collect nitro, and chase local records.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in a modern desktop or mobile browser. A WebGL-capable browser is required.

Production verification:

```bash
npm run lint
npm run build
npm start
```

No backend, authentication, API key, or paid service is required for the core game.

## Gameplay

The start screen provides four playable modes:

- **Free Drive** — explore the 10 km highway and practice lines.
- **Drift Challenge** — sustain controlled oversteer to build score and multipliers.
- **Time Trial** — clear the checkpoint route and set a lap record.
- **Speed Trap** — pass radar gates at speed and set personal bests.

The game includes a procedural 3D environment with sunset, night, and noon lighting, city skyline dressing, ocean/terrain, highway markings, gantries, street lights, collectibles, barriers, ramps, collision response, and radar gates.

## Controls

### Keyboard

- `W` / `Arrow Up`: throttle
- `S` / `Arrow Down`: brake or reverse
- `A` / `Arrow Left`, `D` / `Arrow Right`: steer
- `Space`: handbrake drift
- `Shift` / `N`: nitro
- `Q` / `E`: downshift / upshift
- `C`: change camera
- `L`: headlights
- `R`: reset car
- `M`: mute/unmute
- `Esc`: pause/resume

### Mobile

Landscape-friendly touch controls provide steering, throttle, brake/reverse, handbrake, nitro, and gear actions. Touch cancellation, pointer exit, browser blur, and visibility changes release held inputs so the car cannot remain stuck accelerating or steering.

## Systems

- `components/game/CarPhysics.ts` — delta-time arcade-simulation handling, traction, drifting, nitro, gears, temperature, ramps, and collisions.
- `components/game/SupercarModel.ts` — procedural sports-car model, steerable/rotating wheels, brakes, lights, cockpit, exhausts, and paint customization.
- `components/game/WorldBuilder.ts` — procedural highway world, scenery, radar gates, collectibles, lighting, and checkpoints.
- `components/game/EffectsManager.ts` — pooled-style instanced skid marks plus smoke, sparks, exhaust flames, and flash lighting.
- `components/game/CameraSystem.ts` — chase, hood, cockpit, isometric, and orbit cameras with smooth transitions and speed FOV.
- `components/game/GameCanvas.tsx` — WebGL lifecycle, keyboard controls, physics/render loop, gameplay events, and context-loss handlers.
- `lib/game/settings.ts` — validated local persistence for car, camera, audio, display, and control settings.

Lap records, drift history, speed-trap records, and settings are stored in browser local storage. Corrupt or unavailable storage falls back safely to empty records/default settings.

## Verification performed

The current repository passes:

```text
npm run lint  ✓
npm run build ✓
```

The production bundle is generated successfully for the `/` route. Remaining practical limitation: the world is currently a large procedural highway/city/coastal playground rather than a full streaming multi-region open world; all core driving, drifting, radar, checkpoint, customization, audio, and responsive control systems remain client-side.
