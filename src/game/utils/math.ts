export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
export function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

export function smoothStep01(value: number): number {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}
