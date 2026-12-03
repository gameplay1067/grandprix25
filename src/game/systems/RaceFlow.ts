/**
 * GRANDPRIX 26 — 2.2.5 AI Grand Prix race flow (pure logic, no THREE / DOM).
 *
 *  - Track-change notices: when the "next track" notice is due and how long notices stay up.
 *  - Skip button rule: player finished + 10 s waited + at least one AI still racing + not finalised.
 *  - Final classification: finishers keep their finish-time order (never re-ranked), everyone
 *    else is ordered by real race progress (track/checkpoint index, then course distance).
 *  - Parc-fermé slots: one unique, numbered slot per finishing position (1..26) past the line.
 *  - Parking motion: frame-rate independent speed law used to bring every car to its slot.
 *
 * Everything here is deterministic so it can be unit tested in Node (scripts/qa-typescript-migration.mjs).
 */

/** Seconds after the player crosses the finish line before Skip may appear. */
export const GP_SKIP_DELAY_S = 10;
/** Safety net kept from earlier versions: classify automatically after this long. */
export const GP_AUTO_FINALIZE_S = 30;
/** The "next track" notice starts this many metres before the checkpoint. */
export const TRACK_NOTICE_LEAD_M = 620;
/** Notice display times (seconds). */
export const TRACK_NOTICE_AHEAD_S = 4.6;
export const TRACK_NOTICE_CHANGED_S = 3.8;

/** Parc fermé: slot 1 is the furthest from the line, slot 26 the closest. */
export const PARC_FRONT_M = 900;
export const PARC_SPACING_M = 12;
export const PARC_LANE_M = 4.2;
/** Normal braking used to come to rest at the slot (m/s²). */
export const PARC_BRAKE = 9.5;
/** Hard braking cap used only when following another car (m/s²). */
export const PARC_BRAKE_MAX = 22;
export const PARC_ACCEL = 7;
/** A car is considered parked within these tolerances. */
export const PARC_POS_TOL_M = .35;
export const PARC_LANE_TOL_M = .12;

export type TrackNoticePhase = 'none' | 'ahead';

/** "ahead" once the player is within TRACK_NOTICE_LEAD_M of the checkpoint of a non-final track. */
export function trackNoticePhase(progress: number, triggerDistance: number, isFinalTrack: boolean, lead = TRACK_NOTICE_LEAD_M): TrackNoticePhase {
  if (isFinalTrack || !Number.isFinite(progress) || !Number.isFinite(triggerDistance)) return 'none';
  return progress >= triggerDistance - lead && progress < triggerDistance ? 'ahead' : 'none';
}

export interface SkipState {
  readonly playerFinished: boolean;
  readonly waitSeconds: number;
  readonly unfinishedAi: number;
  readonly finalized: boolean;
}

/** All three conditions from the spec, plus "not already classified". */
export function skipButtonVisible(state: SkipState, delay = GP_SKIP_DELAY_S): boolean {
  return !!state.playerFinished && !state.finalized && state.unfinishedAi > 0 && Number.isFinite(state.waitSeconds) && state.waitSeconds >= delay;
}

export interface RaceProgressEntry {
  readonly id: string;
  readonly isPlayer: boolean;
  readonly name: string;
  readonly finished: boolean;
  readonly finishTime: number | null;
  /** Course distance from the shared race reference (all tracks, all checkpoints). */
  readonly courseDistance: number;
  /** Number of track-change checkpoints passed (0-based track index the car is on). */
  readonly trackIndex: number;
  readonly speed: number;
  readonly bestLapTime: number | null;
  /** Live order before classification, used only as a final tie-break. */
  readonly liveOrder: number;
}

export interface ClassifiedEntry extends RaceProgressEntry {
  readonly position: number;
  readonly status: 'finished' | 'classified';
}

/**
 * Final GP classification. Finishers are ordered by finish time and always rank ahead of
 * non-finishers; non-finishers are ordered by track index, then course distance, then live order, then id.
 * Throws on duplicate ids so a corrupted field can never be classified.
 */
export function classifyGrandPrix(entries: readonly RaceProgressEntry[]): readonly ClassifiedEntry[] {
  const ids = new Set<string>();
  for (const entry of entries) {
    if (ids.has(entry.id)) throw new Error(`Duplicate racer id ${entry.id}`);
    ids.add(entry.id);
  }
  const finite = (value: number | null | undefined, fallback: number): number => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);
  const sorted = [...entries].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.finished && b.finished) {
      const dt = finite(a.finishTime, Infinity) - finite(b.finishTime, Infinity);
      if (Math.abs(dt) > 1e-6) return dt;
      return a.liveOrder - b.liveOrder || a.id.localeCompare(b.id);
    }
    if (a.trackIndex !== b.trackIndex) return b.trackIndex - a.trackIndex;
    const dd = finite(b.courseDistance, -Infinity) - finite(a.courseDistance, -Infinity);
    if (Math.abs(dd) > 1e-6) return dd;
    return a.liveOrder - b.liveOrder || a.id.localeCompare(b.id);
  });
  return Object.freeze(sorted.map((entry, index) => Object.freeze({ ...entry, position: index + 1, status: entry.finished ? 'finished' as const : 'classified' as const })));
}

export interface ParcSlot {
  readonly position: number;
  /** Metres past the finish line along the road. */
  readonly along: number;
  /** Lateral offset from the road centre (negative = left). */
  readonly lane: number;
}

/** Staggered two-column parc fermé: odd positions left, even right, each 12 m behind the previous one.
 * 12 m is more than two car lengths plus the follow margin, so neighbours can still swap lanes. */
export function parcSlot(position: number, front = PARC_FRONT_M, spacing = PARC_SPACING_M, lane = PARC_LANE_M): ParcSlot {
  const p = Math.max(1, Math.floor(position));
  return Object.freeze({ position: p, along: front - (p - 1) * spacing, lane: p % 2 === 1 ? -lane : lane });
}

export function parcLayout(count: number): readonly ParcSlot[] {
  return Object.freeze(Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => parcSlot(i + 1)));
}

/** Target speed for bringing a car to rest `remaining` metres ahead (brake profile, capped). */
export function parcTargetSpeed(remaining: number, cap: number, brake = PARC_BRAKE): number {
  if (!(remaining > 0)) return 0;
  return Math.min(Math.max(0, cap), Math.sqrt(2 * brake * remaining));
}

/** Highest speed that still lets a car stop behind a car `gap` metres ahead moving at `leadSpeed`. */
export function followSpeedLimit(gap: number, leadSpeed: number, brake = PARC_BRAKE_MAX): number {
  const lead = Math.max(0, leadSpeed);
  if (!(gap > 0)) return Math.max(0, lead - 3);
  return Math.sqrt(lead * lead + 2 * brake * gap);
}

/** Moves `speed` toward `target` with separate accel/brake limits (frame-rate independent). */
export function approachSpeed(speed: number, target: number, dt: number, accel = PARC_ACCEL, brake = PARC_BRAKE_MAX): number {
  if (!(dt > 0)) return speed;
  const delta = target - speed;
  return delta >= 0 ? speed + Math.min(delta, accel * dt) : speed + Math.max(delta, -brake * dt);
}
