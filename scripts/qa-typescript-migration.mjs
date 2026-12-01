import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const exists = relative => fs.existsSync(path.join(root, relative));
const report = [];
function check(name, fn) {
  try { fn(); report.push({ name, status: 'PASS' }); }
  catch (error) { report.push({ name, status: 'FAIL', message: error instanceof Error ? error.message : String(error) }); }
}

check('version metadata is 2.2.3a', () => {
  const version = JSON.parse(read('public/version.json'));
  assert.equal(version.version, '2.2.3a');
  assert.equal(version.name, 'GRANDPRIX 26');
  assert.equal(JSON.parse(read('package.json')).version, '2.2.3-a', 'npm needs semver; 2.2.3a is displayed in game');
});
check('20 tracks are preserved', () => {
  const source = read('src/game/tracks/TrackData.ts').split('export const TRACK_THEMES')[0];
  assert.equal((source.match(/\{name:'/g) ?? []).length, 20);
});
check('20 vehicle entries are preserved', () => assert.equal((read('src/game/vehicles/CarData.ts').match(/\{id:'UR-X\d{2}'/g) ?? []).length, 20));
check('25 AI opponents are configured from GAME_INFO (26-car grid)', () => {
  const config = read('src/game/core/GameConfig.ts');
  assert.match(config, /aiOpponents:\s*25\b/);
  assert.match(config, /GRID_SIZE = GAME_INFO\.aiOpponents \+ 1/);
  const engine = read('src/game/runtime/MainEngine.ts');
  assert.match(engine, /for\(let i=0;i<AI_OPPONENT_COUNT;i\+\+\)aiCars\.push\(makeAICar\(i\)\)/);
  assert.doesNotMatch(engine, /i<24;|'\/ 25'|\|\|25\)/, 'no leftover 24/25 field-size literals');
});
check('HTML uses a single external module entry', () => {
  const html = read('public/game/index.html');
  assert.match(html, /<script type="module" src="\.\/main\.js"><\/script>/);
  assert.equal((html.match(/<script\b/g) ?? []).length, 1);
  assert.doesNotMatch(html, /<script\b[^>]*>\s*[^<\s]/i);
});
check('game CSS is extracted', () => {
  assert.match(read('public/game/index.html'), /<link rel="stylesheet" href="\.\/game\.css">/);
  assert.ok(fs.statSync(path.join(root, 'public/game/game.css')).size > 10000);
});
check('game entry and engine modules exist', () => {
  for (const file of ['src/game/main.ts','src/game/runtime/MainEngine.ts','src/game/core/GameEngine.ts','src/game/fallback/CanvasFallback.ts','src/game/input/SettingsBridge.ts']) assert.ok(exists(file), file);
});
check('fixed timestep and keyboard input are modular', () => {
  assert.match(read('src/game/core/GameConfig.ts'), /fixedDeltaSeconds:\s*1\s*\/\s*120/);
  assert.match(read('src/game/core/GameLoop.ts'), /class FixedTimestepLoop/);
  assert.match(read('src/game/input/InputManager.ts'), /class InputManager/);
  assert.match(read('src/game/runtime/MainEngine.ts'), /physicsLoop\.advance\(/);
  assert.match(read('src/game/runtime/MainEngine.ts'), /inputManager\.attach\(/);
});
check('2.2.0 input state is Set-backed and independently resolved', () => {
  const input = read('src/game/input/InputManager.ts');
  const controller = read('src/game/vehicles/VehicleController.ts');
  const engine = read('src/game/runtime/MainEngine.ts');
  assert.match(input, /new Set<string>\(\)/);
  assert.match(input, /keydown', this\.handleKeyDown, true/);
  assert.match(input, /keyup', this\.handleKeyUp, true/);
  assert.match(input, /handleFocusLost/);
  assert.match(controller, /input\.accelerate && input\.brake/);
  assert.match(controller, /input\.left === input\.right/);
  assert.match(engine, /resolveVehicleInput\(inputManager\.state\)/);
  assert.doesNotMatch(engine, /const keyState\s*=\s*inputManager\.state/);
});
check('input QA script is wired into the project QA command', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['qa:input'], 'node scripts/qa-input-system.mjs');
  assert.match(pkg.scripts.qa, /qa:input/);
  assert.ok(exists('scripts/qa-input-system.mjs'));
});
check('typed gameplay systems are split into modules', () => {
  for (const file of [
    'src/game/physics/DriftSystem.ts','src/game/physics/CollisionSystem.ts','src/game/physics/VehiclePhysics.ts',
    'src/game/physics/NitroSystem.ts','src/game/vehicles/CarData.ts','src/game/vehicles/CarManager.ts',
    'src/game/tracks/TrackData.ts','src/game/tracks/TrackManager.ts','src/game/ai/AIDifficulty.ts',
    'src/game/systems/GrandPrixSystem.ts','src/game/types/VehicleTypes.ts',
    'src/game/rendering/Camera.ts','src/game/rendering/Renderer.ts',
  ]) assert.ok(exists(file), file);
});
check('React TSX host and typed Electron entry points exist', () => {
  for (const file of ['src/components/GameCanvas.tsx','app/page.tsx','electron/main.ts','electron/preload.ts','electron/tsconfig.json']) assert.ok(exists(file), file);
  assert.match(read('electron/main.ts'), /contextIsolation: true/);
  assert.match(read('electron/main.ts'), /nodeIntegration: false/);
  assert.match(read('electron/main.ts'), /sandbox: true/);
});
check('Vercel uses the standard Next.js output while local/Electron builds keep static export', () => {
  const nextConfig = read('next.config.ts');
  assert.match(nextConfig, /process\.env\.VERCEL === '1'/, 'Vercel build detection must use the documented VERCEL environment variable');
  assert.match(nextConfig, /isVercelBuild\s*\?\s*\{\s*\}/s, 'Vercel must not set output: export');
  assert.match(nextConfig, /output:\s*'export'/, 'non-Vercel builds must keep Electron static export');
  assert.match(nextConfig, /assetPrefix:\s*'\.'/s, 'relative asset prefix must remain limited to static export');
  const vercel = JSON.parse(read('vercel.json'));
  assert.equal(vercel.buildCommand, 'npm run build:web');
  assert.equal(vercel.framework, 'nextjs');
  assert.ok(!Object.hasOwn(vercel, 'outputDirectory'), 'Vercel outputDirectory override must be omitted for Next.js');
});
check('strict TypeScript project configurations exist', () => {
  assert.equal(JSON.parse(read('tsconfig.json')).compilerOptions.strict, true);
  assert.equal(JSON.parse(read('tsconfig.game.json')).compilerOptions.strict, true);
  assert.equal(JSON.parse(read('electron/tsconfig.json')).compilerOptions.strict, true);
});
check('HTML has no inline scripts or static inline styles', () => {
  const html = read('public/game/index.html');
  assert.doesNotMatch(html, /style\s*=/i);
  assert.equal((html.match(/<script\b/g) ?? []).length, 1);
  assert.match(html, /<script type="module" src="\.\/main\.js"><\/script>/);
});
check('Electron uses a secure module-compatible custom protocol', () => {
  const source = read('electron/main.ts');
  assert.match(source, /registerSchemesAsPrivileged/);
  assert.match(source, /protocol\.handle\('ur'/);
  assert.match(source, /contextIsolation: true/);
  assert.match(source, /nodeIntegration: false/);
  assert.match(source, /sandbox: true/);
});
check('legacy compatibility boundaries are explicitly documented', () => {
  const files = ['src/game/runtime/MainEngine.ts','src/game/input/SettingsBridge.ts','src/game/fallback/CanvasFallback.ts'];
  for (const file of files) assert.match(read(file), /^\/\/ @ts-nocheck/m, file);
  assert.match(read('docs/TS_MIGRATION_2.1.0_KO.md'), /완전한 strict TypeScript/);
});

// ---------- 2.2.2 UI / preview / language checks ----------
const catalogKeys = file => new Set([...read(file).matchAll(/^\s*'([A-Za-z0-9_.\-{}]+)':/gm)].map(match => match[1]).concat([...read(file).matchAll(/,\s*'([A-Za-z0-9_.\-]+)':/g)].map(match => match[1])));
check('2.2.2 English and Korean catalogs have identical keys', () => {
  const en = catalogKeys('src/game/i18n/locales/en.ts');
  const ko = catalogKeys('src/game/i18n/locales/ko.ts');
  assert.ok(en.size > 300, `expected a full catalog, got ${en.size} keys`);
  assert.deepEqual([...en].filter(key => !ko.has(key)), [], 'missing in ko');
  assert.deepEqual([...ko].filter(key => !en.has(key)), [], 'extra in ko');
  assert.match(read('src/game/i18n/locales/ko.ts'), /export const ko: Catalog/);
});
check('2.2.2 every data-i18n key in the HTML exists in the English catalog', () => {
  const en = catalogKeys('src/game/i18n/locales/en.ts');
  const html = read('public/game/index.html');
  const keys = [...html.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)].map(match => match[1]);
  for (const match of html.matchAll(/data-i18n-attr="([^"]+)"/g)) for (const pair of match[1].split(',')) keys.push(pair.split(':')[1]);
  assert.ok(keys.length > 100, `expected the HTML to be translated, got ${keys.length} keys`);
  assert.deepEqual([...new Set(keys)].filter(key => !en.has(key)), []);
});
check('2.2.2 default language is English and the browser language is never auto-detected', () => {
  const i18n = read('src/game/i18n/index.ts');
  assert.match(i18n, /DEFAULT_LANGUAGE[^=]*=\s*'en'/);
  assert.match(i18n, /LANGUAGE_STORAGE_KEY\s*=\s*'ur_language'/);
  for (const file of ['src/game/i18n/index.ts','src/components/LanguageProvider.tsx','src/game/runtime/MainEngine.ts']) assert.doesNotMatch(read(file), /navigator\.(language|languages)/, file);
  assert.match(read('app/layout.tsx'), /<html lang="en">/);
});
check('2.2.2 main menu shows exactly four primary entries', () => {
  const html = read('public/game/index.html');
  assert.equal((html.match(/data-main-menu="/g) ?? []).length, 4);
  for (const id of ['startBtn','aiStartBtn','garageBtn','settingsBtn']) assert.match(html, new RegExp(`id="${id}"[^>]*data-main-menu`));
  assert.doesNotMatch(html, /id="(trackBtn|lapSelect|trackScreen|garagePreviewCanvas)"/);
});
check('2.2.2 UI stylesheet and preview module are wired', () => {
  assert.match(read('public/game/index.html'), /<link rel="stylesheet" href="\.\/ui\.css">/);
  const preview = read('src/game/rendering/VehiclePreview.ts');
  assert.doesNotMatch(preview, /@ts-nocheck/);
  assert.match(preview, /dispose\(\): void/);
  assert.match(preview, /visibilitychange/);
  assert.match(preview, /ResizeObserver/);
  const engine = read('src/game/runtime/MainEngine.ts');
  assert.match(engine, /showVehiclePreview\('garagePreviewHost'/);
  assert.match(engine, /\$\{prefix\}PreviewHost/);
  for (const host of ['taPreviewHost','gpPreviewHost','garagePreviewHost']) assert.match(read('public/game/index.html'), new RegExp(`id="${host}"`));
});
check('2.2.2 every setup screen offers Back and Home', () => {
  const html = read('public/game/index.html');
  for (const id of ['timeAttackScreen','grandPrixScreen','garageScreen','settingsScreen']) {
    const start = html.indexOf(`id="${id}"`);
    assert.ok(start > 0, id);
    const next = html.indexOf('class="ur-screen', start + 10);
    const section = html.slice(start, next > 0 ? next : undefined);
    assert.match(section, /data-nav="back"/, `${id} back`);
    assert.match(section, /data-nav="home"/, `${id} home`);
  }
});

// ---------- 2.2.3a GRANDPRIX 26 checks ----------
check('2.2.3a grid uses one helper for unique slots and every AI car', () => {
  const engine = read('src/game/runtime/MainEngine.ts');
  assert.match(engine, /function aiGridSlot\(i\)\{return i>=GRID_PLAYER_SLOT\?i\+1:i\}/);
  assert.match(engine, /for\(let i=0;i<aiCars\.length;i\+\+\)\{const slot=aiGridSlot\(i\)/);
  assert.match(engine, /uniqueAiIds:new Set\(aiCars\.map\(r=>r\.id\)\)\.size===aiCars\.length/);
  // 26 slots in 3 columns: 9 rows, player at slot 13, all slots distinct.
  const slots = new Set([13]); for (let i = 0; i < 25; i++) slots.add(i >= 13 ? i + 1 : i);
  assert.equal(slots.size, 26); assert.equal(Math.max(...slots), 25);
});
check('2.2.3a field-size text comes from config placeholders, not literals', () => {
  for (const file of ['src/game/i18n/locales/en.ts', 'src/game/i18n/locales/ko.ts']) {
    const text = read(file);
    assert.doesNotMatch(text, /\b24 AI|AI 24|\/ 25\b|of 25\b|25-car|25대/, file);
    for (const key of ['gp.participantsValue', 'gp.aiOpponentsValue', 'finish.gpPosition']) assert.match(text, new RegExp(`'${key.replace('.', '\\.')}': '[^']*\\{(gridSize|aiCount)\\}`), `${file} ${key}`);
  }
  assert.match(read('src/game/i18n/index.ts'), /aiCount: GAME_INFO\.aiOpponents/);
});
check('2.2.3a user-facing name is GRANDPRIX 26; storage keys unchanged', () => {
  for (const file of ['public/game/index.html', 'app/layout.tsx', 'src/components/GameCanvas.tsx', 'electron/main.ts', 'src/game/i18n/locales/en.ts', 'src/game/i18n/locales/ko.ts']) {
    assert.doesNotMatch(read(file).replace(/LEGACY_PACKAGED_USER_DATA_DIR = 'ULTIMATE RACING'/, ''), /ULTIMATE RACING/, file);
  }
  assert.match(read('public/game/index.html'), /<title>GRANDPRIX 26<\/title>/);
  assert.equal(JSON.parse(read('package.json')).build.productName, 'GRANDPRIX 26');
  const engine = read('src/game/runtime/MainEngine.ts');
  for (const key of ['ur_economy_v1', 'ur_selected_car', 'ur_selected_track', 'ur_gp_classification_v1']) assert.ok(engine.includes(key), key);
  assert.match(read('src/game/i18n/index.ts'), /LANGUAGE_STORAGE_KEY = 'ur_language'/);
  assert.match(read('electron/main.ts'), /app\.setPath\('userData'/, 'packaged Electron keeps the legacy userData folder');
});

for (const item of report) console.log(`${item.status.padEnd(4)} ${item.name}${item.message ? ` — ${item.message}` : ''}`);
const failed = report.filter(item => item.status === 'FAIL');
console.log(`\n${report.length - failed.length}/${report.length} migration checks passed.`);
if (failed.length) process.exitCode = 1;
