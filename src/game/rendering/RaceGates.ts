/**
 * GRANDPRIX 26 — 2.2.5 AI Grand Prix 3D race structures.
 *
 *  - buildCheckpointGate: track-change checkpoint gantry (pylons, beam, "NEXT TRACK" sign, road band).
 *  - buildFinishArch:     start/finish style arch with checker road band, FINISH banner, towers, flags,
 *                         light bars and 300/200/100 m approach boards.
 *  - buildParcFerme:      numbered finishing-position slots (1..N) painted on the road past the line.
 *
 * Cost control: no real-time lights or shadows (emissive materials only), all untextured parts are
 * merged into one mesh per material, signs/road paint use one canvas texture each. Every structure is
 * a child of the track world group, so it is disposed together with the road when the world is rebuilt.
 * Materials that own a canvas texture carry `userData.disposeMap = true` for the engine's disposer.
 *
 * Local frame: the group is placed on the road centre and yawed to the road, so local +x is the
 * road's right-hand side, local -z is the driving direction and +y is up. Pylons and towers run from
 * the terrain plane up, so nothing floats above an elevated road or sinks below the ground plane.
 */
import type * as ThreeTypes from 'three';
import { mergeGeometries } from '../vehicles/RallyKit.js';

type Three = typeof ThreeTypes;

export interface RoadFrame {
  readonly p: ThreeTypes.Vector3;
  readonly tangent: ThreeTypes.Vector3;
  readonly right: ThreeTypes.Vector3;
}

export interface GateSpec {
  readonly roadWidth: number;
  /** World Y of the terrain plane under the road. */
  readonly groundY: number;
  readonly accent: number;
}

/** Clearance under beams/banners. Chase cameras sit at most ~9 m above the road. */
export const GATE_BEAM_CLEARANCE = 12.2;
export const FINISH_BEAM_CLEARANCE = 12.8;

function yawOf(frame: RoadFrame): number { return Math.atan2(-frame.tangent.x, -frame.tangent.z); }

class Bucket {
  private readonly map = new Map<ThreeTypes.Material, ThreeTypes.BufferGeometry[]>();
  private readonly euler: ThreeTypes.Euler; private readonly quat: ThreeTypes.Quaternion;
  private readonly pos: ThreeTypes.Vector3; private readonly one: ThreeTypes.Vector3; private readonly matrix: ThreeTypes.Matrix4;
  constructor(private readonly THREE: Three) {
    this.euler = new THREE.Euler(); this.quat = new THREE.Quaternion(); this.pos = new THREE.Vector3();
    this.one = new THREE.Vector3(1, 1, 1); this.matrix = new THREE.Matrix4();
  }
  put(material: ThreeTypes.Material, geometry: ThreeTypes.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): void {
    this.euler.set(rx, ry, rz); this.quat.setFromEuler(this.euler); this.pos.set(x, y, z); this.matrix.compose(this.pos, this.quat, this.one);
    geometry.applyMatrix4(this.matrix); const list = this.map.get(material) || []; list.push(geometry); this.map.set(material, list);
  }
  box(material: ThreeTypes.Material, sx: number, sy: number, sz: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): void {
    this.put(material, new this.THREE.BoxGeometry(sx, sy, sz), x, y, z, rx, ry, rz);
  }
  flush(root: ThreeTypes.Object3D): void {
    for (const [material, list] of this.map) {
      const mesh = new this.THREE.Mesh(mergeGeometries(this.THREE, list), material);
      mesh.castShadow = false; mesh.receiveShadow = false; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); root.add(mesh);
    }
    this.map.clear();
  }
}

function canvasTexture(THREE: Three, width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): ThreeTypes.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d'); if (ctx) draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}

function texturedMaterial(THREE: Three, texture: ThreeTypes.Texture, options: { transparent?: boolean; emissive?: boolean; side?: ThreeTypes.Side } = {}): ThreeTypes.Material {
  const material = options.emissive
    ? new THREE.MeshBasicMaterial({ map: texture, transparent: !!options.transparent, side: options.side ?? THREE.FrontSide, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: texture, transparent: !!options.transparent, roughness: .78, metalness: .05, side: options.side ?? THREE.FrontSide });
  if (options.transparent) { material.depthWrite = false; material.polygonOffset = true; material.polygonOffsetFactor = -2; material.polygonOffsetUnits = -2; }
  material.userData.disposeMap = true;
  return material;
}

function hex(color: number): string { return `#${color.toString(16).padStart(6, '0')}`; }

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, weight = '800'): void {
  let s = size; ctx.font = `${weight} ${s}px "Arial Narrow", Arial, sans-serif`;
  while (ctx.measureText(text).width > maxWidth && s > 12) { s -= 4; ctx.font = `${weight} ${s}px "Arial Narrow", Arial, sans-serif`; }
}

/** Road paint lying on the road surface, pitched to the road slope so it never clips into the asphalt. */
function roadPaint(THREE: Three, root: ThreeTypes.Group, frame: RoadFrame, material: ThreeTypes.Material, width: number, length: number, z = 0): void {
  const pitch = new THREE.Group(); pitch.rotation.x = Math.asin(Math.max(-1, Math.min(1, frame.tangent.y))); pitch.position.set(0, .085, z);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, length), material); plane.rotation.x = -Math.PI / 2; plane.renderOrder = 2;
  plane.castShadow = false; plane.receiveShadow = false; pitch.add(plane); root.add(pitch);
}

function placeOnRoad(group: ThreeTypes.Group, frame: RoadFrame): void {
  group.position.copy(frame.p); group.rotation.set(0, yawOf(frame), 0);
}

/** Track-change checkpoint gantry. `label` is the track the racer is about to enter. */
export function buildCheckpointGate(THREE: Three, frame: RoadFrame, spec: GateSpec, label: string, stageText: string): ThreeTypes.Group {
  const root = new THREE.Group(); root.name = 'gp-checkpoint-gate'; placeOnRoad(root, frame);
  const W = spec.roadWidth, roadY = frame.p.y, base = Math.min(0, spec.groundY - roadY), top = GATE_BEAM_CLEARANCE + 1.4;
  const metal = new THREE.MeshStandardMaterial({ color: 0x18222f, metalness: .72, roughness: .34 });
  const accent = new THREE.MeshStandardMaterial({ color: spec.accent, emissive: spec.accent, emissiveIntensity: 1.25, roughness: .4 });
  const amber = new THREE.MeshStandardMaterial({ color: 0xffb21a, emissive: 0xffa000, emissiveIntensity: 1.1, roughness: .45 });
  const b = new Bucket(THREE), px = W / 2 + 2.35;
  for (const side of [-1, 1]) {
    const h = top - base; b.box(metal, 1.25, h, 1.25, side * px, base + h / 2, 0);
    b.box(accent, .22, top - .8, 1.3, side * (px - .66), (top - .8) / 2 + .4, 0);
    b.box(metal, 2.2, .5, 2.2, side * px, .25, 0);
    for (let k = 0; k < 4; k++) b.box(amber, 1.32, .34, .1, side * px, 2.2 + k * 2.4, .68);
  }
  b.box(metal, W + 6.4, 1.25, 1.1, 0, GATE_BEAM_CLEARANCE + .62, 0);
  b.box(accent, W + 6.2, .16, 1.16, 0, GATE_BEAM_CLEARANCE + .02, 0);
  for (let i = 0; i < 9; i++) b.box(amber, .9, .12, .3, (i - 4) * (W / 9), GATE_BEAM_CLEARANCE - .05, .45);
  b.flush(root);
  const sign = canvasTexture(THREE, 1024, 192, (ctx, w, h) => {
    ctx.fillStyle = '#0d141d'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = hex(spec.accent); ctx.fillRect(0, 0, w, 10); ctx.fillRect(0, h - 10, w, 10);
    ctx.fillStyle = '#ffb21a'; ctx.fillRect(18, 30, 190, h - 60);
    ctx.fillStyle = '#0d141d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fitText(ctx, 'CHECKPOINT', 170, 40); ctx.fillText('CHECKPOINT', 113, h / 2 - 16);
    fitText(ctx, stageText, 170, 34, '700'); ctx.fillText(stageText, 113, h / 2 + 24);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; fitText(ctx, `NEXT ▸ ${label}`, w - 260, 84); ctx.fillText(`NEXT ▸ ${label}`, 236, h / 2 + 4);
  });
  const signMat = texturedMaterial(THREE, sign, { emissive: true });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(W * .74, W * .74 * 192 / 1024), signMat);
  panel.position.set(0, GATE_BEAM_CLEARANCE + .62, .58); root.add(panel);
  const back = new THREE.Mesh(panel.geometry, signMat); back.position.set(0, GATE_BEAM_CLEARANCE + .62, -.58); back.rotation.y = Math.PI; root.add(back);
  const band = canvasTexture(THREE, 512, 64, (ctx, w, h) => {
    ctx.fillStyle = '#111820'; ctx.fillRect(0, 0, w, h);
    for (let x = -h; x < w + h; x += 40) { ctx.fillStyle = '#ffb21a'; ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 20, h); ctx.lineTo(x + 20 + h, 0); ctx.lineTo(x + h, 0); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = hex(spec.accent); ctx.fillRect(0, 0, w, 5); ctx.fillRect(0, h - 5, w, 5);
  });
  roadPaint(THREE, root, frame, texturedMaterial(THREE, band, { transparent: true }), W - .9, 2.6);
  root.userData.kind = 'checkpoint'; root.userData.label = label;
  return root;
}

/** Finish arch. The judgement line is the group origin (centre of the checker band). */
export function buildFinishArch(THREE: Three, frame: RoadFrame, spec: GateSpec): ThreeTypes.Group {
  const root = new THREE.Group(); root.name = 'gp-finish-arch'; placeOnRoad(root, frame);
  const W = spec.roadWidth, roadY = frame.p.y, base = Math.min(0, spec.groundY - roadY), top = FINISH_BEAM_CLEARANCE + 3.4;
  const metal = new THREE.MeshStandardMaterial({ color: 0x1a1f2a, metalness: .7, roughness: .32 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f6fb, emissive: 0xffffff, emissiveIntensity: .55, roughness: .5 });
  const accent = new THREE.MeshStandardMaterial({ color: spec.accent, emissive: spec.accent, emissiveIntensity: 1.3, roughness: .4 });
  const red = new THREE.MeshStandardMaterial({ color: 0xe0182d, emissive: 0xb0101f, emissiveIntensity: .6, roughness: .5 });
  const b = new Bucket(THREE), tx = W / 2 + 3.1;
  for (const side of [-1, 1]) {
    const h = top - base; b.box(metal, 2.4, h, 2.4, side * tx, base + h / 2, 0);
    b.box(metal, 3.4, .7, 3.4, side * tx, .35, 0);
    b.box(red, 2.46, 1.1, 2.46, side * tx, 3.2, 0);
    b.box(accent, .2, top - 1.4, .2, side * (tx - 1.25), (top - 1.4) / 2 + .7, 1.25);
    b.box(accent, .2, top - 1.4, .2, side * (tx - 1.25), (top - 1.4) / 2 + .7, -1.25);
    b.box(white, 2.5, .3, 2.5, side * tx, top + .15, 0);
    // Flag pole on each tower top.
    b.put(metal, new THREE.CylinderGeometry(.07, .07, 4.2, 8), side * tx, top + 2.1, 0);
  }
  b.box(metal, W + 9.2, 2.6, 1.8, 0, FINISH_BEAM_CLEARANCE + 1.3, 0);
  b.box(accent, W + 9.0, .18, 1.86, 0, FINISH_BEAM_CLEARANCE + .02, 0);
  for (let i = 0; i < 12; i++) b.box(white, .95, .14, .34, (i - 5.5) * (W / 12), FINISH_BEAM_CLEARANCE - .06, .7);
  b.flush(root);
  const banner = canvasTexture(THREE, 1024, 160, (ctx, w, h) => {
    const sq = 20; for (let y = 0; y < h; y += sq) for (let x = 0; x < w; x += sq) { ctx.fillStyle = ((x + y) / sq) % 2 === 0 ? '#ffffff' : '#0b0d12'; ctx.fillRect(x, y, sq, sq); }
    ctx.fillStyle = '#0b0d12'; ctx.fillRect(60, 22, w - 120, h - 44);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fitText(ctx, 'FINISH', w - 200, 104, '900'); ctx.fillText('FINISH', w / 2, h / 2 + 4);
  });
  const bannerMat = texturedMaterial(THREE, banner, { emissive: true });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W * .9, W * .9 * 160 / 1024), bannerMat); front.position.set(0, FINISH_BEAM_CLEARANCE + 1.3, .92); root.add(front);
  const rear = new THREE.Mesh(front.geometry, bannerMat); rear.position.set(0, FINISH_BEAM_CLEARANCE + 1.3, -.92); rear.rotation.y = Math.PI; root.add(rear);
  const checker = canvasTexture(THREE, 512, 64, (ctx, w, h) => {
    const cols = 32, rows = 4, cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { ctx.fillStyle = (r + c) % 2 === 0 ? '#f4f6f8' : '#101318'; ctx.fillRect(c * cw, r * rh, cw + 1, rh + 1); }
  });
  checker.magFilter = THREE.NearestFilter;
  roadPaint(THREE, root, frame, texturedMaterial(THREE, checker, { transparent: true }), W - .9, 3.6);
  const flag = canvasTexture(THREE, 128, 96, (ctx, w, h) => { const sq = 16; for (let y = 0; y < h; y += sq) for (let x = 0; x < w; x += sq) { ctx.fillStyle = ((x + y) / sq) % 2 === 0 ? '#ffffff' : '#0b0d12'; ctx.fillRect(x, y, sq, sq); } });
  const flagMat = texturedMaterial(THREE, flag, { emissive: true, side: THREE.DoubleSide });
  const flagGeo = new THREE.PlaneGeometry(2.4, 1.6);
  for (const side of [-1, 1]) { const f = new THREE.Mesh(flagGeo, flagMat); f.position.set(side * tx + side * 1.25, top + 3.35, 0); f.rotation.y = Math.PI / 2; root.add(f); }
  root.userData.kind = 'finish';
  return root;
}

/** Approach distance board ("300 m" etc.) on the right-hand verge, facing oncoming racers. */
export function buildDistanceBoard(THREE: Three, frame: RoadFrame, spec: GateSpec, metres: number): ThreeTypes.Group {
  const root = new THREE.Group(); root.name = `gp-finish-board-${metres}`; placeOnRoad(root, frame);
  const x = spec.roadWidth / 2 + 3.2, base = Math.min(0, spec.groundY - frame.p.y), top = 5.4;
  const metal = new THREE.MeshStandardMaterial({ color: 0x1a1f2a, metalness: .6, roughness: .4 });
  const b = new Bucket(THREE); b.box(metal, .32, top - base, .32, x, base + (top - base) / 2, 0); b.flush(root);
  const tex = canvasTexture(THREE, 256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0b0d12'; ctx.fillRect(0, 0, w, h); const sq = 16;
    for (let xx = 0; xx < w; xx += sq) { ctx.fillStyle = (xx / sq) % 2 === 0 ? '#ffffff' : '#0b0d12'; ctx.fillRect(xx, 0, sq, sq); ctx.fillStyle = (xx / sq) % 2 === 1 ? '#ffffff' : '#0b0d12'; ctx.fillRect(xx, h - sq, sq, sq); }
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fitText(ctx, `${metres} m`, w - 30, 74, '900'); ctx.fillText(`${metres} m`, w / 2, h / 2 + 2);
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.62), texturedMaterial(THREE, tex, { emissive: true }));
  board.position.set(x, top, .2); root.add(board);
  root.userData.kind = 'finish-board';
  return root;
}

export interface ParcSlotFrame { readonly position: number; readonly frame: RoadFrame; readonly lane: number; }

/** All numbered slots in one merged, textured mesh (one draw call). */
export function buildParcFerme(THREE: Three, slots: readonly ParcSlotFrame[], slotWidth = 3.6, slotLength = 6.4): ThreeTypes.Mesh {
  const count = slots.length, cols = 8, rows = Math.max(1, Math.ceil(count / cols)), cell = 128;
  const atlas = canvasTexture(THREE, cols * cell, rows * cell * 2, (ctx) => {
    for (let i = 0; i < count; i++) {
      const cx = (i % cols) * cell, cy = Math.floor(i / cols) * cell * 2, n = slots[i].position;
      ctx.strokeStyle = n <= 3 ? '#ffd34d' : '#f2f5f8'; ctx.lineWidth = 9; ctx.strokeRect(cx + 8, cy + 8, cell - 16, cell * 2 - 16);
      ctx.fillStyle = n <= 3 ? '#ffd34d' : '#f2f5f8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 64px Arial, sans-serif'; ctx.fillText(String(n), cx + cell / 2, cy + cell * 2 - 52);
    }
  });
  const positions: number[] = [], uvs: number[] = [], normals: number[] = [], indices: number[] = [];
  const v = new THREE.Vector3();
  slots.forEach((slot, i) => {
    const { p, tangent, right } = slot.frame, centre = p.clone().addScaledVector(right, slot.lane); centre.y = p.y + .07;
    const u0 = (i % cols) / cols, u1 = u0 + 1 / cols, vTop = 1 - Math.floor(i / cols) / rows, vBottom = vTop - 1 / rows;
    // Canvas row 0 is at the top; the number sits at the bottom of each cell = nearest the approaching car.
    const corners: [number, number, number, number][] = [[-1, -1, u0, vBottom], [1, -1, u1, vBottom], [1, 1, u1, vTop], [-1, 1, u0, vTop]];
    const start = positions.length / 3;
    for (const [sx, sz, u, vv] of corners) {
      v.copy(centre).addScaledVector(right, sx * slotWidth / 2).addScaledVector(tangent, sz * slotLength / 2); v.y = centre.y + tangent.y * sz * slotLength / 2;
      positions.push(v.x, v.y, v.z); normals.push(0, 1, 0); uvs.push(u, vv);
    }
    indices.push(start, start + 2, start + 1, start, start + 3, start + 2);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices); geometry.computeBoundingSphere();
  const material = texturedMaterial(THREE, atlas, { transparent: true, emissive: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material); mesh.name = 'gp-parc-ferme'; mesh.renderOrder = 2; mesh.castShadow = false; mesh.receiveShadow = false;
  return mesh;
}
