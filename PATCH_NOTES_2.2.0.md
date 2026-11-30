# ULTIMATE RACING 2.2.0 — Patch Notes

## Apply

Extract this ZIP into the root of your existing `Documents/grandprix25` clone and overwrite matching files. The ZIP paths are repository-relative.

Then run:

```bash
npm install
npm run typecheck
npm run qa
```

Commit and push the changes from GitHub Desktop. Vercel runs `npm run build:web`, which compiles `src/game/**/*.ts` into `public/game/` before the Next.js build.

## Changed files

- `src/game/input/InputManager.ts` — independent physical-key Set, event.code support, focus/visibility clearing, idempotent listeners.
- `src/game/vehicles/VehicleController.ts` — new independent throttle/brake/steering/drift/nitro axis resolver.
- `src/game/types/VehicleTypes.ts` — typed `VehicleInput` contract.
- `src/game/runtime/MainEngine.ts` — uses the controller per fixed physics step, clears input on race/menu/pause transitions, adds average/max frame-time display.
- `src/game/input/SettingsBridge.ts` and `electron/preload.ts` — version metadata.
- `package.json`, `public/version.json` — version 2.2.0 and input QA command.
- `scripts/qa-input-system.mjs`, `scripts/qa-typescript-migration.mjs` — input/engine regression checks.
- `README.md`, `docs/CHANGELOG.md`, `docs/QA_REPORT_2.2.0_KO.md`, `docs/qa/*` — documentation and test outputs.

## Input rules

- W+D: throttle and right steering simultaneously.
- W+A: throttle and left steering simultaneously.
- S+A / S+D: brake and steering simultaneously.
- W+S: neutral longitudinal axis.
- A+D: neutral steering axis.
- Releasing one key leaves all other held keys active.
- Blur/hidden clears all input; focus return starts with a clean state.
