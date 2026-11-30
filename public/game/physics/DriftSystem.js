import { clamp } from '../utils/math.js';
export const wrapAngle = value => Math.atan2(Math.sin(value), Math.cos(value));
export function driftBodyAngleTarget(steer, active, driftHandlingRatio, quality) {
    if (!active || Math.abs(steer) < .01)
        return 0;
    const handlingScale = clamp(driftHandlingRatio, .88, 1.12);
    const qualityScale = .94 + .06 * clamp(quality, 0, 1);
    return -Math.sign(steer) * clamp(.38 * handlingScale * qualityScale, .34, .43);
}
export function playerBodyYaw(baseYaw, angle) { return wrapAngle(baseYaw + angle); }
export function cornerTractionState(currentSpeed, cornerSkill, grip = 1, drifting = false) {
    const curvature = clamp((1 - clamp(cornerSkill, .70, 1.04)) * .0105, 0, .00335);
    const maxLateralAccel = 31.5 * clamp(grip, .88, 1.14) * (drifting ? .96 : 1);
    const lateralDemand = currentSpeed * currentSpeed * curvature;
    const utilization = lateralDemand / Math.max(1, maxLateralAccel);
    const excess = Math.max(0, utilization - .92);
    return { curvature, lateralDemand, maxLateralAccel, utilization, longitudinalGrip: clamp(1 - excess * .12, .97, 1), tireScrub: 0 };
}
//# sourceMappingURL=DriftSystem.js.map