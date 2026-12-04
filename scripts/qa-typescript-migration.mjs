import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const exists = relative => fs.existsSync(path.join(root, relative));
const report = [];
function check(name, fn) {
  try { fn(); report.push({ name, status: 'PASS' }); }
  catch (error) { report.push({ name, status: 'FAIL', message: error instanceof Error ? error.message : String(error) }); }
}

check('version metadata is 2.2.6', () => {
  const version = JSON.parse(read('public/version.json'));
  assert.equal(version.version, '2.2.6');
  assert.equal(version.previousVersion, '2.2.5');
  assert.equal(version.name, 'GRANDPRIX 26');
  assert.equal(JSON.parse(read('package.json')).version, '2.2.6');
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
  assert.match(read('docs/ARCHITECTURE.md'), /완전한 strict TypeScript/);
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

// ---------- 2.2.4 rally realism / speed drift / GP road / secret coin producer ----------
const gameModule = path => import(new URL(`../public/game/${path}`, import.meta.url).href);
const drift = await gameModule('physics/DriftSystem.js');
const secret = await gameModule('systems/SecretCoinProducer.js');
const config = await gameModule('core/GameConfig.js');
const cars = await gameModule('vehicles/CarData.js');
check('2.2.4 steering curve: 0 at standstill, sharpest at low speed, smooth and stable at high speed', () => {
  assert.equal(drift.steeringYawRateForSpeed(0), 0);
  const r = v => drift.steeringYawRateForSpeed(v);
  assert.ok(r(8) > r(38) && r(14) > r(60), 'low speed turns faster than mid/high');
  for (const v of [4, 8, 14]) assert.ok(v / r(v) < 20, `very low/low speed radius at ${v} m/s is tight`);
  assert.ok(Math.abs(r(100) - r(75)) < .02, 'near top speed the yaw rate is flat (no snap)');
  assert.ok(drift.steeringResponseForSpeed(5, false) < drift.steeringResponseForSpeed(90, false), 'response is quicker at low speed');
  let prev = r(0); for (let v = .25; v <= 130; v += .25) { const now = r(v); assert.ok(Math.abs(now - prev) < .08, `no jump at ${v}`); prev = now; }
});
check('2.2.4 drift angle grows with speed, shrinks with speed, and is independent of the steering curve', () => {
  const a = v => drift.driftAngleLimitForSpeed(v);
  for (let v = 0; v < 110; v += 1) assert.ok(a(v + 1) >= a(v) - 1e-9, `monotonic at ${v}`);
  assert.ok(a(20) < .22 && a(100) > .5, 'small at low speed, large near top speed');
  assert.notEqual(drift.STEERING_YAW_RATE_CURVE, drift.DRIFT_ANGLE_CURVE);
  assert.equal(drift.speedDriftBodyAngleTarget(1, false, 80, 1, 1), 0);
  assert.ok(drift.speedDriftBodyAngleTarget(1, true, 90, 1, 1) < -0.45);
  assert.ok(Math.abs(drift.speedDriftBodyAngleTarget(.5, true, 90, 1, 1)) < Math.abs(drift.speedDriftBodyAngleTarget(1, true, 90, 1, 1)), 'analog steer scales the angle');
  assert.equal(drift.approachAngle(0, 1, 1.35, 1 / 120), 1.35 / 120, 'per-step change is rate limited');
});
check('2.2.4 road width: Time Attack unchanged, AI Grand Prix moderately wider, one shared track generator', () => {
  assert.equal(config.GAME_CONFIG.roadWidth, 25.5);
  const ratio = config.GAME_CONFIG.grandPrixRoadWidth / config.GAME_CONFIG.roadWidth;
  assert.ok(ratio > 1.05 && ratio < 1.2, `ratio ${ratio}`);
  const engine = read('src/game/runtime/MainEngine.ts');
  assert.match(engine, /function roadWidthForMode\(mode\)\{return mode==='grandprix'\?GAME_CONFIG\.grandPrixRoadWidth:GAME_CONFIG\.roadWidth\}/);
  assert.match(engine, /function buildTrackWorld\([^)]*\)\{\n  ROAD_WIDTH=roadWidthForMode\(roadWidthMode\)/);
  assert.equal((engine.match(/function buildTrackWorld\(/g) ?? []).length, 1);
});
check('2.2.4 car proportions: narrower body and collision envelope use the same scale', () => {
  assert.ok(cars.BODY_WIDTH_SCALE > .6 && cars.BODY_WIDTH_SCALE < .9);
  for (const car of cars.CAR_DATA) {
    const bodyLength = car.length * 1.52, bodyWidth = cars.bodyWidthFor(car.width) * .98;
    const ratio = bodyLength / bodyWidth; assert.ok(ratio > 1.9 && ratio < 2.5, `${car.id} length:width ${ratio.toFixed(2)}`);
    assert.equal(cars.vehicleEnvelope(car).halfWidth, cars.bodyWidthFor(car.width) * .56 + .24);
  }
  assert.equal(new Set(cars.CAR_DATA.map(car => car.width)).size > 10, true, 'cars keep individual widths');
});
check('2.2.4 secret password: exact answer, fixed English texts', () => {
  assert.equal(secret.SECRET_TEXT.wrongPassword, 'password is incorrect');
  assert.equal(secret.SECRET_TEXT.producerTitle, 'secret coin producer');
  assert.equal(secret.isSecretPasswordCorrect('incorrect'), true);
  assert.equal(secret.isSecretPasswordCorrect('  InCorrect '), true);
  for (const bad of ['', 'correct', 'incorrect!', 'in correct', null]) assert.equal(secret.isSecretPasswordCorrect(bad), false, String(bad));
  const html = read('public/game/index.html');
  assert.match(html, /id="secretPasswordInput"[^>]*|type="password" id="secretPasswordInput"/);
  assert.match(html, /<input type="password" id="secretPasswordInput"/);
  assert.match(html, /id="secretPasswordEntry" hidden/);
  const secretBlock = html.slice(html.indexOf('id="secretPasswordScreen"'), html.indexOf('<!-- ===== TIME ATTACK SETUP'));
  assert.doesNotMatch(secretBlock, /data-i18n/, 'secret screens never go through i18n');
  for (const file of ['src/game/i18n/locales/en.ts', 'src/game/i18n/locales/ko.ts']) assert.doesNotMatch(read(file), /password is incorrect|secret coin producer/i, file);
});
check('2.2.4 secret click counter: 5 clicks no, 6 clicks yes, reset and gap reset', () => {
  const c = new secret.SecretClickCounter();
  for (let i = 0; i < 5; i++) assert.equal(c.click(i * 100), false);
  assert.equal(c.click(600), true);
  for (let i = 0; i < 5; i++) c.click(1000 + i * 100); c.reset(); assert.equal(c.click(2000), false); assert.equal(c.value, 1);
  const g = new secret.SecretClickCounter(); for (let i = 0; i < 5; i++) g.click(i * 100); assert.equal(g.click(5000), false, 'a long pause restarts the sequence');
});
check('2.2.4 coin operations validate input and never go negative', () => {
  assert.deepEqual(secret.applyCoinOperation(500, 'add', 1000), { ok: true, before: 500, after: 1500 });
  assert.deepEqual(secret.applyCoinOperation(500, 'subtract', 200), { ok: true, before: 500, after: 300 });
  assert.equal(secret.applyCoinOperation(500, 'subtract', 501).ok, false);
  assert.deepEqual(secret.applyCoinOperation(500, 'set', 100000), { ok: true, before: 500, after: 100000 });
  assert.equal(secret.applyCoinOperation(secret.SECRET_MAX_COINS, 'add', 1).ok, false);
  for (const bad of ['-5', 'NaN', 'Infinity', '1e9', '12.5', 'abc', '', '9999999999999999999']) assert.equal(secret.parseCoinAmount(bad).ok, false, bad);
  assert.deepEqual(secret.parseCoinAmount('100,000'), { ok: true, value: 100000 });
  const engine = read('src/game/runtime/MainEngine.ts');
  assert.match(engine, /setCoins:value=>\{if\(!Number\.isSafeInteger\(value\)\|\|value<0\)return false;const before=JSON\.stringify\(economy\);economy\.coins=value;if\(!saveEconomy\(\)\)/);
});

// ---------- 2.2.5 GP race flow: notices, skip rule, classification, parc fermé ----------
const flow = await gameModule('systems/RaceFlow.js');
check('2.2.5 skip button: only after the player finished, 10 s waited, AI still racing, not finalised', () => {
  assert.equal(flow.GP_SKIP_DELAY_S, 10);
  const base = { playerFinished: true, waitSeconds: 10, unfinishedAi: 3, finalized: false };
  assert.equal(flow.skipButtonVisible(base), true);
  assert.equal(flow.skipButtonVisible({ ...base, waitSeconds: 9.99 }), false);
  assert.equal(flow.skipButtonVisible({ ...base, playerFinished: false }), false);
  assert.equal(flow.skipButtonVisible({ ...base, unfinishedAi: 0 }), false);
  assert.equal(flow.skipButtonVisible({ ...base, finalized: true }), false);
});
check('2.2.5 track notice: shown only in the lead-in window before a non-final checkpoint', () => {
  const trigger = 4536;
  assert.equal(flow.trackNoticePhase(trigger - flow.TRACK_NOTICE_LEAD_M - 1, trigger, false), 'none');
  assert.equal(flow.trackNoticePhase(trigger - flow.TRACK_NOTICE_LEAD_M + 1, trigger, false), 'ahead');
  assert.equal(flow.trackNoticePhase(trigger - 10, trigger, true), 'none');
  assert.ok(flow.TRACK_NOTICE_AHEAD_S >= 3 && flow.TRACK_NOTICE_CHANGED_S >= 3, 'notices stay long enough to read');
});
check('2.2.5 classification: finishers keep finish order, unfinished ranked by real progress, 26 unique', () => {
  const entries = [];
  for (let i = 0; i < 26; i++) entries.push({ id: `c${i}`, isPlayer: i === 0, name: `C${i}`, finished: i < 8, finishTime: i < 8 ? 300 + (7 - i) : null, courseDistance: i < 8 ? 20000 : 15000 + i * 37, trackIndex: i < 8 ? 3 : (i % 2 ? 3 : 2), speed: 50, bestLapTime: null, liveOrder: 25 - i });
  const rows = flow.classifyGrandPrix(entries);
  assert.equal(rows.length, 26);
  assert.equal(new Set(rows.map(r => r.position)).size, 26);
  assert.deepEqual(rows.slice(0, 8).map(r => r.id), ['c7', 'c6', 'c5', 'c4', 'c3', 'c2', 'c1', 'c0']);
  assert.ok(rows.slice(8).every(r => r.status === 'classified'));
  for (let i = 9; i < 26; i++) {
    const a = rows[i - 1], b = rows[i];
    assert.ok(a.trackIndex > b.trackIndex || (a.trackIndex === b.trackIndex && a.courseDistance >= b.courseDistance), `${a.id} before ${b.id}`);
  }
  assert.deepEqual(flow.classifyGrandPrix(entries).map(r => r.id), rows.map(r => r.id), 'deterministic (no randomness)');
  assert.throws(() => flow.classifyGrandPrix([...entries, entries[3]]), /Duplicate/);
});
check('2.2.5 parc fermé: 26 unique slots past the line, no overlap, stop law is monotone', () => {
  const slots = flow.parcLayout(26);
  assert.equal(slots.length, 26);
  assert.equal(new Set(slots.map(s => `${s.along}:${s.lane}`)).size, 26);
  for (const s of slots) assert.ok(s.along > 0, 'every slot is past the finish line');
  for (let i = 0; i < 26; i++) for (let j = i + 1; j < 26; j++) {
    const a = slots[i], b = slots[j];
    assert.ok(Math.abs(a.along - b.along) >= 9.9 || Math.abs(a.lane - b.lane) >= 8.3, `slots ${a.position}/${b.position} overlap`);
  }
  assert.equal(flow.parcTargetSpeed(0, 50), 0);
  assert.ok(flow.parcTargetSpeed(100, 80) > flow.parcTargetSpeed(10, 80));
  assert.equal(flow.parcTargetSpeed(1e6, 42), 42);
  assert.ok(flow.followSpeedLimit(-1, 20) < 20, 'an overlapping follower drops back');
  assert.equal(flow.followSpeedLimit(-1, 0), 0);
  assert.ok(flow.followSpeedLimit(10, 0) > flow.followSpeedLimit(1, 0));
  for (let i = 1; i < 26; i++) assert.ok(slots[i - 1].along - slots[i].along >= 11, 'neighbouring slots leave room to swap lanes (> two car lengths + margin)');
  assert.equal(flow.approachSpeed(10, 0, 0.5, 7, 4), 8);
  assert.equal(flow.approachSpeed(0, 10, 0.5, 7, 4), 3.5);
});
check('2.2.5 engine wiring: shared finish line, single finalisation, QA hooks gated by ?qa=1', () => {
  const engine = read('src/game/runtime/MainEngine.ts');
  assert.match(engine, /rival\.distance>=finishLineDistance\(\)/);
  assert.match(engine, /if\(gameMode!=='grandprix'\|\|raceFlow\.finalized\|\|!playerFinished\)return false;/);
  assert.match(engine, /get\('qa'\)==='1'/);
  assert.doesNotMatch(engine, /distanceAlong=raceStartDistance\+trackLength;speed=0;playerFinished=true/, 'the old hard stop at the finish is gone');
  const html = read('public/game/index.html');
  assert.match(html, /id="trackNotice"/);
  assert.match(html, /id="gpSkipBtn"[^>]*hidden/);
});

// The canvas shim lets the real Three.js scene builder run without a browser GPU.
const { GrandPrixPodium, podiumSkipAvailable, PODIUM_DURATION, PODIUM_EXIT_DURATION, PODIUM_AFTERGLOW_DURATION } =
  await gameModule('rendering/GrandPrixPodium.js');
function withPodium(topThree, test) {
  const gradient = { addColorStop() {} };
  const context = { fillRect() {}, fillText() {}, createLinearGradient() { return gradient; }, createRadialGradient() { return gradient; } };
  const oldDocument = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  const geometry = new THREE.BoxGeometry();
  const ghost = new THREE.MeshStandardMaterial({ transparent: true, opacity: .43 });
  const opaque = new THREE.MeshStandardMaterial();
  const model = new THREE.Group();
  const body = new THREE.Mesh(geometry, ghost);
  body.userData.urOriginalMaterial = opaque;
  model.add(body);
  let podium;
  let resultsOpened = 0;
  try {
    podium = new GrandPrixPodium(THREE, topThree.map((id, index) => ({
      id, position: index + 1, name: id === 'player' ? 'You' : id,
      carName: `Vehicle ${index + 1}`, color: 0xabcabc, time: '12:00.000', model,
    })), { event: 'AI Grand Prix', headline: 'Final Results' }, 16 / 9, () => resultsOpened++);
    const borrowed = podium.scene.children.filter(object => object.isGroup && object.children.some(child => child.material === opaque));
    assert.equal(borrowed.length, 3, 'the podium borrows all three live opaque vehicle materials');
    assert.equal(body.material, ghost, 'the race retains its Ghost material');
    test(podium, () => resultsOpened);
  } finally {
    podium?.dispose();
    geometry.dispose(); ghost.dispose(); opaque.dispose();
    if (oldDocument === undefined) delete globalThis.document;
    else globalThis.document = oldDocument;
  }
}
check('2.2.6 podium keeps the finalized order for player and AI winners', () => {
  for (const ids of [['player', 'rival-04', 'rival-01'], ['rival-04', 'player', 'rival-01'], ['rival-04', 'rival-01', 'player']]) {
    withPodium(ids, podium => {
      assert.deepEqual(podium.results.map(row => row.id), ids);
      assert.deepEqual(podium.results.map(row => row.position), [1, 2, 3]);
      assert.ok(Object.isFrozen(podium.results) && podium.results.every(Object.isFrozen));
    });
  }
});
check('2.2.6 podium reaches each reveal and finishes once at 60 seconds', () => {
  withPodium(['player', 'rival-04', 'rival-01'], (podium, opened) => {
    assert.equal(podium.skipAvailable, false);
    assert.ok(!podium.skip());
    podium.update(4.99);
    assert.ok(!podium.skipAvailable);
    podium.update(.01);
    assert.ok(podium.skipAvailable);
    podium.update(2);
    assert.ok(podium.diagnostics().particles > 0);
    const cast = podium.diagnostics().people;
    podium.update(32);
    const dropping = podium.diagnostics();
    assert.ok(dropping.board > 0 && dropping.board < 1);
    assert.deepEqual(dropping.rows, [0, 0, 0]);
    assert.equal(dropping.people, cast);
    podium.update(5);
    assert.deepEqual(podium.diagnostics().rows, [1, 0, 0]);
    podium.update(9);
    assert.deepEqual(podium.diagnostics().rows, [1, 1, 1]);
    assert.ok(podium.diagnostics().particles > 0);
    assert.equal(podium.diagnostics().aftermath, false);
    podium.update(6.999);
    assert.equal(opened(), 0);
    podium.update(.002);
    assert.equal(podium.phase, 'complete');
    podium.finishOnce();
    assert.equal(opened(), 1);
    assert.equal(PODIUM_DURATION, 60);
  });
});
check('2.2.6 skip is idempotent, clears the cast and keeps the board and debris', () => {
  for (const start of [5, 23, 36, 51.2, 59.9]) withPodium(['rival-04', 'rival-01', 'player'], (podium, opened) => {
    podium.update(start);
    const final = podium.results;
    assert.ok(podium.skip());
    assert.ok(!podium.skip());
    assert.ok(!podiumSkipAvailable(podium.phase, start));
    podium.update(1);
    assert.equal(podium.phase, 'exit');
    assert.ok(podium.diagnostics().people > 0);
    podium.update(PODIUM_EXIT_DURATION);
    const aftermath = podium.diagnostics();
    assert.equal(aftermath.phase, 'aftermath');
    assert.equal(aftermath.people, 0);
    assert.equal(aftermath.board, 1);
    assert.deepEqual(aftermath.rows, [1, 1, 1]);
    assert.equal(aftermath.results, final);
    assert.ok(aftermath.aftermath);
    podium.update(PODIUM_AFTERGLOW_DURATION);
    assert.equal(opened(), 1);
    assert.ok(!podium.skip());
  });
});

for (const item of report) console.log(`${item.status.padEnd(4)} ${item.name}${item.message ? ` — ${item.message}` : ''}`);
const failed = report.filter(item => item.status === 'FAIL');
console.log(`\n${report.length - failed.length}/${report.length} migration checks passed.`);
if (failed.length) process.exitCode = 1;
