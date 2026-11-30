export function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
export function lerp(from, to, amount) {
    return from + (to - from) * amount;
}
export function smoothStep01(value) {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
}
//# sourceMappingURL=math.js.map