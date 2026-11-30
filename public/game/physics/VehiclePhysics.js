import { clamp } from '../utils/math.js';
export function speedKmhText(value) { const mps = Number.isFinite(value) ? Math.max(0, value) : 0; const kmh = mps < .05 ? 0 : Math.round(mps * 3.6); return String(clamp(kmh, 0, 999)).padStart(3, '0'); }
//# sourceMappingURL=VehiclePhysics.js.map