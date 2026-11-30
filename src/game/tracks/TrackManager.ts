import type { TrackDefinition } from '../types/TrackTypes.js';

/** Returns a bounded, duplicate-free route of track indexes. */
export function pickUniqueTrackIndices(
  trackCount: number,
  requestedCount: number,
  random: () => number = Math.random,
): number[] {
  if (!Number.isInteger(trackCount) || trackCount < 1) {
    throw new RangeError('trackCount must be a positive integer');
  }
  const count = Math.max(1, Math.min(trackCount, Math.round(requestedCount)));
  const pool = Array.from({ length: trackCount }, (_, index) => index);
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const sample = Math.max(0, Math.min(0.999999999, random()));
    const swapIndex = Math.floor(sample * (index + 1));
    [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
  }
  return pool.slice(0, count);
}

export function getTrackAt(tracks: readonly TrackDefinition[], index: number): TrackDefinition {
  const track = tracks[index];
  if (!track) throw new RangeError(`Track index ${index} is outside the track catalog`);
  return track;
}

export function clampTrackIndex(index: number, trackCount: number): number {
  if (trackCount < 1) throw new RangeError('trackCount must be positive');
  return Math.max(0, Math.min(trackCount - 1, Math.trunc(Number.isFinite(index) ? index : 0)));
}
