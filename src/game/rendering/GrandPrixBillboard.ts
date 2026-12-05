import type * as Three from 'three';
import { formatGrandPrixTime } from '../systems/RaceFlow.js';
import type { GrandPrixResults } from '../systems/RaceFlow.js';

type ThreeApi = typeof Three;
export type ResultsTranslation = (key: string, values?: Record<string, string | number>) => string;

export const BILLBOARD_WIDTH = 40;
export const BILLBOARD_HEIGHT = 22;
export const BILLBOARD_BOTTOM = 4.3;
export const BILLBOARD_Z = -12.4;

const GUTTER = 33;
const TABLE_TOP = 202;
const ROW_HEIGHT = 36;
const INK = '#071426';
const WHITE = '#f5fbff';
const MUTED = '#a7c5d9';
const CYAN = '#58e4fc';
const COIN = '#ffdb8a';
const ROW_COLORS = [COIN, '#b9def8', '#ffad8c'];

const money = (coins: number) => coins.toLocaleString('en-US');
const font = (size: number, weight = 650, mono = false) =>
  `${weight} ${size}px ${mono ? 'ui-monospace, monospace' : 'system-ui, sans-serif'}`;

function boardLayout(courseCount: number, portrait: boolean) {
  const width = portrait ? 910 : 1440;
  const columns = portrait ? 1 : 2;
  const rowsPerColumn = 26 / columns;
  const splitsTop = TABLE_TOP + rowsPerColumn * ROW_HEIGHT + 48;
  const splitColumns = portrait ? 4 : 5;
  const rewardColumns = portrait ? 3 : 6;
  const paymentTop = splitsTop + 31 + Math.ceil(courseCount / splitColumns) * 37;
  const height = paymentTop + (portrait ? 211 : 151);
  return { width, height, columns, rowsPerColumn, splitsTop, splitColumns, rewardColumns, paymentTop };
}

function drawResults(ctx: CanvasRenderingContext2D, results: GrandPrixResults, t: ResultsTranslation, layout: ReturnType<typeof boardLayout>): void {
  const { width, height, columns, rowsPerColumn, splitsTop, splitColumns, rewardColumns, paymentTop } = layout;
  const portrait = columns === 1;
  const fill = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const label = (value: string, x: number, y: number, w: number, size: number, color = WHITE,
    align: CanvasTextAlign = 'left', weight = 650, mono = false) => {
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.font = font(size, weight, mono);
    ctx.fillText(value, x, y, w);
  };

  fill(INK, 0, 0, width, height);
  fill('#102840', 0, 0, width, 52);
  fill(CYAN, 0, 0, width, 5);
  label('GRANDPRIX 26', GUTTER, 30, 340, 36, WHITE, 'left', 900);
  label(t('finish.gpKicker', { count: results.splits.length }), width - GUTTER, 30, portrait ? 455 : 920, 31, '#c4e5f6', 'right', 720);

  fill('#132c42', GUTTER, 68, width - 2 * GUTTER, 100);
  fill(CYAN, GUTTER, 68, 5, 100);
  label(
    results.position === 1 ? t('finish.win') : results.position <= 3 ? t('billboard.podiumPlace', { position: results.position }) : t('finish.complete'),
    55, 106, portrait ? 375 : 470, 48, WHITE, 'left', 890,
  );
  label(t('finish.gpPosition', { position: results.position, gridSize: results.rows.length, difficulty: results.difficulty }),
    57, 145, portrait ? 410 : 615, 29, CYAN);
  label(formatGrandPrixTime(results.totalTime), width - 56, 106, portrait ? 385 : 640, 58, WHITE, 'right', 850, true);
  label(t('finish.gpTimeLabel', { count: results.splits.length }), width - 56, 148, portrait ? 370 : 580, 27, MUTED, 'right');

  const columnWidth = (width - 2 * GUTTER) / columns;
  label(t('finish.classification'), GUTTER + 3, 188, 740, 29, CYAN, 'left', 820);
  if (!portrait) fill('#365e75', width / 2 - 1, TABLE_TOP, 2, rowsPerColumn * ROW_HEIGHT);
  for (const row of results.rows) {
    const index = row.position - 1;
    const col = Math.floor(index / rowsPerColumn);
    const x = GUTTER + col * columnWidth + 3;
    const y = TABLE_TOP + (index % rowsPerColumn) * ROW_HEIGHT;
    const rank = ROW_COLORS[index] ?? (row.isPlayer ? CYAN : '#c1ddea');
    const bg = row.isPlayer ? '#19445a' : index === 0 ? '#3c301f' : index < 3 ? '#233748' : index % 2 ? '#0b1d2f' : '#102437';
    fill(bg, x, y + 1, columnWidth - 6, ROW_HEIGHT - 2);
    if (row.isPlayer || index < 3) fill(rank, x, y + 1, 4, ROW_HEIGHT - 2);
    const center = y + ROW_HEIGHT * .53;
    label(String(row.position).padStart(2, '0'), x + 12, center, 53, 30, rank, 'left', 860, true);
    label(row.isPlayer ? t('finish.you') : row.name, x + 76, center, portrait ? 231 : 182, 29, WHITE, 'left', row.isPlayer ? 850 : 690);
    const status = row.finished ? `${t('billboard.finish')} · ${formatGrandPrixTime(row.finishTime)}` :
      row.stage !== null && row.progress !== null ? t('billboard.dnfProgress', { stage: row.stage, progress: row.progress }) : t('billboard.dnf');
    label(status, x + (portrait ? 331 : 266), center, portrait ? 369 : 292, 28, row.finished ? '#d8f7f7' : MUTED);
    label(t('billboard.points', { points: row.points }), x + columnWidth - 18, center, 102, 26, row.points ? CYAN : MUTED, 'right', 700);
  }

  fill('#32829b', GUTTER, splitsTop - 17, width - 2 * GUTTER, 2);
  label(t('billboard.splits'), GUTTER + 3, splitsTop + 6, portrait ? 275 : 390, 29, CYAN, 'left', 800);
  label(t('finish.gpSummary', { time: formatGrandPrixTime(results.best), count: results.splits.length, difficulty: results.difficulty }),
    width - GUTTER, splitsTop + 6, portrait ? 533 : 915, 27, WHITE, 'right');
  const cellW = (width - 2 * GUTTER) / splitColumns;
  results.splits.forEach((time, index) => {
    const x = GUTTER + index % splitColumns * cellW;
    const y = splitsTop + 26 + Math.floor(index / splitColumns) * 37;
    const best = time !== null && time === results.best;
    fill(best ? '#165064' : '#132d44', x, y, cellW - 7, 33);
    label(`${t('finish.splitTrack')} ${index + 1}`, x + 9, y + 17, portrait ? 60 : 106, 24, best ? CYAN : MUTED);
    label(formatGrandPrixTime(time), x + cellW - 15, y + 17, portrait ? 119 : 144, 27, WHITE, 'right', 710, true);
  });

  const reward = results.reward;
  fill('#262a2a', GUTTER, paymentTop, width - 2 * GUTTER, height - paymentTop - 22);
  fill('#c89449', GUTTER, paymentTop, width - 2 * GUTTER, 3);
  label(reward.paid ? t('reward.gpPaid', { paid: money(reward.paid), reason: reward.reason }) : reward.reason,
    GUTTER + 16, paymentTop + 33, portrait ? 433 : 765, 33, COIN, 'left', 820);
  label(t('reward.balanceNext', { coins: money(results.balance), round: results.nextRound }),
    width - GUTTER - 16, paymentTop + 33, portrait ? 373 : 585, 28, WHITE, 'right', 730);
  const breakdown = [
    ['billboard.rewardPlacement', reward.placement], ['billboard.rewardTop10', reward.top10],
    ['billboard.rewardRound', reward.roundBonus], ['billboard.rewardCompletion', reward.completion],
    ['billboard.rewardStreak', reward.streak], ['billboard.rewardChampion', reward.champion],
  ] as const;
  const rewardW = (width - 2 * GUTTER - 32) / rewardColumns;
  breakdown.forEach(([key, coins], index) => {
    const x = GUTTER + 16 + (index % rewardColumns) * rewardW;
    const y = paymentTop + 58 + Math.floor(index / rewardColumns) * 65;
    fill('#353b3b', x, y, rewardW - 7, 59);
    const center = x + (rewardW - 7) / 2;
    label(t(key), center, y + 16, rewardW - 18, 24, MUTED, 'center');
    label(`+${money(coins)}`, center, y + 41, rewardW - 18, 28, COIN, 'center', 800, true);
  });
}

/** A single cached LED face. Reveal bands in the shader and leave the canvas unchanged after its first upload. */
export class GrandPrixBillboard {
  readonly face: Three.Mesh<Three.PlaneGeometry, Three.ShaderMaterial | Three.MeshBasicMaterial>;
  readonly width: number;
  readonly height: number;
  private readonly texture: Three.CanvasTexture;
  private readonly revealMaterial: Three.ShaderMaterial;
  private readonly steadyMaterial: Three.MeshBasicMaterial;
  private readonly rowCount: number;

  constructor(THREE: ThreeApi, results: GrandPrixResults, translate: ResultsTranslation, portrait: boolean) {
    const layout = boardLayout(results.splits.length, portrait);
    this.rowCount = results.rows.length;
    const { width, height, rowsPerColumn, splitsTop, paymentTop } = layout;
    this.width = portrait ? 31 : BILLBOARD_WIDTH;
    this.height = portrait ? this.width * height / width : BILLBOARD_HEIGHT;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Grand Prix results display requires a 2D drawing context');
    drawResults(ctx, results, translate, layout);
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.revealMaterial = new THREE.ShaderMaterial({
      toneMapped: false,
      uniforms: {
        panel: { value: this.texture }, ranked: { value: 0 }, splits: { value: 0 }, reward: { value: 0 },
        off: { value: new THREE.Color(INK) },
      },
      vertexShader: `
        varying vec2 panelUV;
        void main() {
          panelUV = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D panel;
        uniform float ranked;
        uniform float splits;
        uniform float reward;
        uniform vec3 off;
        varying vec2 panelUV;
        void main() {
          float y = (1.0 - panelUV.y) * ${height.toFixed(1)};
          float row = floor((y - ${TABLE_TOP.toFixed(1)}) / ${ROW_HEIGHT.toFixed(1)}) + 1.0;
          row += step(0.5, panelUV.x) * ${portrait ? "0.0" : rowsPerColumn.toFixed(1)};
          float level = 1.0;
          if (y >= ${paymentTop.toFixed(1)}) level = reward;
          else if (y >= ${(splitsTop - 17).toFixed(1)}) level = splits;
          else if (y >= ${TABLE_TOP.toFixed(1)} && y < ${(TABLE_TOP + rowsPerColumn * ROW_HEIGHT).toFixed(1)}) {
            level = clamp(ranked - row + 1.0, 0.0, 1.0);
          }
          gl_FragColor = vec4(mix(off, texture2D(panel, panelUV).rgb, level), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.steadyMaterial = new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false, fog: false });
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(BILLBOARD_WIDTH, BILLBOARD_HEIGHT), this.revealMaterial);
    this.face.position.z = .445;
  }

  reveal(rows: number, splits: number, reward: number): void {
    const material = rows >= this.rowCount && splits === 1 && reward === 1 ? this.steadyMaterial : this.revealMaterial;
    this.face.material = material;
    if (material === this.steadyMaterial) return;
    const { uniforms } = this.revealMaterial;
    uniforms.ranked.value = rows;
    uniforms.splits.value = splits;
    uniforms.reward.value = reward;
  }

  dispose(): void {
    this.face.geometry.dispose();
    this.revealMaterial.dispose();
    this.steadyMaterial.dispose();
    this.texture.dispose();
  }
}
