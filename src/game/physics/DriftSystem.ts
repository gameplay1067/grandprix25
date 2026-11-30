import { clamp } from '../utils/math.js';

export interface TractionState { readonly curvature: number; readonly lateralDemand: number; readonly maxLateralAccel: number; readonly utilization: number; readonly longitudinalGrip: number; readonly tireScrub: number; }

export const wrapAngle: (value: number) => number =value=>Math.atan2(Math.sin(value),Math.cos(value));

export function driftBodyAngleTarget(steer: number,active: boolean,driftHandlingRatio: number,quality: number): number{
  if(!active||Math.abs(steer)<.01)return 0;
  const handlingScale=clamp(driftHandlingRatio,.88,1.12);
  const qualityScale=.94+.06*clamp(quality,0,1);
  return -Math.sign(steer)*clamp(.38*handlingScale*qualityScale,.34,.43);
}

export function playerBodyYaw(baseYaw: number,angle: number): number{return wrapAngle(baseYaw+angle);}

export function cornerTractionState(currentSpeed: number,cornerSkill: number,grip=1,drifting=false): TractionState{
  const curvature=clamp((1-clamp(cornerSkill,.70,1.04))*.0105,0,.00335);
  const maxLateralAccel=31.5*clamp(grip,.88,1.14)*(drifting?.96:1);
  const lateralDemand=currentSpeed*currentSpeed*curvature;
  const utilization=lateralDemand/Math.max(1,maxLateralAccel);
  const excess=Math.max(0,utilization-.92);
  return {curvature,lateralDemand,maxLateralAccel,utilization,longitudinalGrip:clamp(1-excess*.12,.97,1),tireScrub:0};
}
