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
/** "ahead" once the player is within TRACK_NOTICE_LEAD_M of the checkpoint of a non-final track. */
export function trackNoticePhase(progress, triggerDistance, isFinalTrack, lead = TRACK_NOTICE_LEAD_M) {
    if (isFinalTrack || !Number.isFinite(progress) || !Number.isFinite(triggerDistance))
        return 'none';
    return progress >= triggerDistance - lead && progress < triggerDistance ? 'ahead' : 'none';
}
/** All three conditions from the spec, plus "not already classified". */
export function skipButtonVisible(state, delay = GP_SKIP_DELAY_S) {
    return !!state.playerFinished && !state.finalized && state.unfinishedAi > 0 && Number.isFinite(state.waitSeconds) && state.waitSeconds >= delay;
}
/**
 * Final GP classification. Finishers are ordered by finish time and always rank ahead of
 * non-finishers; non-finishers are ordered by track index, then course distance, then live order, then id.
 * Throws on duplicate ids so a corrupted field can never be classified.
 */
export function classifyGrandPrix(entries) {
    const ids = new Set();
    for (const entry of entries) {
        if (ids.has(entry.id))
            throw new Error(`Duplicate racer id ${entry.id}`);
        ids.add(entry.id);
    }
    const finite = (value, fallback) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);
    const sorted = [...entries].sort((a, b) => {
        if (a.finished !== b.finished)
            return a.finished ? -1 : 1;
        if (a.finished && b.finished) {
            const dt = finite(a.finishTime, Infinity) - finite(b.finishTime, Infinity);
            if (Math.abs(dt) > 1e-6)
                return dt;
            return a.liveOrder - b.liveOrder || a.id.localeCompare(b.id);
        }
        if (a.trackIndex !== b.trackIndex)
            return b.trackIndex - a.trackIndex;
        const dd = finite(b.courseDistance, -Infinity) - finite(a.courseDistance, -Infinity);
        if (Math.abs(dd) > 1e-6)
            return dd;
        return a.liveOrder - b.liveOrder || a.id.localeCompare(b.id);
    });
    return Object.freeze(sorted.map((entry, index) => Object.freeze({ ...entry, position: index + 1, status: entry.finished ? 'finished' : 'classified' })));
}
/** Staggered two-column parc fermé: odd positions left, even right, each 12 m behind the previous one.
 * 12 m is more than two car lengths plus the follow margin, so neighbours can still swap lanes. */
export function parcSlot(position, front = PARC_FRONT_M, spacing = PARC_SPACING_M, lane = PARC_LANE_M) {
    const p = Math.max(1, Math.floor(position));
    return Object.freeze({ position: p, along: front - (p - 1) * spacing, lane: p % 2 === 1 ? -lane : lane });
}
export function parcLayout(count) {
    return Object.freeze(Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => parcSlot(i + 1)));
}
/** Target speed for bringing a car to rest `remaining` metres ahead (brake profile, capped). */
export function parcTargetSpeed(remaining, cap, brake = PARC_BRAKE) {
    if (!(remaining > 0))
        return 0;
    return Math.min(Math.max(0, cap), Math.sqrt(2 * brake * remaining));
}
/** Highest speed that still lets a car stop behind a car `gap` metres ahead moving at `leadSpeed`. */
export function followSpeedLimit(gap, leadSpeed, brake = PARC_BRAKE_MAX) {
    const lead = Math.max(0, leadSpeed);
    if (!(gap > 0))
        return Math.max(0, lead - 3);
    return Math.sqrt(lead * lead + 2 * brake * gap);
}
/** Moves `speed` toward `target` with separate accel/brake limits (frame-rate independent). */
export function approachSpeed(speed, target, dt, accel = PARC_ACCEL, brake = PARC_BRAKE_MAX) {
    if (!(dt > 0))
        return speed;
    const delta = target - speed;
    return delta >= 0 ? speed + Math.min(delta, accel * dt) : speed + Math.max(delta, -brake * dt);
}
const validTime = (seconds) => typeof seconds === 'number' && Number.isFinite(seconds) && seconds >= 0;
/** Copy finalized classification and payment data before the podium or replay can mutate the race. */
export function snapshotGrandPrixResults(input) {
    const rows = Object.freeze(input.classification.map(entry => {
        const start = entry.trackIndex === 0 ? 0 : input.seams[entry.trackIndex - 1];
        const end = entry.trackIndex === input.courseCount - 1 ? input.courseEnd : input.seams[entry.trackIndex];
        const hasProgress = !entry.finished && Number.isFinite(entry.courseDistance) && Number.isFinite(start) && Number.isFinite(end) && end > start;
        return Object.freeze({
            id: entry.id, position: entry.position, name: entry.name, isPlayer: entry.isPlayer, finished: entry.finished,
            finishTime: entry.finished && validTime(entry.finishTime) ? entry.finishTime : null,
            stage: hasProgress ? entry.trackIndex + 1 : null,
            progress: hasProgress ? Math.floor(Math.max(0, Math.min(1, (entry.courseDistance - start) / (end - start))) * 100) : null,
            points: entry.finished ? input.points[entry.position - 1] ?? 0 : 0,
        });
    }));
    const player = rows.find(row => row.isPlayer);
    if (!player)
        throw new Error('Grand Prix classification has no player');
    const splits = Object.freeze(Array.from({ length: input.courseCount }, (_, index) => {
        const time = input.splits[index];
        return validTime(time) ? time : null;
    }));
    const recorded = splits.filter(validTime);
    return Object.freeze({
        rows, position: player.position, totalTime: player.finishTime, splits,
        best: recorded.length ? Math.min(...recorded) : null,
        difficulty: input.difficulty, reward: Object.freeze({ ...input.reward }),
        balance: input.balance, nextRound: input.nextRound,
    });
}
export function formatGrandPrixTime(seconds) {
    if (!validTime(seconds))
        return '—';
    const ms = Math.round(seconds * 1000);
    return `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}
//# sourceMappingURL=RaceFlow.js.map