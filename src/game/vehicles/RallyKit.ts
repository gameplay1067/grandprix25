/**
 * GRANDPRIX 26 rally body kit (visual only).
 *
 * Adds rally-inspired parts to every car: wheel-arch flares, rally bumpers, skid plates,
 * auxiliary lamp pods, roof scoops, rear spoilers, mud flaps, door/roof number boards and
 * a windscreen banner. Parts are chosen per archetype so each model keeps its own identity:
 *   speed   – low, sleek, wide aero spoiler, slim splitter, rear flaps only
 *   power   – muscular overfenders, heavy bumper with tow hooks, 4-lamp bumper pod, big roof scoop
 *   agile   – light compact flares, small lip, 2 lamps, roof vent, roof-edge spoiler
 *   classic – restrained classic rally: bonnet lamp pod, twin stripes, ducktail spoiler
 *
 * Nothing here touches physics: collision envelopes stay derived from CarData width/length
 * (`vehicleEnvelope`, which uses the same 2.2.4 BODY_WIDTH_SCALE as the rendered body) and performance from CAR_PROFILES. All static kit parts are merged into one
 * mesh per material so the 26-car grid only gains a handful of draw calls per car.
 */
import type * as ThreeTypes from 'three';
import { GAME_INFO } from '../core/GameConfig.js';

type Three = typeof ThreeTypes;
export type RallyArchetype = 'speed' | 'power' | 'agile' | 'classic';

/** Archetype per model, derived from each car's CAR_PROFILES role (top speed / acceleration / cornering / balance). */
export const RALLY_ARCHETYPE: Readonly<Record<string, RallyArchetype>> = Object.freeze({
  'UR-X01': 'classic', 'UR-X02': 'speed', 'UR-X03': 'power', 'UR-X04': 'agile', 'UR-X05': 'agile',
  'UR-X06': 'power', 'UR-X07': 'power', 'UR-X08': 'agile', 'UR-X09': 'speed', 'UR-X10': 'classic',
  'UR-X11': 'power', 'UR-X12': 'agile', 'UR-X13': 'agile', 'UR-X14': 'power', 'UR-X15': 'speed',
  'UR-X16': 'power', 'UR-X17': 'classic', 'UR-X18': 'speed', 'UR-X19': 'agile', 'UR-X20': 'classic'
});

export function rallyArchetypeFor(id: string): RallyArchetype { return RALLY_ARCHETYPE[id] || 'classic'; }

// 2.2.4: tuned for the narrower BODY_WIDTH_SCALE body so the tyre face sits flush with the arch (not buried, not poking out).
const TRACK_RATIO: Readonly<Record<RallyArchetype, number>> = { speed: .425, power: .45, agile: .435, classic: .44 };
/** Half track width of the visual wheels (wider rally stance). Visual only. */
export function rallyTrackHalfWidth(archetype: RallyArchetype, width: number): number { return width * TRACK_RATIO[archetype]; }

export interface RallyKitSpec {
  readonly archetype: RallyArchetype;
  readonly width: number; readonly length: number;
  /** Cabin glass box (centre y, height, width, length, z). */
  readonly glassY: number; readonly glassH: number; readonly glassW: number; readonly glassL: number; readonly cabinZ: number;
  /** Roof slab centre height and length. */
  readonly roofH: number; readonly roofL: number; readonly roofW: number;
  /** Existing wing level of the model (0-4). Level <= 2 lets speed/power archetypes fit their own rally wing. */
  readonly wing: number;
  readonly frontWheelZ: number; readonly rearWheelZ: number; readonly wheelRadius: number;
  readonly number: number; readonly accent: number;
  readonly livery: boolean; readonly castShadow: boolean;
}
export interface RallyKitMaterials { readonly body: ThreeTypes.Material; readonly accent: ThreeTypes.Material; readonly trim: ThreeTypes.Material; }
export interface RallyKitResult { readonly group: ThreeTypes.Group; readonly replacesWing: boolean; readonly trackHalf: number; }

interface SharedMaterials { skid: ThreeTypes.Material; lamp: ThreeTypes.Material; flap: ThreeTypes.Material; banner: ThreeTypes.Material; }
let shared: SharedMaterials | null = null;
const numberMaterials = new Map<string, ThreeTypes.Material>();

function canvasTexture(THREE: Three, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): ThreeTypes.Texture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d'); if (!ctx) return null;
  draw(ctx);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}
function hex(color: number): string { return '#' + color.toString(16).padStart(6, '0'); }

function sharedMaterials(THREE: Three): SharedMaterials {
  if (shared) return shared;
  const bannerMap = canvasTexture(THREE, 512, 64, ctx => {
    ctx.fillStyle = '#0b1016'; ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = '#f4f7fb'; ctx.font = '900 40px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(GAME_INFO.name.toUpperCase(), 256, 34);
  });
  shared = {
    skid: new THREE.MeshStandardMaterial({ color: 0xa4adb8, metalness: .86, roughness: .34 }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xfff1c4 }),
    flap: new THREE.MeshStandardMaterial({ color: 0x15191f, metalness: .05, roughness: .92 }),
    banner: new THREE.MeshStandardMaterial({ color: 0xffffff, map: bannerMap, metalness: .1, roughness: .55 })
  };
  return shared;
}

function numberMaterial(THREE: Three, value: number, accent: number): ThreeTypes.Material {
  const key = `${value}|${accent}`; const cached = numberMaterials.get(key); if (cached) return cached;
  const map = canvasTexture(THREE, 256, 96, ctx => {
    ctx.fillStyle = '#f7f8fa'; ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = hex(accent); ctx.fillRect(0, 0, 44, 96); ctx.fillRect(0, 86, 256, 10);
    ctx.fillStyle = '#0b0f14'; ctx.font = '900 70px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(value), 150, 50);
  });
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, map, metalness: .05, roughness: .6 });
  numberMaterials.set(key, material); return material;
}

/** Merge already-transformed geometries (position/normal, plus uv when every part has it). */
export function mergeGeometries(THREE: Three, geometries: ThreeTypes.BufferGeometry[]): ThreeTypes.BufferGeometry {
  const parts = geometries.map(g => (g.index ? g.toNonIndexed() : g));
  const withUv = parts.every(g => !!g.getAttribute('uv'));
  let count = 0; for (const g of parts) count += g.getAttribute('position').count;
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), uv = withUv ? new Float32Array(count * 2) : null;
  let offset = 0;
  for (const g of parts) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal');
    position.set(p.array as ArrayLike<number>, offset * 3); normal.set(n.array as ArrayLike<number>, offset * 3);
    if (uv) uv.set(g.getAttribute('uv').array as ArrayLike<number>, offset * 2);
    offset += p.count;
  }
  for (const g of geometries) g.dispose();
  for (const g of parts) g.dispose();
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  if (uv) merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  merged.computeBoundingSphere(); merged.computeBoundingBox();
  return merged;
}

/**
 * Merge the static (non-textured, visible) direct Mesh children of `root` into one mesh per material.
 * Groups such as wheel pivots are left untouched so wheel spin/steer still works.
 */
export function mergeStaticChildren(THREE: Three, root: ThreeTypes.Object3D, castShadow: boolean): number {
  const buckets = new Map<ThreeTypes.Material, ThreeTypes.BufferGeometry[]>(); const removed: ThreeTypes.Object3D[] = [];
  for (const child of root.children) {
    const mesh = child as ThreeTypes.Mesh;
    if (!mesh.isMesh || !mesh.visible || Array.isArray(mesh.material) || (mesh.material as ThreeTypes.MeshStandardMaterial).map) continue;
    mesh.updateMatrix();
    const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrix);
    geometry.deleteAttribute('uv');
    const list = buckets.get(mesh.material) || []; list.push(geometry); buckets.set(mesh.material, list); removed.push(mesh);
  }
  for (const node of removed) root.remove(node);
  for (const [material, list] of buckets) {
    const mesh = new THREE.Mesh(mergeGeometries(THREE, list), material); mesh.castShadow = castShadow; mesh.receiveShadow = castShadow; root.add(mesh);
  }
  return removed.length;
}

export function buildRallyKit(THREE: Three, spec: RallyKitSpec, mats: RallyKitMaterials): RallyKitResult {
  const S = sharedMaterials(THREE), plate = numberMaterial(THREE, spec.number, spec.accent);
  const { archetype: type, width: w, length: L } = spec;
  const buckets = new Map<ThreeTypes.Material, ThreeTypes.BufferGeometry[]>();
  const euler = new THREE.Euler(), quat = new THREE.Quaternion(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), matrix = new THREE.Matrix4();
  const put = (material: ThreeTypes.Material, geometry: ThreeTypes.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    euler.set(rx, ry, rz); quat.setFromEuler(euler); pos.set(x, y, z); matrix.compose(pos, quat, one);
    geometry.applyMatrix4(matrix); const list = buckets.get(material) || []; list.push(geometry); buckets.set(material, list);
  };
  const box = (m: ThreeTypes.Material, sx: number, sy: number, sz: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => put(m, new THREE.BoxGeometry(sx, sy, sz), x, y, z, rx, ry, rz);
  const lamp = (x: number, y: number, z: number, r: number) => {
    put(S.lamp, new THREE.CylinderGeometry(r, r, .08, 10), x, y, z, Math.PI / 2);
    put(mats.trim, new THREE.CylinderGeometry(r + .045, r + .045, .12, 10), x, y, z + .03, Math.PI / 2);
  };
  const trackHalf = rallyTrackHalfWidth(type, w), R = spec.wheelRadius;
  const wheels = [spec.frontWheelZ, spec.rearWheelZ];
  const sideX = (side: number) => side * (trackHalf + .09);

  // Wheel-arch flares: a crown over the tyre plus sloped front/rear lips. Power cars get black plastic overfenders.
  const flare = { speed: { len: 1.18, th: .1, top: R * 2 + .02, wide: .3 }, power: { len: 1.46, th: .16, top: R * 2 + .08, wide: .42 },
    agile: { len: 1.08, th: .12, top: R * 2 + .04, wide: .3 }, classic: { len: 1.26, th: .14, top: R * 2 + .06, wide: .36 } }[type];
  const flareMat = type === 'power' ? mats.trim : mats.body;
  for (const side of [-1, 1]) for (const z of wheels) {
    box(flareMat, flare.wide, flare.th, flare.len, sideX(side), flare.top, z);
    box(flareMat, flare.wide, flare.th, .52, sideX(side), flare.top - .17, z - flare.len / 2 - .17, -.72);
    box(flareMat, flare.wide, flare.th, .52, sideX(side), flare.top - .17, z + flare.len / 2 + .17, .72);
  }
  // Mud flaps behind the wheels (rear only for the sleek speed cars).
  for (const side of [-1, 1]) for (const z of (type === 'speed' ? [spec.rearWheelZ] : wheels)) {
    box(S.flap, .46, .36, .04, side * trackHalf, .27, z + R + .14);
    if (spec.livery) box(mats.accent, .46, .06, .045, side * trackHalf, .4, z + R + .14);
  }
  // Rocker / sill guards on the wider cars.
  if (type === 'power' || type === 'classic') for (const side of [-1, 1]) {
    const span = Math.max(.4, (spec.rearWheelZ - spec.frontWheelZ) - flare.len - .7);
    box(type === 'power' ? S.skid : mats.trim, .14, .14, span, side * (trackHalf + .06), .42, (spec.rearWheelZ + spec.frontWheelZ) / 2);
  }

  // Underbody protection (skid plates).
  const skid = { speed: [w * .6, .04, .7, 0], power: [w * .68, .07, 1.0, .28], agile: [w * .5, .06, .76, .3], classic: [w * .58, .06, .86, .28] }[type];
  box(S.skid, skid[0], skid[1], skid[2], 0, type === 'speed' ? .33 : .3, -L * .62, skid[3]);
  if (type === 'power' || type === 'classic') box(S.skid, w * .5, .06, .6, 0, .3, L * .62, -.26);

  // Front bumpers + auxiliary lamps.
  if (type === 'power') {
    box(mats.trim, w * .74, .28, .34, 0, .52, -L * .7);
    for (const x of [-w * .24, w * .24]) box(mats.accent, .1, .1, .24, x, .42, -L * .7 - .25);
    for (const x of [-w * .27, -w * .095, w * .095, w * .27]) lamp(x, .8, -L * .7 - .1, .13);
    box(mats.trim, w * .62, .07, .2, 0, .8, -L * .7 + .02);
  } else if (type === 'classic') {
    box(mats.body, w * .70, .22, .3, 0, .5, -L * .7);
    box(mats.trim, w * .56, .2, .12, 0, 1.2, -L * .6);
    for (const x of [-w * .25, -w * .09, w * .09, w * .25]) lamp(x, 1.2, -L * .6 - .1, .1);
  } else if (type === 'agile') {
    box(mats.accent, w * .70, .08, .42, 0, .37, -L * .69);
    box(mats.trim, w * .62, .16, .24, 0, .56, -L * .7);
    for (const x of [-w * .2, w * .2]) lamp(x, .62, -L * .7 - .16, .12);
    box(mats.accent, .1, .1, .22, w * .17, .44, -L * .7 - .2);
  } else {
    box(mats.trim, w * .80, .06, .55, 0, .36, -L * .68);
    for (const x of [-w * .22, w * .22]) box(S.lamp, .36, .07, .05, x, .58, -L * .7 - .12);
  }

  // Roof scoop / vent.
  const roofTop = spec.roofH + .055;
  if (type === 'power' || type === 'classic') {
    const s = type === 'power' ? .56 : .46, sz = spec.cabinZ - spec.roofL * .22;
    box(type === 'power' ? mats.accent : mats.body, s, .15, s, 0, roofTop + .075, sz);
    box(mats.trim, s * .78, .09, .04, 0, roofTop + .08, sz - s / 2 - .01);
  } else if (type === 'agile') {
    box(mats.trim, .42, .06, .36, 0, roofTop + .03, spec.cabinZ - spec.roofL * .24);
  }

  // Rear spoilers. Speed/power cars with a small stock wing get a dedicated rally wing instead.
  const replacesWing = (type === 'power' || type === 'speed') && spec.wing <= 2;
  const roofRear = spec.cabinZ + spec.roofL / 2;
  if (replacesWing && type === 'power') {
    box(mats.accent, w * .86, .1, .5, 0, 1.5, L * .55);
    for (const side of [-1, 1]) { box(mats.trim, .06, .36, .56, side * w * .43, 1.44, L * .55); box(mats.trim, .08, .36, .12, side * w * .22, 1.27, L * .55); }
  } else if (replacesWing) {
    box(mats.accent, w * .96, .08, .46, 0, 1.3, L * .57, -.08);
    for (const side of [-1, 1]) { box(mats.accent, .05, .24, .5, side * w * .48, 1.27, L * .57); box(mats.trim, .06, .2, .1, side * w * .25, 1.18, L * .57); }
  }
  if (type === 'classic' || (type === 'power' && !replacesWing)) box(mats.body, spec.roofW * .95, .08, .42, 0, spec.roofH + .02, roofRear + .17, -.2);
  if (type === 'agile') box(mats.accent, spec.roofW * .8, .06, .3, 0, spec.roofH + .03, roofRear + .12, -.25);

  // Livery: bonnet/deck stripes, bonnet vents.
  if (spec.livery) {
    if (type === 'classic') for (const x of [-.2, .2]) { box(mats.accent, .2, .02, L * .5, x, 1.115, -L * .39); box(mats.accent, .2, .02, L * .36, x, 1.09, L * .43); }
    if (type === 'speed') { box(mats.accent, .26, .02, L * .5, w * .14, 1.115, -L * .39); box(mats.accent, .26, .02, L * .36, w * .14, 1.09, L * .43); }
    if (type === 'power') for (const x of [-.32, .32]) box(mats.trim, .42, .03, .5, x, 1.12, -L * .46);
    if (type === 'agile') { box(mats.accent, w * .62, .02, .18, 0, 1.115, -L * .3); box(mats.accent, w * .62, .02, .12, 0, 1.115, -L * .22); }
  }

  // Number boards on both doors (on a backing plate so nothing floats) and on the roof for the chase camera.
  const doorFace = Math.max(w * .51 + .085, w * .48 + .145);
  const backDepth = doorFace - (w * .48 + .14);
  const doorZ = spec.cabinZ;
  for (const side of [-1, 1]) {
    box(mats.trim, backDepth + .01, .36, .98, side * (doorFace - backDepth / 2), .8, doorZ);
    put(plate, new THREE.PlaneGeometry(.92, .32), side * (doorFace + .008), .8, doorZ, 0, side * Math.PI / 2);
  }
  const roofPlateW = Math.min(spec.roofW * .62, 1.05);
  put(plate, new THREE.PlaneGeometry(roofPlateW, roofPlateW * .375), 0, roofTop + .008, spec.cabinZ + spec.roofL * .16, -Math.PI / 2);
  // 2.2.4 door mirrors at the A-pillars (real-car detail, keeps the greenhouse from looking like a box).
  for (const side of [-1, 1]) {
    const mx = side * (spec.glassW / 2 + .1), mz = spec.cabinZ - spec.glassL / 2 + .16;
    box(mats.trim, .2, .05, .06, side * (spec.glassW / 2 + .02), spec.glassY - .06, mz);
    box(mats.body, .12, .15, .2, mx, spec.glassY - .02, mz);
  }
  // Windscreen / rear-window banner.
  const bannerY = spec.glassY + spec.glassH / 2 - .09;
  put(S.banner, new THREE.PlaneGeometry(spec.glassW * .9, .14), 0, bannerY, spec.cabinZ - spec.glassL / 2 - .008, 0, Math.PI);
  put(S.banner, new THREE.PlaneGeometry(spec.glassW * .9, .14), 0, bannerY, spec.cabinZ + spec.glassL / 2 + .008);

  const group = new THREE.Group(); group.name = `rally-kit-${type}`;
  for (const [material, list] of buckets) {
    const mesh = new THREE.Mesh(mergeGeometries(THREE, list), material); mesh.castShadow = spec.castShadow; mesh.receiveShadow = spec.castShadow; group.add(mesh);
  }
  group.userData.rallyArchetype = type;
  return { group, replacesWing, trackHalf };
}
