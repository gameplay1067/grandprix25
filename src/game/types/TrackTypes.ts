export type TrackStyle = 'balanced' | 'speed' | 'drift';
export type TrackThemeId =
  | 'city' | 'coast' | 'desert' | 'snow' | 'jungle' | 'volcano' | 'airport' | 'harbor'
  | 'forest' | 'industrial' | 'skyway' | 'countryside' | 'raincity' | 'glacier' | 'cliffs'
  | 'ruins' | 'desertnight' | 'resort' | 'highland' | 'expressway';

export interface TrackDefinition {
  readonly name: string; readonly kr: string; readonly environment: string; readonly theme: TrackThemeId;
  readonly type: TrackStyle; readonly typeLabel: string; readonly desc: string; readonly seed: number; readonly minutes: string;
}
export interface TrackThemeDefinition {
  readonly sky: number; readonly fog: number; readonly ground: number; readonly edgeA: number; readonly edgeB: number;
  readonly rail: number; readonly prop: string; readonly accent: number;
}
