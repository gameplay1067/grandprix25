/**
 * Converts independent keyboard action states into orthogonal vehicle controls.
 * Longitudinal and steering axes are never combined or vector-normalized.
 */
export function resolveVehicleInput(input) {
    const forwardAndBrake = input.accelerate && input.brake;
    const throttle = input.accelerate && !forwardAndBrake;
    const brake = input.brake && !forwardAndBrake;
    const steering = input.left === input.right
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
//# sourceMappingURL=VehicleController.js.map