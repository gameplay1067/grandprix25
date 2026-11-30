import type { AIDifficultyConfig, AIDifficultyLevel } from '../types/AITypes.js';

export const DIFFICULTY: Readonly<Record<AIDifficultyLevel, AIDifficultyConfig>> ={easy:{speed:.992,aggression:.12,yieldDistance:34},normal:{speed:1.0225,aggression:.58,yieldDistance:0},hard:{speed:1.0245,aggression:.78,yieldDistance:0},expert:{speed:1.030,aggression:.95,yieldDistance:0}};

export function getAIDifficultyConfig(level: AIDifficultyLevel): AIDifficultyConfig {
  return DIFFICULTY[level] ?? DIFFICULTY.normal;
}
