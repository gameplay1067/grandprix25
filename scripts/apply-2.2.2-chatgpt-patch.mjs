import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const EXPECTED_BRANCH = 'feature/2.2.2-chatgpt';
const EXPECTED_BASE_SHA = 'df95623d25c4f43e59fd4ab824e080e2442e8566';
function resolveGitDirectory(repositoryRoot) {
  const dotGit = path.join(repositoryRoot, '.git');
  if (!fs.existsSync(dotGit)) throw new Error('No .git metadata found. Run this script from the cloned repository root.');
  if (fs.statSync(dotGit).isDirectory()) return dotGit;
  const marker = fs.readFileSync(dotGit, 'utf8').trim();
  const match = marker.match(/^gitdir:\s*(.+)$/i);
  if (!match) throw new Error('The .git file does not contain a valid gitdir pointer.');
  return path.resolve(repositoryRoot, match[1]);
}
function readGitRef(gitDirectory, refName) {
  const looseRef = path.join(gitDirectory, ...refName.split('/'));
  if (fs.existsSync(looseRef)) return fs.readFileSync(looseRef, 'utf8').trim();
  const packedRefs = path.join(gitDirectory, 'packed-refs');
  if (fs.existsSync(packedRefs)) {
    const line = fs.readFileSync(packedRefs, 'utf8').split(/\r?\n/).find(item => {
      if (!item || item.startsWith('#') || item.startsWith('^')) return false;
      const parts = item.trim().split(/\s+/);
      return parts[1] === refName;
    });
    if (line) return line.trim().split(/\s+/)[0];
  }
  return null;
}
function verifyIndependentBranch() {
  const gitDirectory = resolveGitDirectory(root);
  const head = fs.readFileSync(path.join(gitDirectory, 'HEAD'), 'utf8').trim();
  const expectedRef = `refs/heads/${EXPECTED_BRANCH}`;
  if (head !== `ref: ${expectedRef}`) {
    throw new Error(`Refusing to modify this checkout: expected branch ${EXPECTED_BRANCH}, found ${head}. Create the dedicated ChatGPT branch first.`);
  }
  const sha = readGitRef(gitDirectory, expectedRef);
  if (sha !== EXPECTED_BASE_SHA) {
    throw new Error(`Refusing to modify a different base commit: expected ${EXPECTED_BASE_SHA}, found ${sha ?? 'missing ref'}. Create the branch from the agreed 2.2.1 main commit.`);
  }
}
const required = [
  'package.json', 'public/version.json', 'public/game/index.html',
  'public/game/game.css', 'src/game/runtime/MainEngine.ts', 'app/layout.tsx',
  'src/game/i18n/index.ts', 'src/game/i18n/locales/en.ts', 'src/game/i18n/locales/ko.ts',
  'public/game/2.2.2.css', 'scripts/qa-2.2.2-ui-i18n.mjs',
];
for (const file of required) {
  if (!fs.existsSync(path.join(root, file))) {
    console.error(`[BLOCKED] Missing file: ${file}. Extract the patch ZIP at the repository root.`);
    process.exit(2);
  }
}

const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const planned = new Map();
const replaceOnce = (source, before, after, label) => {
  const first = source.indexOf(before);
  if (first < 0 || source.indexOf(before, first + before.length) >= 0) {
    throw new Error(`${label}: expected exactly one source anchor; found ${first < 0 ? 0 : 'more than one'}. No files have been changed.`);
  }
  return source.slice(0, first) + after + source.slice(first + before.length);
};
const replaceBetween = (source, start, end, replacement, label) => {
  const first = source.indexOf(start);
  const last = source.indexOf(end, first + start.length);
  if (first < 0 || last < 0 || source.indexOf(start, first + start.length) >= 0) {
    throw new Error(`${label}: source boundaries could not be verified. No files have been changed.`);
  }
  return source.slice(0, first) + replacement + source.slice(last);
};
const add = (file, contents) => planned.set(file, contents);

try {
  verifyIndependentBranch();
  const pkg = JSON.parse(read('package.json'));
  const version = JSON.parse(read('public/version.json'));
  if (pkg.version !== '2.2.1' || version.version !== '2.2.1') {
    throw new Error(`Expected 2.2.1 base; found package=${pkg.version}, version.json=${version.version}. Update or restore main before applying.`);
  }

  let html = read('public/game/index.html');
  html = replaceOnce(html, '<html lang="ko">', '<html lang="en">', 'game document default language');
  html = replaceOnce(html, '<link rel="stylesheet" href="./game.css">', '<link rel="stylesheet" href="./game.css">\n<link rel="stylesheet" href="./2.2.2.css">', '2.2.2 stylesheet');
  html = replaceOnce(html, '<div class="eyebrow">20 circuits. Three driving styles. One racing obsession.</div>', '<div class="eyebrow" data-i18n="menu.eyebrow">WORLD TOUR · 20 CIRCUITS · 24 RIVALS</div>', 'menu eyebrow text');
  html = replaceOnce(html, '<h1>Ultimate<span>Racing.</span></h1>', '<h1 data-i18n="menu.title">ULTIMATE RACING</h1>', 'menu title');
  html = replaceOnce(html, '<p class="intro">20개의 서로 다른 서킷을 선택해 달려 봐. <b>코너 중심·직선 중심·밸런스형</b> 트랙이 준비되어 있고, 드리프트와 니트로로 자신만의 주행을 완성할 수 있어.</p>', '<p class="intro" data-i18n="menu.subtitle">Choose your challenge. Build your collection. Own the road.</p>', 'menu subtitle');
  const menuActionsPattern = /<div class="menu-actions">[\s\S]*?<\/div><div class="coin-wallet"/g;
  if ([...html.matchAll(menuActionsPattern)].length !== 1) throw new Error('Main menu actions: expected exactly one legacy menu-action block. No files have been changed.');
  html = html.replace(menuActionsPattern, `<div class="menu-actions">
          <button class="primary-btn" id="startBtn" data-i18n="menu.timeAttack">TIME ATTACK</button>
          <button class="primary-btn" id="aiStartBtn" data-i18n="menu.grandPrix">AI GRAND PRIX</button>
          <button class="ghost-btn" id="garageBtn" data-i18n="menu.garage" data-return-screen="menuScreen">GARAGE</button>
          <button class="ghost-btn" id="settingsBtn" data-i18n="menu.settings">SETTINGS</button>
        </div>
        <div class="legacy-menu-actions" aria-hidden="true">
          <button type="button" id="trackBtn" data-return-screen="menuScreen">Track selection</button>
          <button type="button" id="recordsBtn">Records</button>
          <button type="button" id="howBtn">Controls</button>
        </div>
        <div class="coin-wallet"`);

  const timeAttackScreen = `  <div class="mode-setup-screen" id="timeAttackScreen" aria-label="Time Attack setup">
    <div class="mode-setup-shell">
      <header class="mode-setup-header">
        <div><div class="mode-setup-kicker">ULTIMATE RACING · SOLO CHALLENGE</div><h2 class="mode-setup-title" data-i18n="setup.timeAttack">TIME ATTACK SETUP</h2><p>Choose a vehicle and circuit before entering the track.</p></div>
        <button class="garage-close" id="timeAttackHeaderBack" type="button" data-i18n-aria="common.back" aria-label="Back">×</button>
      </header>
      <div class="mode-setup-grid">
        <section class="setup-preview-card">
          <div class="setup-section-label" data-i18n="setup.vehicle">SELECTED VEHICLE</div>
          <div class="vehicle-preview-box"><canvas id="timeAttackPreviewCanvas" aria-label="Time Attack 3D vehicle preview"></canvas><span class="preview-status" id="timeAttackPreviewStatus" data-i18n="preview.loading">PREPARING 3D PREVIEW…</span></div>
          <div class="setup-car-summary"><div><strong id="timeAttackCarName">UR-X01</strong><span id="timeAttackCarClass">VEHICLE CLASS</span></div><button class="setup-action-btn" id="timeAttackCarBtn" type="button" data-i18n="setup.chooseVehicle">CHANGE VEHICLE</button></div>
          <div class="setup-track-card"><div class="setup-track-art" id="timeAttackTrackArt"></div><div class="setup-track-info"><strong id="timeAttackTrackName">NEON METROPOLIS</strong><span id="timeAttackTrackEnvironment">NEON CITY · BALANCED</span><button class="setup-action-btn" id="timeAttackTrackBtn" type="button" data-i18n="setup.chooseTrack">CHANGE CIRCUIT</button></div></div>
          <div class="setup-record"><span data-i18n="setup.best">PERSONAL BEST</span><strong id="timeAttackTrackRecord">--:--.---</strong></div>
        </section>
        <section class="setup-options-card">
          <div class="setup-section-label">RACE OVERVIEW</div>
          <div class="setup-info-line"><span>FORMAT</span><strong>1 CIRCUIT · TIME TRIAL</strong></div>
          <div class="setup-info-line"><span>VEHICLE</span><strong id="timeAttackVehicleSummary">UR-X01</strong></div>
          <div class="setup-info-line"><span>CIRCUIT</span><strong id="timeAttackCircuitSummary">TRACK 01 / 20</strong></div>
          <p class="settings-note">Your existing track records and vehicle ownership are preserved. Vehicle and circuit selections are passed to the current race engine.</p>
        </section>
      </div>
      <footer class="mode-setup-footer"><div class="modal-kicker">TIME ATTACK · PERSONAL RECORD CHALLENGE</div><div class="modal-actions"><button class="ghost-btn" id="timeAttackBackBtn" type="button" data-i18n="setup.back">BACK TO MENU</button><button class="primary-btn" id="timeAttackStartBtn" type="button" data-i18n="setup.startTimeAttack">START RACE ↗</button></div></footer>
    </div>
  </div>
`;
  html = replaceOnce(html, '  <div class="garage-screen" id="garageScreen">', `${timeAttackScreen}  <div class="garage-screen" id="garageScreen">`, 'Time Attack setup screen');
  html = replaceOnce(html, '      <div class="garage-layout">', `      <div class="garage-stat-grid" aria-label="Vehicle collection statistics">
        <div class="garage-stat-card coin"><span data-i18n="garage.coins">COINS AVAILABLE</span><strong id="garageCoinStat">0</strong></div>
        <div class="garage-stat-card"><span data-i18n="garage.owned">OWNED VEHICLES</span><strong id="garageOwnedCount">0</strong></div>
        <div class="garage-stat-card"><span data-i18n="garage.locked">LOCKED VEHICLES</span><strong id="garageLockedCount">0</strong></div>
        <div class="garage-stat-card"><span data-i18n="garage.total">TOTAL VEHICLES</span><strong id="garageTotalCount">0</strong></div>
        <div class="garage-stat-card"><span data-i18n="garage.progress">COLLECTION PROGRESS</span><strong id="garageCollectionProgress">0%</strong><div class="garage-progress"><i id="garageCollectionProgressBar"></i></div></div>
      </div>
      <div class="garage-layout">`, 'Garage collection statistics');
  html = replaceOnce(html, '      <p>코스 수를 정하면 AI가 중복 없이 코스를 선정해. 출발 후에는 코스 사이에 결과 화면이나 카운트다운 없이 계속 달려.</p>\n      <div class="gp-setup-controls">', `      <p data-i18n="setup.routeHint">The AI selects unique circuits for your tour.</p>
      <div class="gp-vehicle-row">
        <div class="vehicle-preview-box"><canvas id="gpPreviewCanvas" aria-label="Grand Prix 3D vehicle preview"></canvas><span class="preview-status" id="gpPreviewStatus" data-i18n="preview.loading">PREPARING 3D PREVIEW…</span></div>
        <div class="setup-car-summary"><div><span data-i18n="setup.vehicle">SELECTED VEHICLE</span><strong id="gpCarName">UR-X01</strong><span id="gpCarClass">VEHICLE CLASS</span></div><button class="setup-action-btn" id="gpCarSelectBtn" type="button" data-i18n="setup.chooseVehicle">CHANGE VEHICLE</button></div>
      </div>
      <div class="gp-setup-controls">`, 'Grand Prix vehicle preview');
  html = replaceOnce(html, '        <label for="aiVehicleModeSelect">AI 차량 모드</label>', `        <label class="setup-field" for="gpDifficultySelect"><span data-i18n="setup.aiDifficulty">AI DIFFICULTY</span><select id="gpDifficultySelect"><option value="easy">EASY</option><option value="normal" selected>NORMAL</option><option value="hard">HARD</option><option value="expert">EXPERT</option></select></label>
        <div class="setup-info-line"><span data-i18n="setup.aiOpponents">AI OPPONENTS</span><strong id="gpOpponentCount">24</strong></div>
        <label for="aiVehicleModeSelect">AI 차량 모드</label>`, 'Grand Prix difficulty and opponent count');
  html = replaceOnce(html, '        <label class="setting-row"><span><b>전체 화면</b><small>전체 화면 모드 전환</small></span><input type="checkbox" id="settingFullscreen"></label>', `        <label class="setting-row"><span><b>전체 화면</b><small>전체 화면 모드 전환</small></span><input type="checkbox" id="settingFullscreen"></label>
        <label class="setting-row setting-select setting-language-row"><span><b data-i18n="settings.language">LANGUAGE</b><small data-i18n="settings.languageHint">Choose the language used across the game.</small></span><select id="settingLanguage" aria-label="Language"><option value="en">English</option><option value="ko">한국어</option></select></label>
        <div class="settings-utility-actions"><button class="ghost-btn" id="settingsRecordsBtn" type="button" data-i18n="settings.records">RACE RECORDS</button><button class="ghost-btn" id="settingsControlsBtn" type="button" data-i18n="settings.controls">DRIVING CONTROLS</button></div>`, 'Language setting and settings utilities');
  html = replaceOnce(html, '<div class="garage-preview-box"><canvas id="garagePreviewCanvas"></canvas><span class="garage-preview-label">LIVE 3D MODEL PREVIEW</span></div>', '<div class="garage-preview-box"><canvas id="garagePreviewCanvas" aria-label="Garage vehicle 3D preview"></canvas><span class="garage-preview-label" id="garagePreviewStatus" data-i18n="garage.preview">LIVE 3D VEHICLE PREVIEW</span></div>', 'Garage preview canvas status');
  add('public/game/index.html', html);

  let engine = read('src/game/runtime/MainEngine.ts');
  engine = replaceOnce(engine, "import { resolveVehicleInput } from '../vehicles/VehicleController.js';", "import { resolveVehicleInput } from '../vehicles/VehicleController.js';\nimport { initGameLanguage, getGameLanguage, setGameLanguage, t } from '../i18n/index.js';", 'language system import');
  engine = replaceOnce(engine, 'const $ = getGameElement;\n', `const $ = getGameElement;
let garageReturnScreen = 'menuScreen';
let trackReturnScreen = 'menuScreen';
let recordsReturnScreen = 'menuScreen';
`, 'screen navigation state');
  engine = replaceOnce(engine, 'export async function startMainEngine(): Promise<void> {\n', 'export async function startMainEngine(): Promise<void> {\n  initGameLanguage();\n', 'initialize English-first language system');

  const previewReplacement = `// Shared lazy 3D preview renderer. Separate canvases are created only after their panels become visible.
const vehiclePreviewStates = new Map();
const vehiclePreviewFailures = new Set();
const vehiclePreviewCanvasIds = ['garagePreviewCanvas', 'timeAttackPreviewCanvas', 'gpPreviewCanvas'];
function setVehiclePreviewStatus(canvasId, message, isError = false) {
  const status = $(canvasId.replace('Canvas', 'Status'));
  if (!status) return;
  status.textContent = message;
  status.classList.toggle('is-error', isError);
}
function resizeVehiclePreview(canvasId) {
  const state = vehiclePreviewStates.get(canvasId);
  if (!state) return false;
  const rect = state.canvas.getBoundingClientRect();
  if (rect.width < 16 || rect.height < 16) {
    setVehiclePreviewStatus(canvasId, t('preview.noCanvasSize'));
    return false;
  }
  const width = Math.max(1, Math.floor(rect.width));
  const height = Math.max(1, Math.floor(rect.height));
  state.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.1));
  state.renderer.setSize(width, height, false);
  state.camera.aspect = width / height;
  state.camera.updateProjectionMatrix();
  return true;
}
function ensureVehiclePreview(canvasId) {
  if (vehiclePreviewFailures.has(canvasId)) return null;
  const canvas = $(canvasId);
  if (!canvas) return null;
  const existing = vehiclePreviewStates.get(canvasId);
  if (existing) return resizeVehiclePreview(canvasId) ? existing : null;
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 16 || rect.height < 16) {
    setVehiclePreviewStatus(canvasId, t('preview.noCanvasSize'));
    return null;
  }
  let previewRenderer = null;
  try {
    previewRenderer = new THREE.WebGLRenderer({canvas, antialias:false, alpha:false, powerPreference:'low-power', failIfMajorPerformanceCaveat:false});
    previewRenderer.outputColorSpace = THREE.SRGBColorSpace;
    previewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    previewRenderer.toneMappingExposure = 1.2;
    const previewScene = new THREE.Scene();
    previewScene.background = new THREE.Color(0x091421);
    previewScene.fog = new THREE.Fog(0x091421, 18, 42);
    const previewCamera = new THREE.PerspectiveCamera(39, rect.width / rect.height, .1, 100);
    previewCamera.position.set(6, 4.2, -9.2);
    previewCamera.lookAt(0, 1, 0);
    previewScene.add(new THREE.HemisphereLight(0xbdeaff, 0x101725, 1.7));
    const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(-5, 10, -7); previewScene.add(key);
    const rim = new THREE.PointLight(0x2fddff, 95, 24, 2); rim.position.set(5, 4, 4); previewScene.add(rim);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.MeshStandardMaterial({color:0x111e2c, metalness:.62, roughness:.4}));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -.04; previewScene.add(floor);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.1, .055, 6, 80), new THREE.MeshBasicMaterial({color:0x1ebdda}));
    ring.rotation.x = Math.PI / 2; ring.position.y = .015; previewScene.add(ring);
    const state = {canvas, renderer:previewRenderer, scene:previewScene, camera:previewCamera, car:null, carIndex:-1, floor, ring, lastRenderAt:0, resizeObserver:null, contextLost:false, cameraYaw:Math.atan2(6, -9.2), cameraPitch:.28, dragging:false, pointerX:0, pointerY:0, listeners:null};
    const updateCamera = () => {
      const distance = 11.5;
      const horizontal = distance * Math.cos(state.cameraPitch);
      state.camera.position.set(Math.sin(state.cameraYaw) * horizontal, 1 + Math.sin(state.cameraPitch) * distance, Math.cos(state.cameraYaw) * horizontal);
      state.camera.lookAt(0, 1, 0);
      state.lastRenderAt = 0;
    };
    const listeners = {
      webglcontextlost: event => {
        event.preventDefault(); state.contextLost = true;
        setVehiclePreviewStatus(canvasId, t('preview.contextLost'), true);
      },
      webglcontextrestored: () => {
        state.contextLost = false; state.renderer.resetState();
        setVehiclePreviewStatus(canvasId, t('preview.contextRestored'));
        renderVehiclePreview(canvasId, state.carIndex);
      },
      pointerdown: event => {
        if (event.button !== 0) return;
        state.dragging = true; state.pointerX = event.clientX; state.pointerY = event.clientY;
        canvas.style.cursor = 'grabbing'; canvas.setPointerCapture?.(event.pointerId); event.preventDefault();
      },
      pointermove: event => {
        if (!state.dragging) return;
        const dx = event.clientX - state.pointerX, dy = event.clientY - state.pointerY;
        state.pointerX = event.clientX; state.pointerY = event.clientY;
        state.cameraYaw -= dx * .008;
        state.cameraPitch = Math.max(.08, Math.min(.72, state.cameraPitch + dy * .005));
        updateCamera();
      },
      pointerup: () => { state.dragging = false; canvas.style.cursor = 'grab'; },
      pointercancel: () => { state.dragging = false; canvas.style.cursor = 'grab'; },
    };
    state.listeners = listeners;
    for (const [eventName, handler] of Object.entries(listeners)) canvas.addEventListener(eventName, handler);
    updateCamera();
    vehiclePreviewStates.set(canvasId, state);
    if (typeof ResizeObserver !== 'undefined') {
      state.resizeObserver = new ResizeObserver(() => {
        if (resizeVehiclePreview(canvasId) && state.car && !state.contextLost) {
          state.renderer.render(state.scene, state.camera);
        }
      });
      state.resizeObserver.observe(canvas);
    }
    resizeVehiclePreview(canvasId);
    setVehiclePreviewStatus(canvasId, t('preview.live'));
    return state;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    previewRenderer?.dispose();
    console.error('[ULTIMATE RACING] 3D preview renderer initialization failed:', canvasId, error);
    vehiclePreviewFailures.add(canvasId);
    setVehiclePreviewStatus(canvasId, \`\${t('preview.webglUnavailable')}: \${reason} · \${t('preview.webglHint')}\`, true);
    return null;
  }
}
function renderVehiclePreview(canvasId, vehicleIndex) {
  const safeIndex = Math.max(0, Math.min(CAR_DATA.length - 1, Math.trunc(Number.isFinite(vehicleIndex) ? vehicleIndex : 0)));
  const state = ensureVehiclePreview(canvasId);
  if (!state) return false;
  if (state.carIndex !== safeIndex || !state.car) {
    if (state.car) state.scene.remove(state.car);
    state.car = carVariantModels[safeIndex].root.clone(true);
    state.car.position.set(0, .08, 0);
    state.car.rotation.y = .15;
    state.scene.add(state.car);
    state.carIndex = safeIndex;
  }
  if (state.contextLost || !resizeVehiclePreview(canvasId)) return false;
  state.renderer.render(state.scene, state.camera);
  state.lastRenderAt = performance.now();
  setVehiclePreviewStatus(canvasId, t('preview.live'));
  return true;
}
function updateVehiclePreview(canvasId, vehicleIndex) {
  vehiclePreviewFailures.delete(canvasId);
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => renderVehiclePreview(canvasId, vehicleIndex));
  else renderVehiclePreview(canvasId, vehicleIndex);
}
function disposeVehiclePreview(canvasId) {
  const state = vehiclePreviewStates.get(canvasId);
  if (!state) return;
  state.resizeObserver?.disconnect();
  if (state.listeners) for (const [eventName, handler] of Object.entries(state.listeners)) state.canvas.removeEventListener(eventName, handler);
  if (state.car) state.scene.remove(state.car);
  state.scene.remove(state.floor, state.ring);
  state.floor.geometry.dispose(); state.floor.material.dispose();
  state.ring.geometry.dispose(); state.ring.material.dispose();
  state.renderer.dispose();
  vehiclePreviewStates.delete(canvasId);
}
function updateVehiclePreviewFrames(dt) {
  if (document.hidden) return;
  const now = performance.now();
  for (const canvasId of vehiclePreviewCanvasIds) {
    if (vehiclePreviewStates.has(canvasId) || vehiclePreviewFailures.has(canvasId)) continue;
    const canvas = $(canvasId);
    if (!canvas || canvas.getClientRects().length === 0) continue;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 16 || rect.height < 16) continue;
    const vehicleIndex = canvasId === 'garagePreviewCanvas' ? garageViewCarIndex : selectedCarIndex;
    renderVehiclePreview(canvasId, vehicleIndex);
  }
  for (const [canvasId, state] of vehiclePreviewStates) {
    if (!state.canvas.isConnected || state.canvas.getClientRects().length === 0) {
      disposeVehiclePreview(canvasId);
      continue;
    }
    if (!state.car || state.contextLost || now - state.lastRenderAt < 33) continue;
    if (!resizeVehiclePreview(canvasId)) continue;
    state.car.rotation.y += Math.max(0, Math.min(.05, dt || 0)) * .2;
    state.renderer.render(state.scene, state.camera);
    state.lastRenderAt = now;
  }
}
function updateGaragePreview() { updateVehiclePreview('garagePreviewCanvas', garageViewCarIndex); }
function updateTimeAttackPreview() { updateVehiclePreview('timeAttackPreviewCanvas', selectedCarIndex); }
function updateGrandPrixPreview() { updateVehiclePreview('gpPreviewCanvas', selectedCarIndex); }

`;
  engine = replaceBetween(engine, '// Dedicated live 3D preview renderer inside the garage panel.', '// Lightweight AI vehicle fleet: shared geometries keep the 25-car race efficient.', previewReplacement, 'replace garage-only preview implementation');

  engine = replaceOnce(engine,
`function updateGarage(dt){
  car.position.set(garageCenter.x,.2,garageCenter.z);car.rotation.y+=dt*.24;
  const t=performance.now()*.00016;camera.position.set(garageCenter.x-Math.cos(t)*17,7.0+Math.sin(t*1.7)*.55,garageCenter.z+Math.sin(t)*17);camera.lookAt(garageTarget);
  if(underGlow)underGlow.intensity=24;
  if(previewCar&&previewRenderer){previewCar.rotation.y+=dt*.16;previewRenderer.render(previewScene,previewCamera);}
}`, `function updateGarage(dt){
  car.position.set(garageCenter.x,.2,garageCenter.z);car.rotation.y+=dt*.24;
  const t=performance.now()*.00016;camera.position.set(garageCenter.x-Math.cos(t)*17,7.0+Math.sin(t*1.7)*.55,garageCenter.z+Math.sin(t)*17);camera.lookAt(garageTarget);
  if(underGlow)underGlow.intensity=24;
}`, 'remove obsolete single-canvas preview animation');

  engine = replaceOnce(engine, `function updateEconomyUI(){
  const coins=\u0060\u0024{economy.coins.toLocaleString('en-US')}\u0060;
  const menu=$('menuCoinBalance');if(menu)menu.innerHTML=\u0060COINS <b>\u0024{coins}</b>\u0060;
  const garage=$('garageCoins');if(garage)garage.textContent=\u0060\u0024{economy.ownedVehicleIds.length} OWNED · \u0024{CAR_DATA.length-economy.ownedVehicleIds.length} LOCKED · COINS \u0024{coins}\u0060;
  const info=$('gpCareerInfo');if(info){const round=economy.gpRound;info.textContent=\u0060SEASON \u0024{economy.season} · CAREER ROUND \u0024{round}/10 · WIN REWARD \u0024{GP_ROUND_REWARDS[round-1].toLocaleString('en-US')} COINS · UNLIMITED REPLAYS\u0060;}
}`, `function updateGarageStats(){
  const owned = new Set(economy.ownedVehicleIds.filter(id => CAR_DATA.some(car => car.id === id))).size;
  const total = CAR_DATA.length;
  const locked = Math.max(0, total - owned);
  const percent = total > 0 ? Math.round((owned / total) * 100) : 0;
  const values = [['garageCoinStat', economy.coins.toLocaleString('en-US')], ['garageOwnedCount', String(owned)], ['garageLockedCount', String(locked)], ['garageTotalCount', String(total)], ['garageCollectionProgress', \`\${percent}%\`]];
  for (const [id, value] of values) { const element = $(id); if (element) element.textContent = value; }
  const bar = $('garageCollectionProgressBar'); if (bar) bar.style.width = \`\${percent}%\`;
}
function updateEconomyUI(){
  const coins=\u0060\u0024{economy.coins.toLocaleString('en-US')}\u0060;
  const menu=$('menuCoinBalance');if(menu)menu.innerHTML=\u0060COINS <b>\u0024{coins}</b>\u0060;
  const garage=$('garageCoins');if(garage)garage.textContent=\u0060\u0024{economy.ownedVehicleIds.length} OWNED · \u0024{CAR_DATA.length-economy.ownedVehicleIds.length} LOCKED · COINS \u0024{coins}\u0060;
  const info=$('gpCareerInfo');if(info){const round=economy.gpRound;info.textContent=\u0060SEASON \u0024{economy.season} · CAREER ROUND \u0024{round}/10 · WIN REWARD \u0024{GP_ROUND_REWARDS[round-1].toLocaleString('en-US')} COINS · UNLIMITED REPLAYS\u0060;}
  updateGarageStats();
}`, 'live garage collection statistics');

  const timeAttackFunctions = `function updateTimeAttackSetupUI(){
  const track = selectedTrack;
  const best = Number(localStorage.getItem(trackBestKey()) || (selectedTrackIndex === 0 ? localStorage.getItem('ur_neon_best') : '0') || 0);
  $('timeAttackCarName').textContent = \`\${selectedCar.id} · \${selectedCar.name}\`;
  $('timeAttackCarClass').textContent = selectedCar.className;
  $('timeAttackVehicleSummary').textContent = selectedCar.id;
  $('timeAttackTrackName').textContent = track.name;
  $('timeAttackTrackEnvironment').textContent = \`\${track.environment} · \${track.typeLabel}\`;
  $('timeAttackCircuitSummary').textContent = \`TRACK \${String(selectedTrackIndex + 1).padStart(2, '0')} / \${TRACKS.length}\`;
  $('timeAttackTrackRecord').textContent = best > 0 ? fmtTime(best) : t('setup.noRecord');
  $('timeAttackTrackArt').innerHTML = trackCardSvg(selectedTrackIndex);
  updateTimeAttackPreview();
}
function openTimeAttackSetup(){
  if(gameState === 'racing' || gameState === 'countdown' || gameState === 'paused') return;
  gameState = 'menu'; aiFleet.visible = false; garageStage.visible = false;
  $('menuScreen').style.display = 'none'; $('garageScreen').style.display = 'none'; $('trackScreen').style.display = 'none'; $('grandPrixScreen').style.display = 'none';
  $('timeAttackScreen').style.display = 'flex'; $('hud').style.display = 'none'; $('soundBtn').style.display = 'none';
  updateTimeAttackSetupUI();
}
function updateGrandPrixSetupUI(){
  $('gpCarName').textContent = \`\${selectedCar.id} · \${selectedCar.name}\`;
  $('gpCarClass').textContent = selectedCar.className;
  $('gpOpponentCount').textContent = String(aiCars.length);
  $('gpDifficultySelect').value = $('difficultySelect').value;
  updateGrandPrixPreview();
}
`;
  engine = replaceOnce(engine, 'function generateGrandPrixRoute(count=5){', `${timeAttackFunctions}\nfunction generateGrandPrixRoute(count=5){`, 'Time Attack setup and Grand Prix preview functions');

  engine = replaceOnce(engine, `function openGrandPrixSetup(){
  updateEconomyUI();
  const saved=clamp(Number(localStorage.getItem('ur_gp_track_count')||5),2,20);
  $('gpTrackCount').value=String(saved);$('lapSelect').value=String(saved);
  $('menuScreen').style.display='none';$('grandPrixScreen').style.display='flex';
  generateGrandPrixRoute(saved);
}`, `function openGrandPrixSetup(){
  updateEconomyUI();
  const saved=clamp(Number(localStorage.getItem('ur_gp_track_count')||5),2,20);
  $('gpTrackCount').value=String(saved);$('lapSelect').value=String(saved);
  $('menuScreen').style.display='none';$('timeAttackScreen').style.display='none';$('garageScreen').style.display='none';$('grandPrixScreen').style.display='flex';
  generateGrandPrixRoute(saved); updateGrandPrixSetupUI();
}`, 'Grand Prix setup initialization');

  engine = replaceOnce(engine, `function openTrackSelection(){trackFilter='all';renderTrackSelection();$('menuScreen').style.display='none';$('trackScreen').style.display='flex';}
function closeTrackSelection(){ $('trackScreen').style.display='none';$('menuScreen').style.display='flex'; }`, `function openTrackSelection(){
  trackFilter='all'; trackReturnScreen = $('trackBtn').dataset.returnScreen || 'menuScreen';
  renderTrackSelection(); $('menuScreen').style.display='none'; $('timeAttackScreen').style.display='none'; $('trackScreen').style.display='flex';
}
function closeTrackSelection(){
  $('trackScreen').style.display='none'; const target = $(trackReturnScreen); if (target) target.style.display='flex';
  if (trackReturnScreen === 'timeAttackScreen') updateTimeAttackSetupUI();
}`, 'track selector return navigation');
  engine = replaceOnce(engine, `updateBestUI();updateTrackUI();drawMap();renderTrackSelection();$('trackScreen').style.display='none';$('menuScreen').style.display='flex';showToast(\u0060\u0024{selectedTrack.name} 선택 완료 · \u0024{selectedTrack.typeLabel}\u0060);`, `updateBestUI();updateTrackUI();drawMap();renderTrackSelection();$('trackScreen').style.display='none';const returnTarget=$(trackReturnScreen);if(returnTarget)returnTarget.style.display='flex';if(trackReturnScreen==='timeAttackScreen')updateTimeAttackSetupUI();showToast(\u0060\u0024{selectedTrack.name} 선택 완료 · \u0024{selectedTrack.typeLabel}\u0060);`, 'selected track returns to setup screen');

  engine = replaceOnce(engine, `function openGarage(){
  if(gameState==='racing'||gameState==='countdown'||gameState==='paused')return;
  gameState='garage';gameMode='timeattack';aiFleet.visible=false;garageStage.visible=true;garageViewCarIndex=selectedCarIndex;
  $('menuScreen').style.display='none';$('garageScreen').style.display='flex';$('hud').style.display='none';$('soundBtn').style.display='none';
  car.position.set(garageCenter.x,.2,garageCenter.z);car.rotation.y=initialFrameForGarage.tangent?Math.atan2(-initialFrameForGarage.tangent.x,-initialFrameForGarage.tangent.z):0;
  camera.position.set(garageCenter.x-17,7.2,garageCenter.z+18);camera.lookAt(garageTarget);camera.fov=48;camera.updateProjectionMatrix();
  renderGarageSelection();updateGaragePreview();
}
function closeGarage(){
  $('garageScreen').style.display='none';garageStage.visible=false;gameState='menu';distanceAlong=0;raceStartDistance=0;laneOffset=0;vehicleYaw=trackYawAt(0);speed=0;nitro=.35;
  $('menuScreen').style.display='flex';camera.fov=70;camera.updateProjectionMatrix();
}`, `function openGarage(){
  if(gameState==='racing'||gameState==='countdown'||gameState==='paused')return;
  garageReturnScreen = $('garageBtn').dataset.returnScreen || 'menuScreen';
  gameState='garage';gameMode='timeattack';aiFleet.visible=false;garageStage.visible=true;garageViewCarIndex=selectedCarIndex;
  $('menuScreen').style.display='none';$('timeAttackScreen').style.display='none';$('grandPrixScreen').style.display='none';$('garageScreen').style.display='flex';$('hud').style.display='none';$('soundBtn').style.display='none';
  car.position.set(garageCenter.x,.2,garageCenter.z);car.rotation.y=initialFrameForGarage.tangent?Math.atan2(-initialFrameForGarage.tangent.x,-initialFrameForGarage.tangent.z):0;
  camera.position.set(garageCenter.x-17,7.2,garageCenter.z+18);camera.lookAt(garageTarget);camera.fov=48;camera.updateProjectionMatrix();
  renderGarageSelection();updateGaragePreview();updateEconomyUI();
}
function closeGarage(){
  $('garageScreen').style.display='none';garageStage.visible=false;gameState='menu';distanceAlong=0;raceStartDistance=0;laneOffset=0;vehicleYaw=trackYawAt(0);speed=0;nitro=.35;
  const target = $(garageReturnScreen); if (target) target.style.display='flex';
  $('garageBtn').dataset.returnScreen='menuScreen';
  camera.fov=70;camera.updateProjectionMatrix();
  if(garageReturnScreen==='timeAttackScreen')updateTimeAttackSetupUI();
  if(garageReturnScreen==='grandPrixScreen')updateGrandPrixSetupUI();
  garageReturnScreen='menuScreen';
}`, 'garage return navigation');

  engine = replaceOnce(engine, `function openRecords(){$('menuScreen').style.display='none';$('recordsScreen').style.display='flex';renderRecords()}
function closeRecords(){$('recordsScreen').style.display='none';$('menuScreen').style.display='flex'}
function openSettings(){$('menuScreen').style.display='none';$('settingsScreen').style.display='flex';$('settingSound').checked=soundEnabled;$('settingMusic').checked=localStorage.getItem('ur_music_enabled')!=='false';$('settingEffects').checked=effectsEnabled;$('settingShake').checked=cameraShakeEnabled;$('settingVolume').value=audioVolume;$('volumeValue').textContent=\u0060\u0024{Math.round(audioVolume*100)}%\u0060;$('settingQuality').value=graphicsQuality;window.__UR_SETTINGS__?.refresh()}
function closeSettings(){$('settingsScreen').style.display='none';$('menuScreen').style.display='flex'}`, `function openRecords(){
  recordsReturnScreen = $('settingsScreen').style.display === 'flex' ? 'settingsScreen' : 'menuScreen';
  $('menuScreen').style.display='none';$('settingsScreen').style.display='none';$('recordsScreen').style.display='flex';renderRecords();
}
function closeRecords(){
  $('recordsScreen').style.display='none';const target=$(recordsReturnScreen);if(target)target.style.display='flex';recordsReturnScreen='menuScreen';
}
function openSettings(){
  $('menuScreen').style.display='none';$('settingsScreen').style.display='flex';
  $('settingSound').checked=soundEnabled;$('settingMusic').checked=localStorage.getItem('ur_music_enabled')!=='false';$('settingEffects').checked=effectsEnabled;$('settingShake').checked=cameraShakeEnabled;$('settingVolume').value=audioVolume;$('volumeValue').textContent=\u0060\u0024{Math.round(audioVolume*100)}%\u0060;$('settingQuality').value=graphicsQuality;
  $('settingLanguage').value=getGameLanguage();window.__UR_SETTINGS__?.refresh();
}
function closeSettings(){$('settingsScreen').style.display='none';$('menuScreen').style.display='flex'}`, 'settings and records navigation');

  engine = replaceOnce(engine, "if(!confirm('타임어택 기록과 레이스 통계를 모두 초기화할까? 차량과 맵 선택 설정은 유지돼.'))return;", "if(!confirm(t('settings.confirmResetRecords')))return;", 'localize native record-reset confirmation');

  engine = replaceOnce(engine, `$('garageBtn').addEventListener('click',openGarage);`, `$('garageBtn').addEventListener('click',openGarage);`, 'garage entry hook');
  engine = replaceOnce(engine, `$('startBtn').addEventListener('click',()=>beginRace('timeattack'));`, `$('startBtn').addEventListener('click',openTimeAttackSetup);
$('timeAttackHeaderBack').addEventListener('click',()=>{$('timeAttackScreen').style.display='none';$('menuScreen').style.display='flex'});
$('timeAttackBackBtn').addEventListener('click',()=>{$('timeAttackScreen').style.display='none';$('menuScreen').style.display='flex'});
$('timeAttackStartBtn').addEventListener('click',()=>{$('timeAttackScreen').style.display='none';beginRace('timeattack')});
$('timeAttackCarBtn').addEventListener('click',()=>{$('garageBtn').dataset.returnScreen='timeAttackScreen';openGarage()});
$('timeAttackTrackBtn').addEventListener('click',()=>{$('trackBtn').dataset.returnScreen='timeAttackScreen';openTrackSelection()});
$('gpCarSelectBtn').addEventListener('click',()=>{$('garageBtn').dataset.returnScreen='grandPrixScreen';openGarage()});
$('gpDifficultySelect').addEventListener('change',event=>{$('difficultySelect').value=event.target.value});
$('settingsRecordsBtn').addEventListener('click',()=>$('recordsBtn').click());
$('settingsControlsBtn').addEventListener('click',()=>$('howBtn').click());
$('settingLanguage').addEventListener('change',event=>setGameLanguage(event.target.value));`, 'Time Attack and settings interactions');

  engine = replaceOnce(engine, `$('garageBtn').addEventListener('click',openGarage);`, `$('garageBtn').addEventListener('click',openGarage);`, 'garage listener stable');
  engine = replaceOnce(engine, `$('gpCloseBtn').addEventListener('click',()=>{$('grandPrixScreen').style.display='none';$('menuScreen').style.display='flex'});`, `$('gpCloseBtn').addEventListener('click',()=>{$('grandPrixScreen').style.display='none';$('menuScreen').style.display='flex'});`, 'Grand Prix back action stable');
  engine = replaceOnce(engine, `$('howBtn').addEventListener('click',()=>$('howScreen').style.display='flex');`, `$('howBtn').addEventListener('click',()=>$('howScreen').style.display='flex');`, 'legacy control help action stable');
  engine = replaceOnce(engine, `  renderer.render(scene,camera);\n  updatePerformanceOverlay(now,rawFrameMs);`, `  updateVehiclePreviewFrames(frameDt);
  renderer.render(scene,camera);
  updatePerformanceOverlay(now,rawFrameMs);`, 'visible preview frame rendering');
  engine = replaceOnce(engine, `window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();applyGraphicsQuality();if($('garageScreen')?.style.display==='flex')resizeGaragePreview()});`, `window.addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();applyGraphicsQuality();
  for(const canvasId of vehiclePreviewCanvasIds)resizeVehiclePreview(canvasId);
});`, 'preview resize handling');
  engine = replaceOnce(engine, `const startupChecks={version:'2.2.1',`, `const startupChecks={version:'2.2.2',languageSupported:['en','ko'].includes(getGameLanguage()),garageCollectionStats:typeof updateGarageStats==='function',vehiclePreviews:typeof renderVehiclePreview==='function'&&vehiclePreviewCanvasIds.length===3,vehiclePreviewCleanup:typeof disposeVehiclePreview==='function',`, '2.2.2 startup diagnostics');
  engine = replaceOnce(engine, `window.ULTIMATE_RACING_DIAGNOSTICS=Object.freeze({version:'2.2.1',`, `window.ULTIMATE_RACING_DIAGNOSTICS=Object.freeze({version:'2.2.2',`, 'diagnostics version');
  engine = replaceOnce(engine, `console.info('ULTIMATE RACING 2.2.1 ready. QA:',startupChecks,'Tracks:',TRACKS.length`, `console.info('ULTIMATE RACING 2.2.2 ready. QA:',startupChecks,'Tracks:',TRACKS.length`, 'console version');
  add('src/game/runtime/MainEngine.ts', engine);

  const layout = replaceOnce(read('app/layout.tsx'), '<html lang="ko">', '<html lang="en">', 'Next host default language');
  add('app/layout.tsx', layout);

  pkg.version = '2.2.2';
  pkg.description = 'ULTIMATE RACING 2.2.2 — UI redesign, 3D previews and English/Korean language support';
  pkg.scripts['qa:2.2.2'] = 'node scripts/qa-2.2.2-ui-i18n.mjs';
  pkg.scripts.qa = `${pkg.scripts.qa} && npm run qa:2.2.2`;
  add('package.json', `${JSON.stringify(pkg, null, 2)}\n`);
  version.version = '2.2.2';
  version.previousVersion = '2.2.1';
  add('public/version.json', `${JSON.stringify(version, null, 2)}\n`);

  // All changes are staged in memory first. A timestamped backup is created before any write.
  const changedExisting = [...planned.keys()].filter(file => fs.existsSync(path.join(root, file)));
  const backupRoot = path.join(root, `.ur222-backup-${new Date().toISOString().replace(/[:.]/g, '-')}`);
  fs.mkdirSync(backupRoot, { recursive: true });
  for (const file of changedExisting) {
    const destination = path.join(backupRoot, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(root, file), destination);
  }
  for (const [file, contents] of planned) {
    const destination = path.join(root, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, contents, 'utf8');
  }
  console.log(`[PASS] Applied ${planned.size} 2.2.2 files against the verified 2.2.1 base.`);
  console.log(`[BACKUP] Existing files copied to ${path.relative(root, backupRoot)}.`);
  console.log('[NEXT] Run: npm run typecheck && npm run build:web && npm run qa:2.2.2');
} catch (error) {
  console.error(`[BLOCKED] ${error instanceof Error ? error.message : String(error)}`);
  process.exit(3);
}
