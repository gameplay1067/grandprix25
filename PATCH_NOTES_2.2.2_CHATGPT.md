# ULTIMATE RACING 2.2.2 — ChatGPT Independent Implementation

Base: `main` at `df95623d25c4f43e59fd4ab824e080e2442e8566` (package/version 2.2.1)
Target branch: `feature/2.2.2-chatgpt`

## Included changes

- Exactly four visible main-menu actions: Time Attack, AI Grand Prix, Garage, Settings. Legacy Records, Track Selection and Controls navigation remain available internally through Settings or setup screens.
- New Time Attack setup screen with a live vehicle preview, actual selected track metadata, SVG circuit preview, personal best and Start Race action.
- Grand Prix vehicle preview, difficulty selector connected to the existing engine difficulty state, fixed 24-opponent display, existing 2–20 circuit count and existing Normal/Ghost AI mode.
- Garage collection statistics derived from the existing economy state: coins, owned, locked, total and collection completion.
- Three independently lazy-created Three.js preview renderers (Garage, Time Attack, Grand Prix). They wait for a measurable visible canvas, resize through ResizeObserver, stop rendering while hidden, release observers/listeners and renderer resources when a panel closes, support pointer-drag camera orbit, expose WebGL error/context-loss state and do not use image placeholders.
- English/Korean language selector. `ur_language` is isolated from economy, save, record and settings keys. A missing/unsupported language resolves to English; switching language updates the existing iframe UI and legacy accessibility labels without page reload. English/Korean legacy phrase pairs are direction-checked by QA.
- Return navigation from Garage and Track Selection to the setup screen that opened them.


## File inventory

Modified by the guarded apply script:
- `public/game/index.html`
- `src/game/runtime/MainEngine.ts`
- `app/layout.tsx`
- `package.json`
- `public/version.json`

Added by the package:
- `public/game/2.2.2.css`
- `src/game/i18n/index.ts`
- `src/game/i18n/locales/en.ts`
- `src/game/i18n/locales/ko.ts`
- `scripts/qa-2.2.2-ui-i18n.mjs`
- `scripts/apply-2.2.2-chatgpt-patch.mjs` (local apply utility; not a runtime dependency)
- `README_2.2.2_KO.md`, `PATCH_NOTES_2.2.2_CHATGPT.md`, `docs/QA_REPORT_2.2.2_CHATGPT_KO.md`

No source files are deleted by this patch.

## Existing behavior preserved

- Vehicle catalog, prices, ownership and equipment selection.
- Existing 20-track catalog and best-lap keys.
- Existing Grand Prix 2–20 unique route selection, 24 AI opponents and AI Ghost Mode.
- Existing difficulty values: Easy, Normal, Hard and Expert.
- Existing economy, history, records, audio, graphics and key-binding storage keys.

## Important implementation note

The game UI is rendered by `public/game/index.html` inside the Next.js iframe, so the UI is updated in the iframe document and its game runtime. `LanguageProvider.tsx` is not introduced: React does not own the iframe's internal DOM; the language module is loaded by the in-iframe game engine instead.

## Not implemented / not claimed

- The 2.2.1 code did not expose a Time Attack Ghost setting. This patch does not invent or claim a new Time Attack ghost implementation.
- AI opponent count remains fixed at 24, matching the existing game engine. The setup UI displays the actual count rather than pretending to provide a variable count setting.
- The 3D track map remains the existing generated SVG route visualization; it is not a new Three.js scene preview.

## Validation status

The patch application script checks the current local branch (`feature/2.2.2-chatgpt`), exact base SHA, 2.2.1 version and every source anchor before writing. It refuses to modify `main` or another branch. It makes a timestamped backup before modifying existing files.

The packaged QA script contains static/integration-structure checks. A successful run is not proof of browser rendering or production build behavior.

The following require execution in the user's local environment and are currently **NOT TESTED** in this package-generation environment:

- `npm run typecheck`
- `npm run build:web` / Next.js production build
- Electron build and runtime
- Vercel deployment
- Actual Chrome/Edge and Electron WebGL rendering, context restoration and repeated screen-navigation soak
- Hardware FPS and the 80 FPS target
- Real user save migration/reopen checks

Do not mark those items PASS until run on the target environment.
