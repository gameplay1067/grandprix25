# Changelog

All notable changes to GRANDPRIX 26 (named ULTIMATE RACING up to 2.2.2) are documented here.
The newest version is at the top. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

Dates come from verifiable records only:

- 2.1.0 and later: the GitHub merge date (UTC) of the pull request or commit that brought the version into `gameplay1067/grandprix25`.
- 1.1.0–1.3.0: the dates already recorded in this file.
- Versions without a verifiable date are left undated. They predate the GitHub repository (the project was imported at 2.1.0 on 2026-11-30).

## [2.2.4] — Unreleased — Rally Realism, Speed-Based Drift & Secret Coin Producer

The date is added when the pull request is merged. 2.2.4 also ships the rally redesign that was merged to `main` without a version number (PR #9, 2026-12-01). It is listed at the end of this entry.

### Added
- AI Grand Prix uses a wider road: 28.6 m instead of 25.5 m (+12%), so the 26-car field has room for side-by-side driving and overtaking.
  - Time Attack keeps 25.5 m.
  - The width is a per-mode setting (`GAME_CONFIG.grandPrixRoadWidth`, `roadWidthForMode()`) passed into the one shared track generator. Track data is not duplicated and track shapes and corners are unchanged.
  - The road surface, edge lines, guardrails, start line, gantry, tunnels, scenery clearance and the lane/edge collision limits all read the same value, so they always match.
  - Entering an AI Grand Prix builds the wide road. Returning to the menu or starting Time Attack rebuilds the normal road, so no width carries over between modes.
- A hidden coin balance editor ("secret coin producer").
  - It edits the real `ur_economy_v1` balance: add, subtract or set, with before/after display and input validation.
  - Its texts are fixed English strings. It does not change the visible menus.
  - Logic lives in `src/game/systems/SecretCoinProducer.ts`.
- Diagnostics: `road`, `handling` and `coins` for QA.

### Changed
- Realistic rally proportions.
  - The rendered body is 24% narrower (`BODY_WIDTH_SCALE = 0.76`). Body length:width went from about 1.6:1 to about 2.1:1.
  - The wheelbase is longer (wheels at 40% / 41% of the car length instead of 35% / 36%), so the overhangs are shorter.
  - The greenhouse is longer (`CABIN_LENGTH_SCALE = 1.42`).
  - Front and rear bumpers, splitters and lamp pods are narrower, so the nose and tail no longer look blunt or wide.
  - Door mirrors were added.
  - The wheel track ratio was re-tuned so tyres sit flush with the arches.
  - Per-car widths, lengths, cabins, kits, wings and archetypes are kept, so every car keeps its own silhouette. Player and AI cars use the same proportions.
- The collision envelope (`vehicleEnvelope`) uses the same scaled body width, so the hit box shrinks with the model. Stats, prices, purchases and the collision mass used for handling (`racerCollisionMass`) are unchanged.
- Speed-based steering and drift. The curves are in `src/game/physics/DriftSystem.ts` and are tuned independently with smoothstep control points.
  - Steering yaw rate is 0 at standstill, so the car cannot spin in place. It is highest at very low and low speed, for a tight radius and sharp response, and drops to a flat, stable value at high speed. Response is quicker at low speed and smoother at high speed.
  - Drift body angle follows the actual travel speed: about 0.10 rad at 10 m/s, 0.36 rad at 42 m/s and 0.53–0.56 rad near top speed. It grows and shrinks continuously with speed.
  - The angle is rate-limited (1.35 rad/s while drifting, 1.1 rad/s on recovery), which prevents snap rotation and keeps it independent of frame rate.
  - Drift slip, the sideways travel, scales with speed, so a low-speed drift does not crab sideways. Slip is released more slowly when a drift ends, which keeps the inertia.
  - Extra yaw authority during a drift is small at low speed (×1.18) and full at high speed (×1.45).
  - AI drift angles use the same speed curve (×0.92), so player and AI cars look alike.

### Unchanged
- Time Attack road width, track shapes, the 26-car grid, AI logic and difficulty, Ghost Mode, nitro and the drift gauge, input bindings, rewards and prices, and save keys.

### Rally Car Redesign (PR #9, merged 2026-12-01, first released in 2.2.4)

#### Changed
- All 20 player cars and all 25 AI cars get a rally-inspired body kit (`src/game/vehicles/RallyKit.ts`). The kit adds:
  - wheel-arch flares and a wider visual wheel stance
  - rally front bumpers and underbody skid plates
  - auxiliary lamp pods, a roof scoop or vent, and rear spoilers
  - mud flaps, door and roof number boards, and a windscreen/rear-window banner
- The parts are chosen per archetype, so each model keeps its own silhouette:
  - speed (X02, X09, X15, X18): low aero wing, slim splitter, rear flaps only
  - power (X03, X06, X07, X11, X14, X16): black overfenders, heavy bumper with tow hooks, 4-lamp pod, big roof scoop, rally wing
  - agile (X04, X05, X08, X12, X13, X19): compact flares, lip, 2 lamps, roof vent, roof-edge spoiler
  - classic (X01, X10, X17, X20): bonnet lamp pod, twin stripes, ducktail spoiler
- Existing body colours, kits (splitter, canard, fender, fin, gtwing, scoop), wings and AI livery variations are kept.
- README rewritten as a player-facing game introduction. Developer notes are kept in a shorter section.
- CHANGELOG reorganised: newest first, one entry per version, Added / Changed / Fixed / Performance sections, and verifiable dates only.

#### Fixed
- AI car hulls were placed 0.76 units too high and covered the cabin, so rivals looked like flat slabs. They now sit on the chassis like the player car.

#### Performance
- The static meshes of each AI car (body pieces and kit parts) are merged into one mesh per material. Draw calls per frame stay at the previous level even with the extra parts. Geometry rises by about 12k triangles per frame at the 26-car start. See the PR for measurements.

#### Unchanged
- Visual only at the time: performance values, collision envelopes, physics, AI logic, economy, save data and controls were not modified. The 2.2.4 proportion change above later scaled the collision envelope with the narrower body.

## [2.2.3a] — 2026-12-01 — GRANDPRIX 26: AI Grid Expansion & Game Rebranding

### Added
- AI Grand Prix field: 25 AI opponents plus the player, 26 cars in total (was 24 + 1).
  - The count lives in one place, `GAME_INFO.aiOpponents` / `GRID_SIZE` in `src/game/core/GameConfig.ts`.
  - The AI spawn loop, start grid, HUD (`/ 26`), reward fallback position, Canvas compatibility mode and all UI text use it.
- The 25th AI (`rival-25`) is built by the same `makeAICar()` as the others, with a unique id, its own model signature, the same difficulty presets and the same performance rules.
- AI Grand Prix setup shows RACE PARTICIPANTS (26 RACERS) and AI OPPONENTS (25 AI DRIVERS) from config. Menu text, final-position text and the menu footer use `{aiCount}` / `{gridSize}` placeholders.
- Diagnostics: `grid`, `standings` and `contacts` (AI–AI / player–AI contact counters) for QA.

### Changed
- Start grid slot math moved into `aiGridSlot()`: 3 cars per row, 12.2 m between rows, and the player keeps slot 13. 26 cars fill 9 rows. Startup self-checks verify 25 AI, unique AI ids, unique grid slots and distinct AI models.
- Rebranded to GRANDPRIX 26. This covers:
  - menu title and logo, browser title, Next.js metadata
  - Electron window title, productName, shortcut and artifact names
  - Settings › Game info, garage kicker, export file names, README
- Internal identifiers are unchanged for compatibility: `ULTIMATE_RACING_DIAGNOSTICS`, `activateUltimateRacingFallback`, `ur_*` storage keys, `appId`, npm package name and repository name.
- Version 2.2.2 → 2.2.3a (`package.json` uses the semver form `2.2.3-a`).

### Fixed
- Electron 38 `console-message` handler read fields from the deprecated positional argument, so renderer warnings and errors were never logged. `npm run typecheck` now passes with 0 errors.

### Save data
- No storage key or format changed. The GP classification gains `rival-25` on the first race.
- Packaged Electron builds keep using the old `ULTIMATE RACING` userData folder, so LocalStorage survives the productName change.
- No AI speed, acceleration or handling values changed. See `docs/QA_REPORT_2.2.3a_KO.md`.

## [2.2.2] — 2026-12-01 — UI Redesign, 3D Preview Fix & Language System

### Added
- New Time Attack and AI Grand Prix setup screens: car, live 3D preview, track/route and rewards.
- Garage with real COINS / OWNED / LOCKED / TOTAL stats from `ur_economy_v1`. Prices and unlock rules are unchanged.
- i18n system (`src/game/i18n`, English and Korean):
  - New users always start in English; the browser/OS language is not detected.
  - Language switches instantly and persists in `ur_language`. Invalid values fall back to English.
- AI difficulty (easy / normal / hard / expert) persists in `ur_ai_difficulty`.

### Changed
- Main menu reduced to exactly 4 entries: Time Attack, AI Grand Prix, Garage, Settings. Records open from Time Attack and Settings; How to drive moved into Settings.
- Every screen has Back and Home; Escape goes back one level.
- UI styles separated into `public/game/ui.css`. No new dependencies, no engine rewrite.
- Version metadata 2.2.1 → 2.2.2. See `docs/QA_REPORT_2.2.2_KO.md`.

### Fixed
- 3D vehicle preview, fixed at the root cause:
  - The old garage preview cloned `carVariantModels[i].root`, but every non-equipped variant root is `visible=false`, so `clone(true)` copied an invisible car. Every car except the equipped one showed a blank preview.
  - The new `rendering/VehiclePreview.ts` forces the clone visible, frames it with a `Box3` and shares one WebGL context across the Time Attack, Grand Prix and Garage hosts.
  - It renders only while its host is visible, resizes via `ResizeObserver`, and handles context loss with loading and "WebGL not supported" states.
  - It calls `forceContextLoss()` on dispose, so repeated screen changes do not leak contexts.
- BGM note frequency could become `NaN` (`SettingsBridge`).
- Time Attack after a Grand Prix now rebuilds the Time Attack track world.
- Responsive layout fixes at 1024 / 1280 / 1920 widths.

## [2.2.1] — 2026-12-01 — Small Handling & Camera Tuning

Balance patch on top of 2.2.0. No new features, no engine restructuring, collision physics unchanged.

### Changed
- Collision camera shake reduced by about 16%:
  - The chase camera absorbs 20% of each collision-induced heading/lateral jump (`CAMERA_IMPACT_DAMPING` 0 → 0.20) and eases back over the existing settle time (`CAMERA_IMPACT_RECOVERY` 0.16 s).
  - The offset is capped (`CAMERA_IMPACT_MAX_YAW` 0.09 rad, `CAMERA_IMPACT_MAX_LATERAL` 0.35 m) so repeated hits cannot accumulate.
- Normal (non-drift) steering strength +5% (`STEERING_STRENGTH` 1.00 → 1.05). These are unchanged:
  - drift steering multiplier (1.50), acceleration, top speed, drift angle and mass
  - per-car handling values
- Version metadata 2.2.0 → 2.2.1. See `docs/QA_REPORT_2.2.1_KO.md`.

### Fixed — Steering direction (PR #4, first released in 2.2.1)
- No auto-steering: the heading is an absolute world direction that changes only from A/D input or a real barrier impact. Holding W alone keeps the car driving straight.
- Guardrail response was inverted. After a barrier hit the car now deflects away from the wall instead of rotating further into it (which made A/D feel unresponsive near walls).
- Scraping along a barrier no longer rotates the car; it only scrubs speed.
- Keyboard steering ramps in and out smoothly. Releasing A/D stops the rotation and keeps the current heading.
- No steering yaw at standstill.
- Drift slip angle is smoothed, so pressing Space no longer jerks the travel direction sideways.
- The chase camera follows the travel direction, so drifts no longer swing the whole view.

## [2.2.0] — 2026-11-30 — Input System & Engine Optimization

### Added
- `VehicleController.resolveVehicleInput()` keeps the throttle, brake, steering, drift and nitro axes independent.
- 19-case input QA harness (`npm run qa:input`). Average and maximum frame time in the F3 overlay.

### Changed
- Keyboard handling uses a physical-key Set with token reference counts instead of action flags alone.
- keydown and keyup are captured independently, so releasing one key no longer clears another held key.
- Opposing inputs (W+S, A+D) resolve to neutral instead of combining into invalid values.
- Input state is cleared on blur/visibility loss, focus regain, race start, menu return and pause/resume.

### Notes
- Real keyboard rollover, the 80 FPS target and a full production build were left to be verified on the user's deployed environment.

## [2.1.0] — 2026-11-30 — TypeScript Modular Migration & Vercel Build Fix

### Added
- Browser runtime moved into TypeScript modules under `src/game/`, compiled to ES modules in `public/game/`.
- Extracted modules:
  - 20-track data and 20-vehicle data/profiles
  - drift, collision and nitro helpers
  - AI difficulty and Grand Prix stage helpers
  - fixed-step loop and keyboard input manager
  - camera and renderer configuration, and catalog managers
- React TSX host component and typed Electron main/preload entry points. Electron serves the static export through the `ur://` privileged protocol, so module scripts load without the `file://` module-origin restriction.
- Migration and compiled-runtime QA scripts.

### Changed
- The large legacy renderer remains a TypeScript compatibility layer (`@ts-nocheck`) to avoid a risky one-shot rewrite. Typing and refactoring it is a follow-up task.
- Game stylesheet moved to `public/game/game.css`. The HTML has no inline scripts or static inline style attributes and loads one external module entry.
- Next.js updated to 15.5.29 and React / React DOM to 19.3.1. Static export and `out/` output are kept.

### Fixed — Vercel build mode (PR #1, #2)
- Vercel's `VERCEL=1` environment marker now triggers the standard `.next` build on Vercel.
- The static `out/` export is kept for local, Electron and static-host builds. Vercel `outputDirectory` stays unset.

### Notes
- At migration time npm registry DNS returned `EAI_AGAIN`, so dependency installation, package-lock generation, the Next build, the Electron build and live 3D tests were not verified in that environment. See `docs/TS_MIGRATION_2.1.0_KO.md` and `docs/VERCEL_DEPLOY_FIX_2.1.0_KO.md`.

## [2.0.1] — Player Drift Chassis Yaw Correction

### Fixed
- The player drift angle fed the travel and collision calculations but was left out of the car root rotation, so the car slid sideways without visibly rotating into the drift.
  - The player body now uses `vehicleYaw + driftAngle`, matching the AI pose convention.
  - The follow camera, road-edge envelope and player/AI collision envelope use the same rendered heading.

### Changed
- Player drift body offset raised from 0.185 rad to a handling-scaled 0.34–0.43 rad (about 19–25°). Entry is smoothed over 0.14 s and recovery over 0.22 s, symmetric for left and right.
- More front-wheel visual steering during drift, and a smoothed body-turn angle in the Canvas 2D compatibility renderer.

### Added
- `qa:drift` regression test covering:
  - body yaw magnitude/sign, entry and recovery
  - camera alignment and the collision envelope
  - fallback rendering

## [2.0.0] — Guardrail Impact, Easy AI, Ghost Mode & Race Rewards

### Added
- Grand Prix pre-race AI Vehicle Mode:
  - Normal keeps vehicle collisions.
  - Ghost renders AI cars with translucent cloned materials and disables only racer-to-racer collision and avoidance.
  - In Ghost mode, track-corridor and road-edge constraints and race progress continue, and rewards are not reduced.
- Rank-based GP completion rewards for all finishers:
  - 1st 180, 2nd 160, 3rd 145, 4th–6th 125, 7th–10th 100, 11th and below 70 coins
  - +50 for a top-ten finish, plus the existing winner, round and completion bonuses
  - DNF still receives no finish payout
- Saved AI mode in `localStorage`. 2.0 regression tests for startup order, ghost material restore, reward parity, speed HUD, Easy AI yielding and drift response.
- An extra 1-hour virtual 120 Hz physics helper soak. This is not a one-hour live game session.

### Changed
- Road-edge clamping split from impact response:
  - Proximity and safe-corridor correction do not brake the player.
  - Only an actual outward crossing of the road edge causes speed loss, scaled by impact severity, with a 0.48 s repeat-hit cooldown and an inward yaw response.
- Ordinary cornering no longer subtracts tyre-scrub speed every frame. Corner load reduces drive force smoothly, by at most 3%, with no corner-only speed ceiling or automatic brake.
- Drift feel recalibrated between the twitchy and heavy presets: yaw authority 1.50, response time constant 0.31 s, lateral slip coefficient 0.22.
- Easy AI makes fewer aggressive passing attempts and yields toward a free lane when the player closes from behind. Collision resolution is the same at every difficulty.
- Speed HUD converts the current physical speed from m/s to km/h in one place. Stopped or invalid speed shows `000`, independent of each car's top-speed value.

## [1.9.0] — Vehicle Physics, Collision Fairness & Reward System Stabilization

### Added
- Shared mass/restitution-based longitudinal impulse resolver for player–AI and AI–AI impacts. It conserves momentum in equal-mass rear-end cases.
- Two-axis swept collision detection over the previous and current longitudinal and lateral positions, which catches high-speed diagonal crossings that a longitudinal-only sweep could miss.
- Time Attack completion reward of at least 80 coins, with a 30% chance of +40 coins. Unique run IDs prevent duplicate claims.
- Physics/collision, economy, classification and Time Attack reward tests, plus a one-hour virtual-time soak test.

### Changed
- Removed the corner-dependent `0.72` speed multiplier that capped the balanced car at about 277 km/h in corners. Corner load now affects longitudinal grip and tyre scrub continuously instead.
- Physics accumulator set to a fixed 120 Hz timestep with a bounded catch-up loop.
- Base drift-charge rate raised from 0.145 to 0.173 (+19.31% at full-quality drift). Quality gating stays active, and drift yaw is more damped.
- GP final classification rebuilt around:
  - actual finish flags and elapsed finish times
  - per-racer progress and stable IDs
- DNF racers get zero points. Career sorting uses points, total finish time, wins and recorded best laps only.
- Ten premium cars repriced to unique values from 200 to 2,000 coins. The original ten free cars stay free.
- AI Grand Prix daily entry and payout limits removed. Duplicate settlement protection and storage rollback are kept.

### Fixed
- Guardrail-proximity speed loss removed. Road-corridor constraints and scrape loss on real edge contact remain.

## [1.8.0] — Grand Prix Economy, Premium Garage & Vehicle Abilities

### Added
- Ten GP career rounds, with:
  - increasing base payouts and difficulty multipliers
  - a tour completion bonus and a win-streak bonus
  - a round-10 champion reward
- Idempotent race settlement, three paid winner settlements per local day, zero payout on losses, progression after completed losses, and rollback on storage failure. The daily limits were later removed in 1.9.0.
- Schema-2 local economy migration that keeps the original ten free vehicle IDs and the legacy equipped-car selection.
- Ten purchasable models with unique prices (2,500–75,000 coins; repriced in 1.9.0), bringing the 3D garage to twenty cars.
- Garage 3D preview with separate preview and equip state, purchase confirm/cancel, wallet display, and ownership/equipped state that persists in saves.
- Ten premium special-ability profiles in both the player and AI driving paths.
- Economy, guardrail and shop UI tests, and a deterministic 5,000-race headless kinematic simulation.

### Changed
- Removed synthetic speed loss near guardrails. The player loses a little speed only on actual road-corridor contact; AI road-lane constraints stay on.
- Kept the v1.7 player base and in-game assist multipliers without stacking another global speed increase.
- AI speed multipliers calibrated over repeated 5,000-race sweeps: Easy 1.005, Normal 1.0225, Hard 1.0245, Expert 1.030.

### Fixed
- `makeAICar` now sets a finite, bounded per-rival speed variation. An undefined `rival.variation` could previously push `NaN` into AI speed calculations.
- Drift Viper and other ability branches now match between the player and AI paths where the same ability applies.

## [1.7.0] — Vehicle Identity, Drift Charge & Collision Envelopes

### Added
- Ten modest, complementary car profiles that affect top speed, acceleration, handling, drift response, braking, grip, nitro and drift-meter charge. Player physics and the matching AI vehicle share each profile.
- 24 AI rivals rebuilt with distinct:
  - nose/deck ratios, cabin dimensions and body width/length
  - aero kits, wings, livery geometry and wheel designs
- Unique model-signature diagnostics for the AI rivals.
- `qa:balance` checks for:
  - car profile bounds and 24 unique AI silhouettes
  - drift charge rates and gates, and player buffs
  - vehicle envelopes, swept contacts and racer physics integration

### Changed
- Player baseline top speed raised from 91 to 100 m/s (+9.89%) and acceleration from 31 to 33.5 (+8.06%).
- Base drift-meter charge raised from 0.105 to 0.125 per second. Charging requires the drift key, steering input and a minimum speed.
- Vehicle collision envelopes now include body kits and front/rear overhang. They are projected by the current yaw, so a drifting car's longer axis counts for road-edge and car-to-car clearance.
- Swept longitudinal contact tests and the same road-corridor constraint now apply to player/AI and AI/AI interactions.

### Fixed
- Grand Prix seam bug: each racer's previous-frame collision position is reset after the route coordinate system is rebased.

## [1.6.0] — Collision-Safe Scenery & Continuous Open-Road Grand Prix

### Changed
- Scenery clearance is checked along the whole road:
  - The full footprint of each mountain mesh is checked against 2,200 road samples. Unsafe mountains are moved farther out or skipped.
  - Cliffs, desert rocks, forest trees and large city/airport/industrial buildings get the same check.
- Grand Prix stage flow:
  - Intermediate regions change at 84% of the route, when the player reaches the handoff point. There is no intermediate finish line, gantry, results screen or restart countdown.
  - The final region runs to 100% before the Grand Prix ends. AI rivals stop at the final endpoint instead of looping.
- Each next region is anchored to the player's exact position and road tangent. All AI racers are re-based by the same amount, so relative gaps and cumulative standings carry over.
- The road bridge extends up to 1,880 m behind and ahead of the handoff, with denser curve sampling to reduce abrupt curvature changes.
- Road, kerbs and guardrails stay fully opaque. Biome scenery cross-fades over 8.2 s, and sky/fog/ground colours over 10.5 s.

### Fixed
- Removed the abrupt click sound at stage changes.

### Added
- Regression checks for player-triggered handoffs, full-length final stages, AI finish stopping, standings preservation and route-wide terrain clearance.

## [1.5.0] — Visuals, Handling & Seamless Tour Flow

### Changed
- Terrain rendering stabilised: dynamic shadow-map rendering disabled and fixed unlit ground/water surfaces used. Mountains are anchored to the terrain and placed farther from the driving corridor.
- More region landmarks: a countryside farmhouse, snow/ice crystals, and mountain/forest mine entrances, alongside the 1.4.0 landmarks.
- Player and AI car bodies extended and tapered into a low hypercar silhouette. The nitro exhaust moved to the longer rear.
- More inward drift steering and slip, so the travel vector enters the steered corner more decisively.
- Road widened slightly to 25.5 m.
- AI Grand Prix stage changes:
  - Old and new track worlds cross-fade over 4 seconds.
  - Route seam blending holds the tail dynamically based on the farthest AI gap, so trailing rivals stay on the previous route until they reach the joined segment.

## [1.4.0] — Terrain, Biomes, Hypercar Handling & Seamless Tours

### Added
- Landmarks:
  - desert wells, oasis pools and mine entrances
  - countryside windmills and a water tower
  - snow/ice lodges and cave tunnels
  - mountain tunnels and mine portals

### Changed
- The huge shadow-receiving ground replaced with a stable unlit terrain surface. Road shadow reception disabled and opaque water added to reduce depth/shadow flicker.
- Mountain meshes moved well outside the road safety envelope.
- Road width increased from 22 m to 24.5 m, with roadside rails, lights and markers moved to match.
- Drift rotation improved; the travel slip now turns the car into the corner instead of washing outward.
- Car silhouette rebuilt with a longer low nose, an elongated rear deck, longer side blades and a wider wheelbase.
- AI Grand Prix stages:
  - Each next track's start point and tangent align with the previous finish.
  - The start and end of each next circuit blend into the prior route for trailing AI traffic.
  - Sky, fog and ground colours interpolate over 5.5 seconds.

### Removed
- The visible "DRIFT ACTIVE" badge and the per-stage toast flash.

## [1.3.0] — 2026-11-21

### Changed
- All 20 generated circuits shortened to a 5.4 km target (about one minute at racing speed). Each route keeps a tightened version of its corner profile.
- AI Grand Prix reworked into a continuous multi-track tour:
  - Players choose 2–20 stages, and the game picks that many unique tracks at random.
  - Racers move to the next stage without a new countdown or intermediate results screen.
  - Player and AI progress carries over between stages, so overall positions and gaps stay continuous.
- Grand Prix proximity and standings now use linear tour distances instead of wrapped lap distances.
- The hard guardrail rebound became a soft scrape: a small steering correction, minimal speed loss, a quieter scrape sound and no camera shake.
- The 2D compatibility mode's track length and course-time labels updated to the one-minute target.

### Added
- Deterministic QA for course geometry, 2–20 stage selection, route uniqueness, seamless transitions and guardrail response.

## [1.2.1] — 2026-11-21

### Fixed
- Pressing right now turns the car right and pressing left turns it left.
- Lateral movement projection now matches the car's visible heading.
- The follow camera's forward vector now matches the model's local −Z front, so the camera no longer jumps to the wrong side when the countdown ends.
- Drift slip and barrier-reflection directions use the same coordinate convention.
- Front-wheel visual steering direction fixed for the player and AI cars.

### Added
- Deterministic regression checks for left/right steering, camera alignment, drift slip and barrier response.

## [1.2.0] — 2026-11-21

### Changed
- Rail-following player movement replaced with an independent vehicle heading and steering-driven forward/lateral motion.
- Automatic road-direction alignment removed. With no steering input the car can drift off the racing line on bends.
- The drift key changes the actual travel vector with a controlled slip angle. Drift nitro charge, tyre marks and smoke are kept.
- All 20 procedural routes reworked with more frequent linked bends and shorter straights.

### Fixed
- The ground plane is moved below the lowest sampled point of each track, so it no longer hides road meshes.

### Added
- Deterministic driving and track-geometry QA.

## [1.1.0] — 2026-11-20

### Added
- Next.js App Router shell with static export.
- Electron desktop shell with Windows NSIS and portable build targets.
- Resolution and fullscreen controls.
- Six remappable driving controls: accelerate, brake, left, right, drift and nitro.
- Achievement milestones and original synthesised background music.
- Error-log export, desktop log file support, and renderer error and crash logging.

### Notes
- The existing game HTML is preserved in `public/game/index.html`; the source project was left untouched.
