import { clamp, lerp, smoothStep01 } from '../utils/math.js';
import { PodiumPeople, turnToward } from './PodiumPeople.js';
export const PODIUM_DURATION = 60;
export const PODIUM_SKIP_DELAY = 5;
export const PODIUM_EXIT_DURATION = 4.8;
export const PODIUM_AFTERGLOW_DURATION = 4.5;
export const podiumSkipAvailable = (phase, time) => phase === 'show' && time >= PODIUM_SKIP_DELAY && time < PODIUM_DURATION;
const RANK_X = [0, -11, 11];
const RANK_Y = [1.08, .68, .42];
const RANK_COLOR = [0xffce72, 0x85d4fc, 0xff9972];
const RANK_CSS = ['#ffce72', '#a2dfff', '#ffad8c'];
const BOARD_Y = 7.5;
const BOARD_Z = -8.8;
const POINT_POOL = 544;
const SPRAY_FIRST = 5.4;
const FIREWORKS = [
    { at: 49.7, x: -14.4, z: -6.0, color: 0x81d9ff, side: -1 },
    { at: 50.6, x: 15.3, z: -6.8, color: 0xffb556, side: 1 },
    { at: 52.15, x: -16, z: -8.5, color: 0xdd96ff, side: -1 },
    { at: 53.5, x: 16.2, z: -7.7, color: 0xff797e, side: 1 },
    { at: 55.0, x: -14.9, z: -6.6, color: 0xffe3a0, side: -1 },
    { at: 55.7, x: 15.6, z: -6.3, color: 0x64dcf2, side: 1 },
];
const CAMERA_SHOTS = [
    [0, -5.3, 8.3, 37, 0, 3.3, -1],
    [4.8, 2.8, 6.25, 28.7, 0, 2.5, -.6],
    [9.8, 2.8, 6.0, 28.7, -.35, 2.5, -.5],
    [14.2, -4.7, 6.5, 30, -2.1, 2.45, -.45],
    [19, -4.4, 6.4, 31.5, -1.9, 2.9, -.5],
    [23.9, 4.8, 6.5, 30, 2.1, 2.45, -.45],
    [29, 3.3, 7.65, 35, .4, 3.6, -1.6],
    [35.8, -3.9, 7.1, 38, 0, 6.6, -1.3],
    [43.4, -.8, 8.0, 37, 0, 5.6, -1.55],
    [49, 2.1, 8.4, 38, 0, 5.85, -2.45],
    [56, 1.2, 10.9, 41, 0, 5.5, -1.8],
    [60, 0, 11.5, 42, 0, 5.1, -1.6],
];
const scale01 = (time, start, end) => smoothStep01((time - start) / (end - start));
const hash = (value) => {
    const wave = Math.sin(value * 127.1 + 311.7) * 43758.5453;
    return wave - Math.floor(wave);
};
const facing = (dx, dz) => Math.atan2(-dx, -dz);
/**
 * Self-contained scene rendered by the race renderer during the ceremony.
 * The three race models are borrowed clones. Only resources created here are disposed here.
 */
export class GrandPrixPodium {
    THREE;
    scene;
    camera;
    results;
    resources = new Set();
    stage;
    board;
    quietProps;
    people;
    performers = [];
    halls;
    lamps;
    rows = [];
    ambient;
    trophy;
    bottles;
    launchers = [];
    particles;
    positionData = new Float32Array(POINT_POOL * 3);
    colorData = new Float32Array(POINT_POOL * 3);
    alphaData = new Float32Array(POINT_POOL);
    pointTint;
    aim;
    target;
    sprayDirection;
    handoffs;
    sprayOrigins;
    exitEye;
    exitAim;
    spill;
    shadowMaterial;
    stageBox;
    deck;
    metal;
    ink;
    warm;
    light;
    bottleGreen;
    bottleFoil;
    finish;
    elapsed = 0;
    phaseTime = 0;
    exitAt = 0;
    state = 'show';
    pointCount = 0;
    boardProgress = 0;
    completed = false;
    constructor(THREE, entries, labels, aspect, finish) {
        this.THREE = THREE;
        if (entries.length !== 3 || entries.some((entry, index) => entry.position !== index + 1)) {
            throw new Error('A finalized top three is required for the Grand Prix podium.');
        }
        this.results = Object.freeze(entries.map(({ model: _model, ...result }) => Object.freeze(result)));
        this.finish = finish;
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0a1428);
        this.scene.fog = new THREE.FogExp2(0x131e36, .009);
        this.camera = new THREE.PerspectiveCamera(38, aspect, .15, 170);
        this.aim = new THREE.Vector3();
        this.target = new THREE.Vector3();
        this.sprayDirection = new THREE.Vector3();
        this.exitEye = new THREE.Vector3();
        this.sprayOrigins = [new THREE.Vector3(), new THREE.Vector3()];
        this.exitAim = new THREE.Vector3();
        this.handoffs = Array.from({ length: 5 }, () => new THREE.Vector3());
        this.pointTint = new THREE.Color();
        this.stage = new THREE.Group();
        this.quietProps = new THREE.Group();
        this.board = new THREE.Group();
        this.scene.add(this.stage, this.quietProps, this.board);
        this.stageBox = this.track(new THREE.BoxGeometry(1, 1, 1));
        this.deck = this.material(0x283d4f, .42, .48);
        this.metal = this.material(0x344b60, .50, .38);
        this.ink = this.material(0x0a1521, .27, .62);
        this.warm = this.basic(0xffc58b);
        this.shadowMaterial = this.textPanel(64, 64, (ctx, w, h) => {
            const shade = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
            shade.addColorStop(0, '#001021b8');
            shade.addColorStop(.63, '#0010217a');
            shade.addColorStop(1, '#00102100');
            ctx.fillStyle = shade;
            ctx.fillRect(0, 0, w, h);
        });
        this.shadowMaterial.transparent = true;
        this.shadowMaterial.depthWrite = false;
        this.light = this.basic(0x79dffe);
        this.bottleGreen = this.material(0x224e3a, .29, .24);
        this.bottleFoil = this.material(0xe9bd75, .60, .29);
        this.spill = this.material(0xab7838, .38, .14);
        this.ambient = new THREE.HemisphereLight(0xdceaff, 0x627082, 2.75);
        this.scene.add(this.ambient);
        this.lamps = [
            this.addLamp(0xffdfb6, 3.15, -8, 11, 6),
            this.addLamp(0x8fcaff, 1.75, 12, 9, -8),
            this.addLamp(0xffa86e, 1.1, -12, 5, -10),
        ];
        this.makeArena();
        this.makeBoard(labels);
        this.people = new PodiumPeople(THREE, this.scene, 64);
        this.halls = entries.map((entry, index) => this.makeHall(entry, index));
        this.makeSpectators();
        this.trophy = this.makeTrophy();
        this.bottles = [this.makeBottle(), this.makeBottle()];
        this.scene.add(this.trophy, ...this.bottles);
        this.makeAftermath();
        this.batchStageBoxes();
        this.particles = this.makeParticles();
        this.scene.add(this.particles);
        this.resize(aspect);
        this.update(0);
    }
    track(resource) {
        this.resources.add(resource);
        return resource;
    }
    material(color, metalness = 0, roughness = .7) {
        return this.track(new this.THREE.MeshStandardMaterial({ color, metalness, roughness }));
    }
    basic(color) {
        return this.track(new this.THREE.MeshBasicMaterial({ color }));
    }
    mesh(parent, geometry, material, x, y, z) {
        const item = new this.THREE.Mesh(geometry, material);
        item.position.set(x, y, z);
        parent.add(item);
        return item;
    }
    box(parent, material, x, y, z, w, h, d) {
        const item = this.mesh(parent, this.stageBox, material, x, y, z);
        item.scale.set(w, h, d);
        return item;
    }
    batchStageBoxes() {
        const grouped = new Map();
        for (const child of this.stage.children) {
            const mesh = child;
            if (!mesh.isMesh || mesh.geometry !== this.stageBox || Array.isArray(mesh.material))
                continue;
            const list = grouped.get(mesh.material) ?? [];
            if (!list.length)
                grouped.set(mesh.material, list);
            list.push(mesh);
        }
        for (const [material, members] of grouped) {
            if (members.length < 2)
                continue;
            const batch = this.track(new this.THREE.InstancedMesh(this.stageBox, material, members.length));
            members.forEach((member, index) => {
                member.updateMatrix();
                batch.setMatrixAt(index, member.matrix);
                this.stage.remove(member);
            });
            this.stage.add(batch);
        }
    }
    addLamp(color, level, x, y, z) {
        const lamp = new this.THREE.DirectionalLight(color, level);
        lamp.position.set(x, y, z);
        this.scene.add(lamp);
        return lamp;
    }
    makeArena() {
        const { stage, deck, ink, light, metal, warm } = this;
        this.box(stage, this.material(0x182538, .15, .75), 0, -.25, 0, 130, .5, 90);
        this.box(stage, deck, 0, .06, -1, 34, .12, 19);
        this.box(stage, ink, 0, .14, 7.8, 34, .045, .52);
        this.box(stage, light, 0, .17, 7.85, 34, .024, .035);
        for (const side of [-1, 1]) {
            const x = side * 22;
            for (let row = 0; row < 3; row++) {
                const h = .28 + row * .34;
                this.box(stage, metal, x, h / 2, 2 - row * 2.1, 8.8, h, 2.1);
                this.box(stage, row % 2 ? warm : light, x, h - .04, 3.03 - row * 2.1, 8.8, .035, .026);
            }
            // Low rails frame the stands. Their top stays below the scoreboard sight line.
            for (const z of [3.5, -3.8]) {
                this.box(stage, metal, x, .88, z, 9.4, .05, .054);
                for (const dx of [-4.7, -2.3, 0, 2.3, 4.7])
                    this.box(stage, metal, x + dx, .43, z, .055, .9, .055);
            }
            this.box(stage, ink, side * 17.5, 3.55, -10.8, .44, 7.1, .48);
            this.box(stage, metal, side * 17.5, 3.55, -10.54, .085, 7.1, .035);
            this.box(stage, light, side * 17.5, 7.0, -10.5, 1.32, .16, .12);
            this.box(stage, ink, side * 14.5, 2, -11.0, 5.6, 4, .22);
            for (let slat = 0; slat < 5; slat++) {
                this.box(stage, metal, side * 14.5, .48 + slat * .72, -10.87, 5.2, .035, .025);
            }
            this.box(stage, ink, side * 27, 1.9, -7, 5.6, 3.8, .3);
        }
        this.box(stage, metal, 0, 11.85, BOARD_Z - .4, 29, .32, .42);
        for (const x of [-13.8, -8, 0, 8, 13.8]) {
            this.box(stage, ink, x, 11.55, BOARD_Z - .32, .7, .32, .6);
            this.box(stage, warm, x, 11.45, BOARD_Z, .55, .13, .12);
        }
        for (const x of [-11.8, 11.8]) {
            this.box(stage, metal, x, 9.9, BOARD_Z - .25, .045, 4.0, .045);
        }
        this.box(stage, ink, 0, .174, 9.45, 34, .034, .38);
        for (const x of [-13.5, -9, -4.5, 0, 4.5, 9, 13.5]) {
            this.box(stage, metal, x, .19, 9.45, 2.05, .018, .039);
        }
        // Distant architecture and sparse practicals add parallax without skybox textures.
        const backdrop = this.material(0x1c2d49);
        for (let i = 0; i < 15; i++) {
            const x = (i - 7) * 6.1;
            const h = 1.9 + hash(i) * 6.3;
            const z = -23 - hash(i * 9) * 9;
            this.box(stage, backdrop, x, h / 2, z, 4.9, h, 5.3);
            this.box(stage, ink, x, h + .035, z + 2.6, 5.05, .1, .26);
            for (let j = 0; j < 2; j++) {
                this.box(stage, j === 0 ? warm : light, x + (j ? .37 : -.78), h - .67, z + 2.66, .23, .10, .025);
            }
        }
    }
    textPanel(width, height, draw) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            throw new Error('The Grand Prix scoreboard could not create a 2D drawing context.');
        draw(ctx, width, height);
        const texture = this.track(new this.THREE.CanvasTexture(canvas));
        texture.colorSpace = this.THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        return this.track(new this.THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    }
    makeBoard(labels) {
        const { board, ink, metal, warm, light } = this;
        this.box(board, metal, 0, 0, 0, 25.3, 5.94, .46);
        this.box(board, ink, 0, 0, .247, 24.9, 5.62, .065);
        this.box(board, warm, 0, 2.86, .287, 24.9, .028, .038);
        this.box(board, light, 0, -2.82, .287, 24.9, .028, .038);
        const header = this.textPanel(1280, 94, (ctx, width, height) => {
            ctx.fillStyle = '#132c43';
            ctx.fillRect(0, 0, width, height);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 46px system-ui, sans-serif';
            ctx.fillText('GRANDPRIX 26', 25, 64);
            ctx.font = '700 31px system-ui, sans-serif';
            ctx.fillStyle = '#b6eaff';
            ctx.textAlign = 'center';
            ctx.fillText(labels.event, width * .53, 60, width * .29);
            ctx.textAlign = 'right';
            ctx.fillText(labels.headline, width - 25, 60, width * .26);
        });
        this.mesh(board, this.track(new this.THREE.PlaneGeometry(24.25, 1.30)), header, 0, 1.97, .29);
        this.results.forEach((entry, index) => {
            const top = index === 0;
            const material = this.textPanel(1280, top ? 114 : 86, (ctx, width, height) => {
                const gradient = ctx.createLinearGradient(0, 0, width, 0);
                gradient.addColorStop(0, top ? '#46321f' : '#263945');
                gradient.addColorStop(.54, '#19293c');
                gradient.addColorStop(1, '#152539');
                ctx.fillStyle = gradient;
                ctx.fillRect(0, 0, width, height);
                ctx.fillStyle = RANK_CSS[index];
                ctx.fillRect(0, 0, 8, height);
                ctx.textBaseline = 'middle';
                ctx.font = `900 ${top ? 69 : 51}px system-ui, sans-serif`;
                ctx.fillText(String(entry.position).padStart(2, '0'), 31, height / 2);
                ctx.fillStyle = '#ffffff';
                ctx.font = `800 ${top ? 59 : 47}px system-ui, sans-serif`;
                ctx.fillText(entry.name, 146, height / 2, 430);
                ctx.fillStyle = '#d5e5f0';
                ctx.font = '700 31px system-ui, sans-serif';
                ctx.fillText(entry.carName, 590, height / 2, 460);
                ctx.textAlign = 'right';
                ctx.font = '600 29px system-ui, monospace';
                ctx.fillText(entry.time, width - 28, height / 2, 205);
            });
            material.transparent = true;
            material.opacity = 0;
            const row = this.mesh(board, this.track(new this.THREE.PlaneGeometry(24.25, top ? 1.40 : 1.07)), material, 0, [.51, -.81, -1.99][index], .29);
            row.visible = false;
            this.rows.push(row);
        });
    }
    rampHeight(top, z) {
        return lerp(top, .12, clamp((z - 5.3) / 2.65, 0, 1));
    }
    performer(spec, origin, enterAt, cueAt, elevated, side) {
        const p = this.people.add(spec);
        const mark = { x: spec.x, y: spec.y, z: spec.z, heading: spec.facing ?? Math.PI };
        const performer = { person: p, origin, mark, enterAt, cueAt, elevated, exitSide: side };
        this.performers.push(performer);
        return performer;
    }
    makeHall(entry, index) {
        const x = RANK_X[index], top = RANK_Y[index], tint = RANK_COLOR[index];
        const side = index === 1 ? -1 : 1;
        const rankMaterial = this.basic(tint);
        this.box(this.stage, this.ink, x, (top - .07) / 2, -1.8, 10.1, top - .07, 14.2);
        this.box(this.stage, this.deck, x, top - .035, -1.8, 10.0, .07, 14.16);
        const rise = top - .12;
        const ramp = this.box(this.stage, this.deck, x, .12 + rise / 2 - .025, 6.59, 6.45, .08, Math.hypot(rise, 2.65));
        ramp.rotation.x = Math.atan2(rise, 2.65);
        this.box(this.stage, rankMaterial, x, top - .065, 5.31, 9.99, .038, .035);
        this.box(this.stage, rankMaterial, x + 4.86, top + .008, -1.75, .028, .018, 13.65);
        this.box(this.stage, rankMaterial, x - 4.86, top + .008, -1.75, .028, .018, 13.65);
        // Rear passage covers the last steps of each exit and is placed outside the car envelope.
        for (const edge of [-1, 1]) {
            const wing = x + edge * 3.85;
            this.box(this.stage, this.ink, wing, top + 1.13, -7.75, 2.82, 2.26, .26);
            this.box(this.stage, this.metal, wing, top + 2.25, -7.58, 2.94, .075, .10);
            for (const post of [-1, 1]) {
                this.box(this.stage, this.metal, wing + post * 1.37, top + 1.15, -7.58, .12, 2.3, .13);
                this.box(this.stage, rankMaterial, wing + post * 1.32, top + 1.20, -7.50, .028, 1.87, .026);
            }
        }
        const placard = this.textPanel(256, 72, (ctx, w, h) => {
            ctx.fillStyle = '#112131';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = RANK_CSS[index];
            ctx.font = '900 55px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(entry.position).padStart(2, '0'), w / 2, h / 2 + 2);
        });
        this.mesh(this.stage, this.track(new this.THREE.PlaneGeometry(1.54, .433)), placard, x, top + .019, 4.75).rotation.x = -Math.PI / 2;
        const sources = [];
        entry.model.traverse(node => sources.push(node));
        const car = entry.model.clone(true);
        car.visible = true;
        car.rotation.set(0, Math.PI, 0);
        const wheels = [];
        let nodeIndex = 0;
        car.traverse(object => {
            const source = sources[nodeIndex++];
            const item = object;
            // Object3D.clone serializes userData. Borrow the live material from its source mesh.
            const opaque = source.userData.urOriginalMaterial;
            if (item.isMesh && opaque) {
                item.material = opaque;
                item.renderOrder = 0;
                delete item.userData.urOriginalMaterial;
            }
            if (object.isLight)
                item.visible = false;
            if (object.name === 'podiumWheel')
                wheels.push(object);
        });
        this.scene.add(car);
        const door = new this.THREE.Group();
        const painted = this.material(entry.color, .38, .34);
        const doorShell = this.box(door, painted, 0, -.13, -.55, .11, .43, 1.09);
        doorShell.rotation.z = .07 * side;
        this.box(door, this.ink, 0, .17, -.55, .067, .075, 1.1);
        this.box(door, this.metal, side * .066, -.065, -.82, .022, .046, .15);
        door.visible = false;
        this.scene.add(door);
        const bounds = new this.THREE.Box3().setFromObject(car).getSize(this.target);
        const shadow = this.mesh(this.scene, this.track(new this.THREE.PlaneGeometry(bounds.x * 1.55, bounds.z * 1.20)), this.shadowMaterial, x, top + .014, 0);
        shadow.rotation.x = -Math.PI / 2;
        const offset = Math.max(1.26, bounds.x * .5);
        const firstX = x + side * (offset + .20);
        const markX = x + side * 1.48;
        const driverGesture = index === 0 ? 'bottle' : index === 1 ? 'highFive' : 'trophy';
        const driver = this.performer({ x: markX, y: top, z: 3.36, color: entry.color, role: 'driver', gesture: driverGesture, seed: 3 + index * 9, facing: facing(-side * .74, 1) }, { x: firstX, y: top, z: .22, heading: facing(side, .2) }, 2.3 + .25 * index, [4.6, 11.4, 21.4][index], true, side);
        door.position.set(x + side * (offset - .05), top + 1.07, .75);
        const gestures = [
            ['bottle', 'point', 'clap', 'wave'], ['highFive', 'clap', 'cheer', 'wave'], ['present', 'clap', 'cheer', 'wave'],
        ];
        const team = gestures[index].map((gesture, member) => {
            const dx = [side * (index === 0 ? 3.0 : 2.42), -side * 2.65, side * 4.05, -side * 4.12][member];
            const z = [index === 0 ? 3.62 : 3.05, 3.45, 2.45, 4.48][member];
            return this.performer({ x: x + dx, y: top, z, color: member === 0 && index === 2 ? 0x5b8498 : entry.color, role: 'crew', gesture, seed: 10 + index * 11 + member, facing: facing(markX - x - dx, 1.5) }, { x: x + dx * 1.10, y: top, z: z + .52, heading: facing(-dx, -.5) }, [3.4, 8.9, 16][index] + .19 * member, [4.8, 11.6, 19.6][index] + .23 * member, true, side);
        });
        return { rank: entry.position, x, top, tint, car, shadow, wheels, door, driver, team };
    }
    makeSpectators() {
        const palette = [0x4a899c, 0xad614f, 0x657690, 0x5d8890, 0x9c814e, 0x566b95, 0x9a6975, 0x667d68];
        const gestures = ['clap', 'wave', 'cheer', 'clap', 'point', 'wave'];
        for (const side of [-1, 1]) {
            for (let row = 0; row < 3; row++)
                for (let col = 0; col < 6; col++) {
                    const seed = 11 + row * 14 + col + (side + 1) * 20;
                    const x = side * (18.3 + col * 1.43 + row * .13);
                    const y = .28 + row * .34;
                    const z = 2.3 - row * 2.05 + .22 * hash(seed);
                    const heading = facing(-side, -.15);
                    this.performer({ x, y, z, facing: heading, role: 'guest', color: palette[seed % palette.length],
                        gesture: gestures[(row * 5 + col * 2 + (side === 1 ? row + 1 : 0)) % gestures.length], seed }, { x, y, z, heading }, 0, 1.2 + 6.5 * hash(seed * 2), false, side);
                }
            const x = side * 13.8;
            this.performer({ x, y: .12, z: -6.85, facing: Math.PI, role: 'marshal', color: 0xc98443, gesture: 'point', seed: 94 + side }, { x, y: .12, z: -6.85, heading: Math.PI }, 0, 34.4, false, side);
            const launcher = new this.THREE.Group();
            const tube = this.mesh(launcher, this.track(new this.THREE.CylinderGeometry(.052, .058, .45, 8)), this.ink, 0, .22, 0);
            this.mesh(launcher, this.track(new this.THREE.CylinderGeometry(.056, .056, .042, 8)), this.warm, 0, tube.position.y + .18, 0);
            this.scene.add(launcher);
            this.launchers.push(launcher);
        }
    }
    makeBottle() {
        const bottle = new this.THREE.Group();
        const profile = [[0, 0], [.089, 0], [.100, .032], [.097, .27], [.077, .32], [.038, .392], [.038, .493], [.048, .510], [.047, .541], [0, .541]];
        this.mesh(bottle, this.track(new this.THREE.LatheGeometry(profile.map(([x, y]) => new this.THREE.Vector2(x, y)), 12)), this.bottleGreen, 0, 0, 0);
        this.mesh(bottle, this.track(new this.THREE.CylinderGeometry(.097, .098, .116, 12)), this.bottleFoil, 0, .185, 0);
        this.mesh(bottle, this.track(new this.THREE.CylinderGeometry(.04, .04, .106, 12)), this.bottleFoil, 0, .461, 0);
        return bottle;
    }
    makeTrophy() {
        const trophy = new this.THREE.Group();
        const gold = this.material(0xe7b862, .58, .27);
        const inside = this.material(0x9d7443, .37, .34);
        const profile = [[.013, .13], [.05, .15], [.10, .21], [.14, .31], [.142, .335], [.127, .335], [.124, .31], [.084, .242], [.025, .19], [0, .19]];
        this.mesh(trophy, this.track(new this.THREE.LatheGeometry(profile.map(([x, y]) => new this.THREE.Vector2(x, y)), 18)), gold, 0, 0, 0);
        this.mesh(trophy, this.track(new this.THREE.CylinderGeometry(.036, .058, .13, 12)), inside, 0, .092, 0);
        this.mesh(trophy, this.track(new this.THREE.CylinderGeometry(.096, .105, .037, 12)), gold, 0, .025, 0);
        const handle = this.track(new this.THREE.TorusGeometry(.084, .012, 5, 10));
        for (const side of [-1, 1])
            this.mesh(trophy, handle, gold, side * .14, .235, 0).scale.y = .76;
        return trophy;
    }
    makeAftermath() {
        const color = this.track(new this.THREE.MeshStandardMaterial({ roughness: .65, side: this.THREE.DoubleSide }));
        const geo = this.track(new this.THREE.PlaneGeometry(1, 1));
        const confetti = this.track(new this.THREE.InstancedMesh(geo, color, 174));
        const fragment = new this.THREE.Object3D();
        const paper = [0xd8ba6d, 0x479ac0, 0xb6cde8, 0xc66b7f, 0x7f97a2];
        for (let i = 0; i < confetti.count; i++) {
            const rank = i % 3;
            const x = RANK_X[rank] + (hash(i * 5) - .5) * 9;
            const z = 2.6 + hash(i * 9 + 6) * 5.15;
            const y = Math.max(.12, this.rampHeight(RANK_Y[rank], z));
            fragment.position.set(x, y + .016, z);
            fragment.rotation.set(-Math.PI / 2, .03 * (i % 3), i * 2.41);
            fragment.scale.set(.046 + hash(i * 3) * .102, .032 + hash(i) * .069, 1);
            fragment.updateMatrix();
            confetti.setMatrixAt(i, fragment.matrix);
            confetti.setColorAt(i, this.pointTint.setHex(paper[i % paper.length]));
        }
        this.quietProps.add(confetti);
        for (const [x, y, z, fallen] of [[.72, 1.08, 3.48, 1], [-2.28, 1.08, 4.36, 0], [-10.4, .68, 4.62, 1]]) {
            const bottle = this.makeBottle();
            bottle.position.set(x, y + (fallen ? .104 : 0), z);
            if (fallen)
                bottle.rotation.set(.12, .6, Math.PI / 2 - .06);
            this.quietProps.add(bottle);
        }
        const liquid = this.mesh(this.quietProps, this.track(new this.THREE.SphereGeometry(1, 16, 7)), this.spill, 1.27, 1.084, 3.63);
        liquid.scale.set(.62, .009, .24);
        liquid.rotation.y = .36;
        const droplets = this.track(new this.THREE.SphereGeometry(1, 10, 6));
        for (const [x, z, size] of [[1.79, 3.7, .11], [1.91, 3.55, .074], [1.54, 3.97, .071], [.84, 3.77, .063]]) {
            this.mesh(this.quietProps, droplets, this.spill, x, 1.085, z).scale.set(size, .006, size * .55);
        }
        const glass = this.track(new this.THREE.MeshPhysicalMaterial({ color: 0xcce3e9, roughness: .12, metalness: .08, transparent: true, opacity: .43, depthWrite: false }));
        const glassProfile = [[0, 0], [.064, 0], [.065, .015], [.021, .025], [.016, .135], [.059, .17], [.065, .275], [.059, .275], [.052, .177], [.019, .157], [0, .155]];
        const glassGeo = this.track(new this.THREE.LatheGeometry(glassProfile.map(([x, y]) => new this.THREE.Vector2(x, y)), 12));
        this.mesh(this.quietProps, glassGeo, glass, -1.86, 1.086, 4.36);
        this.mesh(this.quietProps, glassGeo, glass, -1.65, 1.086, 4.46);
        this.quietProps.visible = false;
    }
    makeParticles() {
        const geometry = this.track(new this.THREE.BufferGeometry());
        for (const [name, data, size] of [
            ['position', this.positionData, 3], ['tint', this.colorData, 3], ['alpha', this.alphaData, 1],
        ])
            geometry.setAttribute(name, new this.THREE.BufferAttribute(data, size).setUsage(this.THREE.DynamicDrawUsage));
        const material = this.track(new this.THREE.ShaderMaterial({
            transparent: true, depthWrite: false, blending: this.THREE.AdditiveBlending,
            vertexShader: `
        attribute vec3 tint;
        attribute float alpha;
        varying vec3 vTint;
        varying float vAlpha;
        void main() {
          vec4 cameraPoint = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * cameraPoint;
          gl_PointSize = clamp(103.0 / -cameraPoint.z, 1.25, 6.0);
          vTint = tint;
          vAlpha = alpha;
        }`,
            fragmentShader: `
        varying vec3 vTint;
        varying float vAlpha;
        void main() {
          float radius = length(gl_PointCoord - vec2(.5));
          gl_FragColor = vec4(vTint, vAlpha * (1.0 - smoothstep(.08, .5, radius)));
          #include <colorspace_fragment>
        }`,
        }));
        const points = new this.THREE.Points(geometry, material);
        points.frustumCulled = false;
        return points;
    }
    point(x, y, z, color, alpha) {
        if (this.pointCount >= POINT_POOL || alpha <= 0)
            return;
        const index = this.pointCount++;
        const offset = index * 3;
        this.positionData[offset] = x;
        this.positionData[offset + 1] = y;
        this.positionData[offset + 2] = z;
        this.pointTint.setHex(color).toArray(this.colorData, offset);
        this.alphaData[index] = alpha;
    }
    updateEffects() {
        this.pointCount = 0;
        const time = this.elapsed;
        const until = this.state === 'show' ? time : this.exitAt;
        const champagne = this.state === 'show' || this.state === 'exit';
        if (champagne) {
            for (const [index, bottle] of this.bottles.entries()) {
                const origin = this.state === 'show' ? bottle.position : this.sprayOrigins[index];
                const intervals = index === 0 ? [[SPRAY_FIRST, 12.15], [27.4, 32.3], [49.9, 55.6]] : [[7.0, 11.8], [28.4, 33], [50.7, 55.1]];
                for (let i = 0; i < 114; i++) {
                    const life = .63 + hash(i * 29) * .7;
                    const last = Math.floor((time - i * .0275 - index * .33) / 1.36);
                    const birth = last * 1.36 + i * .0275 + index * .33;
                    const age = time - birth;
                    if (age > life || birth > until || !intervals.some(([from, to]) => birth >= from && birth < to))
                        continue;
                    const velocity = 3.7 + hash(i * 13) * 4.4;
                    const angle = i * 2.399;
                    const cone = .55 + 1.9 * hash(i * 3);
                    const x = origin.x + (index === 0 ? -.85 : .77) * (age * velocity + .52) + Math.cos(angle) * cone * age;
                    const y = origin.y + .39 + age * velocity * .81 - 4.25 * age * age;
                    const z = origin.z + .51 * age * velocity + Math.sin(angle) * cone * age;
                    if (y > this.halls[0].top + .04)
                        this.point(x, y, z, i % 7 ? 0xffe0a3 : 0xffffff, .84 * (1 - age / life));
                }
            }
            for (const effect of FIREWORKS) {
                const age = time - effect.at;
                if (age < 0 || age > 2.25 || effect.at > until)
                    continue;
                const height = 12.85;
                if (age < .64) {
                    const origin = this.launchers[effect.side === -1 ? 0 : 1].position;
                    for (let i = 0; i < 14; i++) {
                        const trail = Math.max(0, age - .012 * i) / .64;
                        this.point(lerp(origin.x, effect.x, trail), lerp(origin.y + .45, height, trail), lerp(origin.z, effect.z, trail), effect.color, .93 - i / 18);
                    }
                    continue;
                }
                const blast = age - .64;
                for (let i = 0; i < 84; i++) {
                    const step = 1 - 2 * (i + .5) / 84;
                    const phi = i * 2.399;
                    const r = Math.sqrt(1 - step * step);
                    const distance = (2.1 + hash(i * 16) * 2.9) * (1 - Math.exp(-blast * 1.75));
                    const x = effect.x + Math.cos(phi) * r * distance;
                    const y = height + step * distance - 1.35 * blast * blast;
                    const z = effect.z + Math.sin(phi) * r * distance;
                    const intersectsText = x > -12.7 && x < 12.7 && y < 10.55 && y > 4.5;
                    if (!intersectsText)
                        this.point(x, y, z, effect.color, (1 - blast / 1.62) * (.69 + .25 * Math.sin(i + blast * 20)));
                }
            }
        }
        if (this.state === 'aftermath') {
            for (let i = 0; i < 35; i++) {
                const haze = hash(i);
                this.point((hash(i * 7) - .5) * 26 + this.phaseTime * .18, 2.1 + 2.3 * haze + this.phaseTime * .35, -5.5 - hash(i * 27) * 6, 0x98adb0, .27 * (1 - this.phaseTime / PODIUM_AFTERGLOW_DURATION) * haze);
            }
        }
        this.particles.geometry.setDrawRange(0, this.pointCount);
        for (const name of ['position', 'tint', 'alpha'])
            this.particles.geometry.getAttribute(name).needsUpdate = true;
    }
    setWalk(p, x, y, z, heading, amount, distance) {
        p.x = x;
        p.y = y;
        p.z = z;
        p.heading = heading;
        p.walk = amount;
        p.stride = distance * 6.5 + p.seed;
        p.lookX = x - Math.sin(heading) * 3;
        p.lookY = y + 1.7;
        p.lookZ = z - Math.cos(heading) * 3;
    }
    performersAt(time) {
        const lookUp = scale01(time, 32.8, 37.5) * (1 - scale01(time, 46, 50));
        const cheer = scale01(time, 27, 30) * .23;
        for (const actor of this.performers) {
            const { person: p, mark, origin, enterAt, cueAt } = actor;
            p.rightTarget = undefined;
            const driver = p.role === 'driver';
            p.visible = !driver || time >= enterAt;
            if (!p.visible)
                continue;
            const progress = scale01(time, enterAt, enterAt + (driver ? 2.8 : 1.8));
            const dx = mark.x - origin.x;
            const dz = mark.z - origin.z;
            const walkHeading = dx || dz ? facing(dx, dz) : mark.heading;
            const walk = smoothStep01(progress / .16) * smoothStep01((1 - progress) / .24);
            let x = lerp(origin.x, mark.x, progress);
            let z = lerp(origin.z, mark.z, progress);
            if (p.role === 'marshal') {
                const clear = scale01(time, 41.5, 45.8);
                x += actor.exitSide * 2.85 * clear;
                z += clear * .22;
                this.setWalk(p, x, mark.y, z, turnToward(mark.heading, facing(actor.exitSide, .2), scale01(time, 41, 42.2)), scale01(time, 41.5, 42.1) * (1 - scale01(time, 45.1, 45.8)), clear * 2.85);
            }
            else {
                const path = dx || dz ? turnToward(walkHeading, mark.heading, scale01(progress, .58, 1)) : mark.heading;
                this.setWalk(p, x, mark.y, z, path, walk, Math.hypot(dx, dz) * progress);
            }
            const variation = .48 + .22 * Math.sin(time * .83 + p.seed);
            p.cue = scale01(time, cueAt, cueAt + .9) * clamp(variation + cheer, 0, .98);
            if (p.gesture === 'bottle' || p.gesture === 'trophy')
                p.cue = Math.max(p.cue, scale01(time, cueAt, cueAt + 1.1) * .86);
            const watcher = p.seed % 5 !== 0;
            const fireworks = scale01(time, 49.9, 51.6) * (1 - scale01(time, 55.8, 58.7));
            const peak = watcher ? Math.max(lookUp * (.50 + hash(p.seed) * .50), fireworks * (p.seed % 3 ? .83 : .30)) : .15 * lookUp;
            const lookX = p.role === 'guest' ? (fireworks > .3 ? actor.exitSide * 15 : actor.exitSide * 3.5) : x * .62;
            p.lookX = lerp(p.lookX + 1.05 * Math.sin(time * .47 + p.seed) * (1 - p.walk), lookX, peak);
            p.lookY = lerp(p.lookY, fireworks > .3 ? 12.3 : 10.2, peak);
            p.lookZ = lerp(p.lookZ, BOARD_Z, peak);
        }
        const second = this.halls[1], third = this.halls[2];
        this.pairHands(second.driver.person, second.team[0].person, time, 12.85, 1.70, 2.65, this.handoffs[0], .9);
        this.pairHands(second.driver.person, second.team[0].person, time, 18.45, 1.74, 2.8, this.handoffs[0], .7);
        this.pairHands(third.driver.person, third.team[0].person, time, 21.7, 1.31, 3.23, this.handoffs[1], 1.6);
    }
    pairHands(first, second, time, at, y, z, target, duration) {
        const raise = scale01(time, at - .9, at);
        const lower = 1 - scale01(time, at + duration * .35, at + duration);
        const meet = raise * lower;
        if (meet <= 0)
            return;
        const middle = (first.x + second.x) * .5;
        // Each hand pauses on its own side for the wind-up, joining at the sync point.
        for (const [index, p] of [first, second].entries()) {
            const hand = index === 0 ? target : this.handoffs[2];
            hand.set(lerp(p.x + Math.sign(middle - p.x) * .29, middle, meet), p.y + lerp(1.07, y, meet), lerp(p.z - .18, z, meet));
            p.rightTarget = hand;
            p.heading = turnToward(p.heading, facing(middle - p.x, z - p.z), meet);
        }
    }
    exitPerformers(time) {
        for (const actor of this.performers) {
            const { person: p, exit, elevated, exitSide: side } = actor;
            if (!exit)
                continue;
            p.rightTarget = undefined;
            const step = scale01(time, 0, .3) * (1 - scale01(time, 4.52, PODIUM_EXIT_DURATION));
            if (elevated) {
                const hall = this.halls.find(candidate => Math.abs(candidate.x - actor.mark.x) < 5);
                if (!hall)
                    continue;
                const wingSide = Math.sign(actor.mark.x - hall.x) || side;
                const position = (p.seed % 4) * .32 - .48;
                const aisleX = hall.x + wingSide * (3.66 + position);
                const entry = scale01(time, 0, 1.24);
                const departure = scale01(time, .68 + .07 * (p.seed % 4), PODIUM_EXIT_DURATION);
                const x = lerp(exit.x, aisleX, entry);
                const z = lerp(exit.z, -9.24 + position * .25, departure);
                const heading = turnToward(exit.heading, facing((aisleX - exit.x) * (1 - entry), -.4 - 2 * departure), scale01(time, 0, .74));
                this.setWalk(p, x, exit.y, z, heading, step, Math.hypot(x - exit.x, z - exit.z));
            }
            else {
                const leave = scale01(time, .18, PODIUM_EXIT_DURATION);
                const walk = leave * (p.role === 'marshal' ? 19.5 : 17.4);
                const x = exit.x + side * walk;
                this.setWalk(p, x, exit.y, exit.z - .8 * leave, turnToward(exit.heading, facing(side, -.12), scale01(time, 0, .78)), step, walk);
            }
            p.cue = (1 - step) * (1 - scale01(time, 0, .47)) * .4;
            p.visible = time < PODIUM_EXIT_DURATION;
        }
    }
    updateProps() {
        const time = this.elapsed;
        const show = this.state === 'show';
        for (const [index, hall] of this.halls.entries()) {
            const shift = scale01(time, 0, 2.15 - index * .11);
            const travel = lerp(-4.35, .18, shift);
            hall.car.position.set(hall.x, hall.top, travel);
            hall.shadow.position.z = travel;
            for (const wheel of hall.wheels)
                wheel.rotation.x = -(travel + 4.35) / .47;
            const open = scale01(time, hall.driver.enterAt - .29, hall.driver.enterAt + .36) *
                (1 - scale01(time, hall.driver.enterAt + 1, hall.driver.enterAt + 1.85));
            hall.door.visible = show && open > .02;
            hall.door.rotation.y = open * (index === 1 ? .91 : -.91);
        }
        const winner = this.halls[0];
        for (const [index, bottle] of this.bottles.entries()) {
            const position = index === 0 ? winner.driver.person.rightHand : winner.team[0].person.rightHand;
            if (show) {
                bottle.position.copy(position);
                bottle.position.y -= .139;
                this.sprayDirection.set(index === 0 ? -.60 : .54, .98 + .14 * Math.sin(time * 3.1), .33 + .08 * Math.cos(time * 2.8)).normalize();
                this.aim.set(0, 1, 0);
                bottle.quaternion.setFromUnitVectors(this.aim, this.sprayDirection);
                bottle.scale.setScalar(scale01(time, 4.45 + index * .36, 5.0 + index * .36));
            }
            bottle.visible = (show ? time : this.exitAt) >= 4.45 + index * .36 && (show || this.state === 'exit');
            if (this.state === 'exit') {
                bottle.position.copy(position);
                bottle.position.y -= .14;
            }
        }
        const third = this.halls[2];
        const storyTime = show ? time : this.exitAt;
        const holder = storyTime < 22.0 ? third.team[0].person : third.driver.person;
        this.trophy.visible = storyTime >= 18.7 && (show || this.state === 'exit');
        this.trophy.position.copy(holder.rightHand);
        this.trophy.position.y -= .08;
        this.trophy.rotation.y = holder.heading;
        this.trophy.scale.setScalar(scale01(storyTime, 18.7, 19.4));
        if (show) {
            this.launchers.forEach((launcher, index) => {
                const side = index === 0 ? -1 : 1;
                const marshal = this.performers.find(actor => actor.person.role === 'marshal' && actor.exitSide === side)?.person;
                if (marshal)
                    launcher.position.copy(marshal.rightHand);
                launcher.rotation.z = side * .16;
                launcher.visible = time >= 48.2 && time < 57.2;
            });
        }
        else
            for (const launcher of this.launchers)
                launcher.visible = false;
    }
    updateBoard() {
        const show = this.state === 'show';
        this.boardProgress = show ? scale01(this.elapsed, 35.1, 43.0) :
            lerp(scale01(this.exitAt, 35.1, 43.0), 1, scale01(this.elapsed - this.exitAt, .22, 3.55));
        this.board.position.set(0, lerp(17.8, BOARD_Y, this.boardProgress), BOARD_Z);
        this.board.visible = this.boardProgress > .015;
        this.rows.forEach((row, index) => {
            const start = 43.05 + index * 1.55;
            const normal = scale01(this.elapsed, start, start + .54);
            const skipped = scale01(this.elapsed - this.exitAt, 3.05 + index * .30, 3.51 + index * .30);
            row.material.opacity = show ? normal : Math.max(scale01(this.exitAt, start, start + .54), skipped);
            row.visible = row.material.opacity > 0;
        });
    }
    shot(x, y, z, ax, ay, az) {
        // Pull back in narrower windows to keep both flanking podiums in view.
        const vertical = Math.tan(this.THREE.MathUtils.degToRad(this.camera.fov / 2));
        const widthDistance = 17.4 / (vertical * this.camera.aspect);
        const narrow = Math.max(0, widthDistance - 31);
        this.camera.position.set(x, y + Math.min(21, narrow * .20), z + narrow);
        this.aim.set(ax, ay, az);
    }
    updateCamera() {
        const t = this.elapsed;
        if (this.state === 'show') {
            let index = CAMERA_SHOTS.findIndex((shot) => shot[0] >= t);
            if (index < 1)
                index = 1;
            const previous = CAMERA_SHOTS[index - 1];
            const next = CAMERA_SHOTS[index];
            const blend = scale01(t, previous[0], next[0]);
            this.shot(lerp(previous[1], next[1], blend), lerp(previous[2], next[2], blend), lerp(previous[3], next[3], blend), lerp(previous[4], next[4], blend), lerp(previous[5], next[5], blend), lerp(previous[6], next[6], blend));
        }
        else {
            const after = this.state === 'aftermath' ? this.phaseTime : 0;
            const progress = this.state === 'exit' ? scale01(this.phaseTime, 0, PODIUM_EXIT_DURATION) : 1;
            this.shot(lerp(2.7, .42, scale01(after, 0, 4.5)), 7.9, lerp(35.4, 33.7, scale01(after, 0, 4.5)), 0, 4.85, -1.52);
            // Interpolate from the current world-space view so a skip during any shot preserves framing.
            this.camera.position.lerp(this.exitEye, 1 - progress);
            this.aim.lerp(this.exitAim, 1 - progress);
        }
        this.camera.lookAt(this.aim);
    }
    get phase() { return this.state; }
    get skipAvailable() { return podiumSkipAvailable(this.state, this.elapsed); }
    skip() {
        if (!this.skipAvailable)
            return false;
        this.exitAt = this.elapsed;
        this.phaseTime = 0;
        this.exitEye.copy(this.camera.position);
        this.exitAim.copy(this.aim);
        this.bottles.forEach((bottle, index) => this.sprayOrigins[index].copy(bottle.position));
        for (const actor of this.performers) {
            const { x, y, z, heading } = actor.person;
            actor.exit = { x, y, z, heading };
        }
        this.state = 'exit';
        return true;
    }
    resize(aspect) {
        this.camera.aspect = aspect;
        this.camera.fov = aspect < 1 ? 52 : 37;
        this.camera.updateProjectionMatrix();
    }
    update(deltaSeconds) {
        if (this.completed || !Number.isFinite(deltaSeconds) || deltaSeconds < 0)
            return;
        this.elapsed += deltaSeconds;
        this.phaseTime += deltaSeconds;
        if (this.state === 'show' && this.elapsed >= PODIUM_DURATION) {
            this.finishOnce();
            return;
        }
        if (this.state === 'exit' && this.phaseTime >= PODIUM_EXIT_DURATION) {
            this.state = 'aftermath';
            this.phaseTime -= PODIUM_EXIT_DURATION;
            for (const actor of this.performers)
                actor.person.visible = false;
            this.people.update(this.elapsed);
        }
        if (this.state === 'aftermath' && this.phaseTime >= PODIUM_AFTERGLOW_DURATION) {
            this.finishOnce();
            return;
        }
        if (this.state === 'show')
            this.performersAt(this.elapsed);
        else if (this.state === 'exit')
            this.exitPerformers(this.phaseTime);
        if (this.state !== 'aftermath')
            this.people.update(this.elapsed);
        this.updateProps();
        this.updateBoard();
        this.updateEffects();
        const cooling = this.state === 'show' ? 0 : scale01(this.elapsed - this.exitAt, 1.3, PODIUM_EXIT_DURATION);
        this.ambient.intensity = lerp(2.75, 1.65, cooling);
        this.lamps[0].intensity = lerp(3.15, 1.9, cooling);
        this.lamps[1].intensity = lerp(1.75, 1.05, cooling);
        this.lamps[2].intensity = lerp(1.1, .55, cooling);
        this.quietProps.visible = this.state === 'aftermath' || this.state === 'exit' && this.phaseTime > 2.7;
        this.updateCamera();
    }
    finishOnce() {
        if (this.completed)
            return;
        this.completed = true;
        this.state = 'complete';
        this.finish();
    }
    diagnostics() {
        return {
            phase: this.state, time: this.elapsed, phaseTime: this.phaseTime, skipAvailable: this.skipAvailable,
            results: this.results, board: this.boardProgress, rows: this.rows.map(row => row.material.opacity),
            people: this.performers.filter(actor => actor.person.visible).length,
            particles: this.pointCount, aftermath: this.quietProps.visible,
        };
    }
    dispose() {
        this.people.dispose();
        for (const resource of this.resources)
            resource.dispose();
        this.resources.clear();
        this.scene.clear();
    }
}
//# sourceMappingURL=GrandPrixPodium.js.map