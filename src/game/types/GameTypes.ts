export type GameMode = 'timeattack' | 'grandprix';
export type GamePhase = 'menu' | 'garage' | 'countdown' | 'racing' | 'paused' | 'finished';
export type AIVehicleMode = 'normal' | 'ghost';
export interface RaceResult { readonly position: number; readonly finishTime: number; readonly finished: boolean; readonly bestLapTime: number | null; }
export interface PlayerProgress { readonly coins: number; readonly ownedVehicleIds: readonly string[]; readonly equippedVehicleId: string; }
export interface InputState { accelerate: boolean; brake: boolean; left: boolean; right: boolean; drift: boolean; nitro: boolean; }
