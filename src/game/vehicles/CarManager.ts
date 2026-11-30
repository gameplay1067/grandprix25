import type { VehicleDefinition } from '../types/VehicleTypes.js';

export function getVehicleAtIndex(cars: readonly VehicleDefinition[], index: number): VehicleDefinition {
  const safeIndex = Math.max(0, Math.min(cars.length - 1, Math.trunc(Number.isFinite(index) ? index : 0)));
  const car = cars[safeIndex];
  if (!car) throw new RangeError('Vehicle catalog is empty or the requested index is invalid');
  return car;
}

export function getVehicleIndexById(cars: readonly VehicleDefinition[], id: string): number {
  const index = cars.findIndex(car => car.id === id);
  return index >= 0 ? index : 0;
}

export function getVehicleCatalogSummary(cars: readonly VehicleDefinition[]) {
  return Object.freeze({
    total: cars.length,
    free: cars.filter(car => !car.price).length,
    purchasable: cars.filter(car => typeof car.price === 'number' && car.price > 0).length,
  });
}
