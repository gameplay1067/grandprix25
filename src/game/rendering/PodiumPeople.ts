import type * as Three from 'three';
import { clamp, lerp, smoothStep01 } from '../utils/math.js';

type ThreeApi = typeof Three;

export type PodiumGesture = 'wave' | 'cheer' | 'pump' | 'shoulder' | 'clap' | 'point' | 'highFive' | 'bottle' | 'trophy' | 'present';

export interface PodiumPersonSpec {
  x: number;
  y: number;
  z: number;
  color: number;
  role: 'driver' | 'crew' | 'guest' | 'marshal';
  gesture: PodiumGesture;
  seed: number;
  facing?: number;
  height?: number;
}

export interface PodiumPerson extends PodiumPersonSpec {
  visible: boolean;
  heading: number;
  walk: number;
  stride: number;
  cue: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  rightTarget?: Three.Vector3;
  rightHand: Three.Vector3;
  chest: Three.Vector3;
}

const DOWNSTAGE = Math.PI;
const UP = [0, 1, 0] as const;
type Shape = 'boot' | 'shell' | 'sleeve' | 'crowdDetail' | 'head' | 'cap' | 'visor' | 'tab';
type Batch = { mesh: Three.InstancedMesh; count: number };
const SKIN = [0xd89c76, 0x8d543d, 0xc18360, 0xf2cbab, 0x623e32];
const HAIR = [0x181823, 0x513327, 0x221f27, 0x8b623f];

/** A skinned silhouette built from fitted rigid pieces. Draws the ensemble in seven batches. */
export class PodiumPeople {
  private readonly batches: Record<Shape, Batch>;
  private readonly material: Three.MeshStandardMaterial;
  private readonly part: Three.Matrix4;
  private readonly model: Three.Object3D;
  private readonly armStart: Three.Vector3;
  private readonly end: Three.Vector3;
  private readonly elbow: Three.Vector3;
  private readonly axis: Three.Vector3;
  private readonly normal: Three.Vector3;
  private readonly up: Three.Vector3;
  private readonly down: Three.Vector3;
  private readonly color: Three.Color;
  private readonly rig: Three.Object3D;
  readonly people: PodiumPerson[] = [];

  constructor(private readonly THREE: ThreeApi, scene: Three.Scene, capacity: number) {
    const make = (geometry: Three.BufferGeometry, copies: number): Batch => {
      const mesh = new THREE.InstancedMesh(geometry, this.material, capacity * copies);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(mesh);
      return { mesh, count: 0 };
    };
    // Low-poly contoured pieces with rounded silhouettes, shared by the whole ensemble.
    this.material = new THREE.MeshStandardMaterial({ roughness: .73 });
    this.batches = {
      boot: make(new THREE.SphereGeometry(.5, 8, 5), 2),
      shell: make(new THREE.CapsuleGeometry(.5, .46, 3, 10), 2),
      sleeve: make(new THREE.CylinderGeometry(.48, .38, 1, 7), 8),
      head: make(new THREE.SphereGeometry(.5, 10, 7), 7),
      crowdDetail: make(new THREE.SphereGeometry(.5, 6, 4), 4),
      cap: make(new THREE.SphereGeometry(.5, 12, 6, 0, Math.PI * 2, 0, Math.PI * .53), 1),
      visor: make(new THREE.SphereGeometry(.5, 10, 6), 1),
      tab: make(new THREE.BoxGeometry(1, 1, 1), 6),
    };
    this.part = new THREE.Matrix4();
    this.model = new THREE.Object3D();
    this.rig = new THREE.Object3D();
    this.armStart = new THREE.Vector3();
    this.end = new THREE.Vector3();
    this.elbow = new THREE.Vector3();
    this.axis = new THREE.Vector3();
    this.normal = new THREE.Vector3();
    this.up = new THREE.Vector3(...UP);
    this.down = new THREE.Vector3(0, -1, 0);
    this.color = new THREE.Color();
  }

  add(spec: PodiumPersonSpec): PodiumPerson {
    const person: PodiumPerson = {
      ...spec, visible: true, heading: spec.facing ?? DOWNSTAGE, walk: 0, stride: 0, cue: 0,
      lookX: spec.x, lookY: spec.y + 1.65, lookZ: spec.z + 4,
      rightHand: new this.THREE.Vector3(), chest: new this.THREE.Vector3(),
    };
    this.people.push(person);
    return person;
  }

  private instance(shape: Shape, color: number, tint = 1): void {
    const batch = this.batches[shape];
    this.model.updateMatrix();
    this.part.multiplyMatrices(this.rig.matrix, this.model.matrix);
    batch.mesh.setMatrixAt(batch.count, this.part);
    batch.mesh.setColorAt(batch.count++, this.color.setHex(color).multiplyScalar(tint));
  }

  private piece(shape: Shape, color: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0): void {
    this.model.position.set(x, y, z);
    this.model.rotation.set(rx, ry, rz);
    this.model.scale.set(sx, sy, sz);
    this.instance(shape, color);
  }

  private segment(a: Three.Vector3, b: Three.Vector3, width: number, color: number): void {
    this.axis.subVectors(a, b);
    this.model.position.addVectors(a, b).multiplyScalar(.5);
    this.model.quaternion.setFromUnitVectors(this.up, this.normal.copy(this.axis).normalize());
    this.model.scale.set(width, this.axis.length() + .032, width);
    this.instance('sleeve', color);
  }

  private bend(start: Three.Vector3, end: Three.Vector3, length: number, bend: Three.Vector3): Three.Vector3 {
    this.axis.subVectors(end, start);
    const distance = Math.min(this.axis.length(), length * 2 - .002);
    this.axis.normalize();
    end.copy(start).addScaledVector(this.axis, distance);
    this.normal.copy(bend).addScaledVector(this.axis, -bend.dot(this.axis)).normalize();
    return this.elbow.copy(start).lerp(end, .5).addScaledVector(this.normal, Math.sqrt(Math.max(0, length * length - distance * distance / 4)));
  }

  private arm(person: PodiumPerson, side: number, seconds: number, intensity: number, gloves: number): void {
    const wave = Math.sin(seconds * (4.1 + .24 * (person.seed % 7)) + person.seed);
    const other = Math.cos(seconds * 3.6 + person.seed * .49);
    const gait = Math.sin(person.stride + (side > 0 ? 0 : Math.PI)) * person.walk;
    const shoulder = this.armStart.set(side * .216, 1.44, 0);
    const hand = this.end.set(side * .27, .93, .14 + gait * .24);
    let gestureX = side * .34;
    let gestureY = 1.41;
    let gestureZ = -.30;
    switch (person.gesture) {
      case 'clap':
        gestureX = side * (.087 + .13 * (.5 + .5 * wave));
        gestureY = 1.32;
        gestureZ = -.34;
        break;
      case 'cheer':
        gestureX = side * (.38 + wave * .10);
        gestureY = 1.89 + .15 * other;
        gestureZ = -.13 + .12 * wave;
        break;
      case 'pump': {
        const push = smoothStep01((wave + .35) / 1.13);
        gestureX = side * (.31 + .11 * push);
        gestureY = side > 0 ? lerp(1.34, 2.02, push) : lerp(1.06, 1.57, 1 - push);
        gestureZ = side > 0 ? lerp(-.27, -.09, push) : -.15;
        break;
      }
      case 'shoulder':
        gestureX = side * .39;
        gestureY = 1.52 + .14 * other;
        gestureZ = -.24;
        break;
      case 'point':
      case 'wave':
        if (side > 0) {
          gestureX = .32 + (person.gesture === 'point' ? .04 : .105 * wave);
          gestureY = 1.95;
          gestureZ = -.09;
        } else { gestureY = 1.08; gestureZ = -.17; }
        break;
      case 'highFive':
        if (side > 0) {
          gestureX = .26;
          gestureY = 1.76 + .16 * other;
          gestureZ = -.26;
        } else { gestureY = 1.16; }
        break;
      case 'bottle':
        if (side > 0) {
          gestureX = .34 + .073 * wave;
          gestureY = 1.53 + .10 * other;
          gestureZ = -.39;
        } else { gestureY = 1.43 + .08 * wave; }
        break;
      case 'present':
      case 'trophy':
        gestureX = side * .14;
        gestureY = person.gesture === 'trophy' ? 1.94 + .11 * other : 1.18;
        gestureZ = -.32;
        break;
    }
    hand.x = lerp(hand.x, gestureX, intensity);
    hand.y = lerp(hand.y, gestureY, intensity);
    hand.z = lerp(hand.z, gestureZ, intensity);
    if (side > 0 && person.rightTarget) this.rig.worldToLocal(hand.copy(person.rightTarget));
    const elbow = this.bend(shoulder, hand, .285, this.down);
    this.segment(shoulder, elbow, .16, person.color);
    this.segment(elbow, hand, .127, person.color);
    const distant = person.role === 'guest';
    this.piece(distant ? 'crowdDetail' : 'head', gloves, hand.x, hand.y, hand.z, .105, .13, .104, .35);
    if (!distant && person.gesture === 'point' && side > 0 && intensity > .6) {
      this.piece('head', gloves, hand.x + .012, hand.y + .074, hand.z - .018, .033, .106, .031);
    }
    if (side > 0) person.rightHand.copy(hand).applyMatrix4(this.rig.matrix);
  }

  private renderPerson(person: PodiumPerson, seconds: number): void {
    const driver = person.role === 'driver';
    const marshal = person.role === 'marshal';
    const distant = person.role === 'guest';
    const size = person.height ?? (1 + ((person.seed % 7) - 3) * .019);
    const intensity = person.cue * (1 - person.walk);
    const breath = Math.sin(seconds * 2.2 + person.seed);
    const beat = (seconds * (.83 + (person.seed % 7) * .08) + person.seed * .237) % 1;
    const jumpArc = smoothStep01((beat - .29) / .19) * (1 - smoothStep01((beat - .50) / .26));
    const crouch = smoothStep01((beat - .13) / .15) * (1 - smoothStep01((beat - .29) / .08));
    const leap = person.gesture === 'cheer' ? (.24 + (person.seed % 4) * .024) * intensity : 0;
    const jump = jumpArc * leap;
    const bob = .024 * Math.cos(person.stride * 2) * person.walk + jump - .22 * leap * crouch;
    this.rig.position.set(person.x, person.y + bob, person.z);
    this.rig.rotation.set(0, person.heading, 0);
    this.rig.scale.set(size, size, size);
    this.rig.updateMatrix();
    this.rig.matrixWorld.copy(this.rig.matrix);

    const skin = SKIN[person.seed % SKIN.length];
    const suit = person.color;
    const trousers = driver ? suit : marshal ? 0x182332 : 0x23313d;
    this.piece('shell', suit, 0, 1.25 + breath * .008, 0, .461, .394, .255, breath * .022);
    this.piece('shell', trousers, 0, .91, 0, .363, .174, .235);
    if (!distant) this.piece('tab', 0x14232c, 0, 1.046, -.092, .28, .042, .092);
    if (driver || marshal || person.role === 'crew') {
      this.piece('tab', driver ? 0xe4edf4 : 0xcddcdd, -.092, 1.37, -.127, .097, .039, .007);
      this.piece('tab', 0xcad3db, 0, 1.28, -.13, .015, .29, .006);
      if (marshal) this.piece('tab', 0xe4e9ec, 0, 1.18, -.123, .295, .035, .007);
    }

    // Feet follow a stance and swing cycle. The inverse kinematics keep knees bent above the deck.
    for (const side of [-1, 1]) {
      const phase = person.stride + (side > 0 ? Math.PI : 0);
      const z = Math.cos(phase) * .28 * person.walk;
      const lift = Math.pow(Math.max(0, Math.sin(phase)), 1.6) * .18 * person.walk;
      const foot = this.end.set(side * .119, .114 + lift - (bob - jump) / size, z);
      const hip = this.armStart.set(side * .107, .904, 0);
      const knee = this.bend(hip, foot, .421, this.normal.set(0, 0, -1));
      this.segment(hip, knee, .186, trousers);
      this.segment(knee, foot, .137, trousers);
      this.piece('boot', 0x121923, foot.x, foot.y - .046, foot.z - .051, .157, .139, .284, -.23 * lift);
    }
    this.arm(person, -1, seconds, intensity, driver ? 0x222c37 : skin);
    this.arm(person, 1, seconds, intensity, driver ? 0x222c37 : skin);

    const gaze = this.end.set(person.lookX, person.lookY, person.lookZ);
    this.rig.worldToLocal(gaze);
    const yaw = clamp(Math.atan2(-gaze.x, -gaze.z), -.79, .79) * (1 - .55 * person.walk);
    const pitch = clamp(Math.atan2(gaze.y - 1.68, Math.hypot(gaze.x, gaze.z)), -.23, .49);
    const centerY = 1.67;
    this.piece(distant ? 'crowdDetail' : 'head', skin, 0, 1.52, 0, .122, .15, .12);
    if (driver) {
      this.piece('head', suit, 0, centerY + .045, 0, .274, .305, .289, pitch, yaw);
      this.piece('visor', 0x273e55, -.112 * Math.sin(yaw), centerY + .057 + pitch * .10, -.104 * Math.cos(yaw), .233, .103, .13, pitch, yaw);
      this.piece('visor', 0x8bb5cf, -.124 * Math.sin(yaw), centerY + .083 + pitch * .10, -.115 * Math.cos(yaw), .194, .023, .116, pitch, yaw);
    } else {
      this.piece(distant ? 'crowdDetail' : 'head', skin, 0, centerY, 0, .214, .269, .206, pitch, yaw);
      this.piece('cap', person.role === 'crew' ? suit : HAIR[person.seed % HAIR.length], 0, centerY + .06, .013, .226, .194, .218, pitch, yaw);
      if (!distant) this.piece('head', skin, -.084 * Math.sin(yaw), centerY - .011 + pitch * .10, -.094 * Math.cos(yaw), .048, .061, .058, pitch, yaw);
    }
    person.chest.set(0, 1.27, 0).applyMatrix4(this.rig.matrix);
  }

  update(seconds: number): void {
    for (const batch of Object.values(this.batches)) batch.count = 0;
    for (const person of this.people) if (person.visible) this.renderPerson(person, seconds);
    for (const { mesh, count } of Object.values(this.batches)) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose(): void {
    for (const { mesh } of Object.values(this.batches)) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.material.dispose();
  }
}

/** Smooth turns take the short arc across the ±π seam. */
export function turnToward(from: number, to: number, progress: number): number {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * smoothStep01(progress);
}
