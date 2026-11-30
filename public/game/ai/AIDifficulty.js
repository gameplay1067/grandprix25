export const DIFFICULTY = { easy: { speed: .992, aggression: .12, yieldDistance: 34 }, normal: { speed: 1.0225, aggression: .58, yieldDistance: 0 }, hard: { speed: 1.0245, aggression: .78, yieldDistance: 0 }, expert: { speed: 1.030, aggression: .95, yieldDistance: 0 } };
export function getAIDifficultyConfig(level) {
    return DIFFICULTY[level] ?? DIFFICULTY.normal;
}
//# sourceMappingURL=AIDifficulty.js.map