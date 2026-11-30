import type { InputState } from '../types/GameTypes.js';
import type { VehicleInput } from '../types/VehicleTypes.js';

/**
 * Converts independent keyboard action states into orthogonal vehicle controls.
 * Longitudinal and steering axes are never combined or vector-normalized.
 */
export function resolveVehicleInput(input: Readonly<InputState>): VehicleInput {
  const forwardAndBrake = input.accelerate && input.brake;
  const throttle = input.accelerate && !forwardAndBrake;
  const brake = input.brake && !forwardAndBrake;
  const steering: -1 | 0 | 1 = input.left === input.right
    ? 0
    : input.left
      ? -1
      : 1;

  return {
    throttle,
    brake,
    steering,
    drift: input.drift,
    nitro: input.nitro,
  };
}
