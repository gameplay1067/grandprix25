export interface CameraFollowProfile {
  readonly back: number;
  readonly height: number;
  readonly lookAhead: number;
  readonly fieldOfView: number;
}

/** Camera follow parameters used by the three selectable chase-camera modes. */
export function getCameraFollowProfile(mode: number, speedRatio: number, boosted: boolean): CameraFollowProfile {
  const cameraMode = Math.max(0, Math.min(2, Math.trunc(Number.isFinite(mode) ? mode : 0)));
  const back = cameraMode === 0 ? 15.5 : cameraMode === 1 ? 10.5 : 21;
  const height = cameraMode === 0 ? 6.3 : cameraMode === 1 ? 4.2 : 9;
  const lookAhead = cameraMode === 1 ? 18 : 24;
  const ratio = Math.max(0, Math.min(1, Number.isFinite(speedRatio) ? speedRatio : 0));
  return Object.freeze({
    back,
    height,
    lookAhead,
    fieldOfView: 70 + ratio * 8 + (boosted ? 4 : 0),
  });
}
