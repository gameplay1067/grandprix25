# 2.0.1 legacy QA scripts

These scripts were written against the monolithic `public/game/index.html` JavaScript source. In 2.1.0 the game runtime moved to `src/game/**/*.ts` and generated `public/game/**/*.js`, so the old source-location assumptions no longer apply.

The scripts are retained for historical reference, but are intentionally not included in the 2.1.0 `npm run qa` command. The new checks are `scripts/qa-typescript-migration.mjs` and `scripts/qa-runtime-output.mjs`. Feature-level runtime tests need to be ported to the modular APIs before they can be described as passing.
