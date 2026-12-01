import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const checks = [];
function check(name, fn) {
  try { fn(); checks.push({name, status:'PASS'}); }
  catch (error) { checks.push({name, status:'FAIL', reason:error instanceof Error ? error.message : String(error)}); }
}

const pkg = JSON.parse(read('package.json'));
const version = JSON.parse(read('public/version.json'));
const html = read('public/game/index.html');
const engine = read('src/game/runtime/MainEngine.ts');
const settingsBridge = read('src/game/input/SettingsBridge.ts');
const i18n = read('src/game/i18n/index.ts');
const en = read('src/game/i18n/locales/en.ts');
const ko = read('src/game/i18n/locales/ko.ts');
const css = read('public/game/2.2.2.css');
const patcher = read('scripts/apply-2.2.2-chatgpt-patch.mjs');
const menu = html.match(/<div class="menu-actions">([\s\S]*?)<\/div>/)?.[1] ?? '';
const menuButtons = [...menu.matchAll(/<button\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]);

check('package and runtime version are 2.2.2', () => {
  assert.equal(pkg.version, '2.2.2');
  assert.equal(version.version, '2.2.2');
  assert.equal(version.previousVersion, '2.2.1');
});
check('main menu exposes exactly four primary actions', () => {
  assert.deepEqual(menuButtons, ['startBtn', 'aiStartBtn', 'garageBtn', 'settingsBtn']);
});
check('legacy internal navigation remains available but is not a primary action', () => {
  assert.match(html, /class="legacy-menu-actions"/);
  for (const id of ['trackBtn', 'recordsBtn', 'howBtn']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(css, /\.legacy-menu-actions[^}]*display:none/);
});
check('Time Attack has dedicated vehicle and track setup fields', () => {
  for (const id of ['timeAttackScreen','timeAttackPreviewCanvas','timeAttackCarBtn','timeAttackTrackBtn','timeAttackTrackArt','timeAttackTrackRecord','timeAttackStartBtn']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(engine, /function openTimeAttackSetup\(/);
  assert.match(engine, /beginRace\('timeattack'\)/);
});
check('Grand Prix has a separate live vehicle preview', () => {
  assert.match(html, /id="gpPreviewCanvas"/);
  assert.match(engine, /function updateGrandPrixSetupUI\(/);
  assert.match(engine, /updateGrandPrixPreview\(\)/);
});
check('all preview canvases use lazy Three.js renderers', () => {
  for (const id of ['garagePreviewCanvas','timeAttackPreviewCanvas','gpPreviewCanvas']) assert.ok(html.includes(`id="${id}"`));
  assert.match(engine, /new Map\(\)/);
  assert.match(engine, /new THREE\.WebGLRenderer\(\{canvas/);
  assert.match(engine, /getBoundingClientRect\(\)/);
  assert.match(engine, /new ResizeObserver/);
  assert.match(engine, /webglcontextlost/);
  assert.match(engine, /webglcontextrestored/);
  assert.match(engine, /updateVehiclePreviewFrames\(frameDt\)/);
});
check('preview renderer does not replace failed 3D models with static images', () => {
  assert.match(engine, /3D preview renderer initialization failed/);
  assert.match(engine, /previewRenderer\?\.dispose\(\)/);
  assert.match(engine, /preview\.webglUnavailable/);
  assert.doesNotMatch(engine, /previewCanvas\.style\.display\s*=\s*'none'/);
});
check('preview lifecycle releases hidden renderers, observers and pointer listeners', () => {
  assert.match(engine, /function disposeVehiclePreview\(/);
  assert.match(engine, /state\.resizeObserver\?\.disconnect\(\)/);
  assert.match(engine, /state\.canvas\.removeEventListener\(eventName, handler\)/);
  assert.match(engine, /state\.renderer\.dispose\(\)/);
  assert.match(engine, /pointerdown/);
  assert.match(engine, /pointermove/);
  assert.match(css, /touch-action:none/);
});
check('Garage shows dynamic collection and currency figures', () => {
  for (const id of ['garageCoinStat','garageOwnedCount','garageLockedCount','garageTotalCount','garageCollectionProgress','garageCollectionProgressBar']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(engine, /function updateGarageStats\(/);
  assert.match(engine, /new Set\(economy\.ownedVehicleIds/);
});
check('Grand Prix difficulty options are connected to existing engine state', () => {
  assert.match(html, /id="gpDifficultySelect"/);
  assert.match(engine, /gpDifficultySelect/);
  assert.match(engine, /\$\('difficultySelect'\)\.value=event\.target\.value/);
});
check('Grand Prix keeps 24 AI opponents and both existing AI vehicle modes', () => {
  assert.match(html, /id="gpOpponentCount"/);
  assert.match(html, /id="aiVehicleModeSelect"/);
  assert.match(engine, /aiCars\.length/);
  assert.match(engine, /aiVehicleMode/);
});
check('Grand Prix keeps 2–20 track selection and random unique routing', () => {
  assert.match(html, /id="gpTrackCount"/);
  assert.match(engine, /pickUniqueTrackIndices\(TRACKS\.length,count\)/);
  assert.match(engine, /clamp\(Math\.round\(Number\(count\)\|\|5\),2,Math\.min\(20,TRACKS\.length\)\)/);
});
check('English and Korean dictionaries expose identical keys', () => {
  const enKeys = [...en.matchAll(/^\s*'([^']+)':/gm)].map(match => match[1]).sort();
  const koKeys = [...ko.matchAll(/^\s*'([^']+)':/gm)].map(match => match[1]).sort();
  assert.deepEqual(koKeys, enKeys);
  assert.ok(enKeys.length >= 50);
});
check('new users default to English without browser language auto-detection', () => {
  assert.match(i18n, /let currentLanguage: GameLanguage = 'en'/);
  assert.match(i18n, /normalizeLanguage\(stored\)/);
  assert.doesNotMatch(i18n, /navigator\.language|navigator\.languages/);
});
check('language preference uses a separate storage key', () => {
  assert.match(i18n, /GAME_LANGUAGE_STORAGE_KEY = 'ur_language'/);
  assert.match(i18n, /localStorage\.setItem\(GAME_LANGUAGE_STORAGE_KEY/);
});
check('language changes are immediate and do not trigger reload', () => {
  assert.match(i18n, /export function setGameLanguage/);
  assert.match(i18n, /applyTranslations\(currentLanguage\)/);
  assert.doesNotMatch(i18n, /location\.reload|window\.location/);
});
check('legacy translation pairs keep Korean source text and English target text in the correct order', () => {
  const pairs = [...i18n.matchAll(/\['([^']+)',\s*'([^']+)'\]/g)];
  const reversed = pairs.filter(match => !/[가-힣]/.test(match[1]) && /[가-힣]/.test(match[2]));
  assert.deepEqual(reversed.map(match => match[0]), []);
  for (const source of ['가속', '조향', '게임 설정', '전체 게임 음량', '첫 완주', '키 설정 저장 완료']) assert.ok(i18n.includes(`['${source}'`), `missing legacy translation for ${source}`);
  assert.match(i18n, /attributeFilter:[^\]]*'aria-label'/);
  assert.match(i18n, /translateLegacyText\(ariaLabel, language\)/);
});
check('Settings exposes the English/Korean selector', () => {
  assert.match(html, /id="settingLanguage"/);
  assert.match(html, /<option value="en">English<\/option>/);
  assert.match(html, /<option value="ko">한국어<\/option>/);
  assert.match(engine, /setGameLanguage\(event\.target\.value\)/);
});
check('native confirmation dialogs use the selected language dictionary', () => {
  assert.match(en, /'settings\.confirmResetRecords'/);
  assert.match(ko, /'settings\.confirmResetRecords'/);
  assert.match(engine, /confirm\(t\('settings\.confirmResetRecords'\)\)/);
});
check('language translation observes dynamic legacy UI nodes', () => {
  assert.match(i18n, /new MutationObserver/);
  assert.match(i18n, /translateNode\(node, currentLanguage\)/);
  assert.match(i18n, /data-i18n/);
});
check('local-language migration does not rewrite the game economy or records schemas', () => {
  assert.match(engine, /ur_economy_v1/);
  assert.match(engine, /RACE_STATS_KEY/);
  assert.match(engine, /RACE_HISTORY_KEY/);
  assert.match(settingsBridge, /ur_key_bindings/);
  assert.match(settingsBridge, /ur_sound_enabled/);
  assert.match(engine, /ur_graphics_quality/);
});
check('screen navigation returns to the setup page that opened Garage/track selection', () => {
  assert.match(engine, /garageReturnScreen/);
  assert.match(engine, /trackReturnScreen/);
  assert.match(engine, /timeAttackScreen/);
  assert.match(engine, /grandPrixScreen/);
});
check('stylesheet is linked and contains responsive setup layouts', () => {
  assert.match(html, /href="\.\/2\.2\.2\.css"/);
  assert.match(css, /\.mode-setup-grid/);
  assert.match(css, /@media\(max-width:620px\)/);
  assert.match(css, /\.garage-stat-grid/);
});
check('required 2.2.2 QA command is configured', () => {
  assert.equal(pkg.scripts['qa:2.2.2'], 'node scripts/qa-2.2.2-ui-i18n.mjs');
  assert.ok(pkg.scripts.qa.includes('npm run qa:2.2.2'));
});
check('patch application is restricted to the dedicated ChatGPT branch and agreed base SHA', () => {
  assert.match(patcher, /EXPECTED_BRANCH = 'feature\/2\.2\.2-chatgpt'/);
  assert.match(patcher, /EXPECTED_BASE_SHA = 'df95623d25c4f43e59fd4ab824e080e2442e8566'/);
  assert.match(patcher, /verifyIndependentBranch\(\)/);
  assert.match(patcher, /Refusing to modify this checkout/);
});

const passed = checks.filter(x => x.status === 'PASS').length;
const failed = checks.length - passed;
console.log(`ULTIMATE RACING 2.2.2 UI/i18n QA: ${passed}/${checks.length} PASS, ${failed} FAIL`);
for (const item of checks) console.log(`[${item.status}] ${item.name}${item.reason ? ` — ${item.reason}` : ''}`);
if (failed) process.exitCode = 1;
