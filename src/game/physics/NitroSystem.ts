export interface NitroState { readonly amount: number; readonly boostTimer: number; }

/** Applies time-based nitro consumption and boost-window decay without mutating the input. */
export function updateNitroConsumption(state: NitroState, enabled: boolean, drainPerSecond: number, deltaSeconds: number): NitroState {
  const amount = enabled ? Math.max(0, state.amount - Math.max(0, drainPerSecond) * deltaSeconds) : state.amount;
  const boostTimer = enabled ? Math.min(1.25, state.boostTimer + deltaSeconds) : Math.max(0, state.boostTimer - deltaSeconds * 1.4);
  return { amount, boostTimer };
}

/** Adds drift-earned nitro while preserving the game's 0..1 gauge bounds. */
export function chargeDriftNitro(current: number, chargeRate: number, quality: number, abilityMultiplier: number, deltaSeconds: number): number {
  const gain = Math.max(0, chargeRate) * Math.max(0, quality) * Math.max(0, abilityMultiplier) * Math.max(0, deltaSeconds);
  return Math.min(1, Math.max(0, current + gain));
}
