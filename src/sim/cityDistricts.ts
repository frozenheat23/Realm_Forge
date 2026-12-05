// Each living city serves the part of its old province closest to it by land steps.
import { Settlement, type CellId, type WorldState } from "../core/types";

/** Seats must be in ascending cell order so equidistant villages always choose the same city. */
export function cityDistricts(state: WorldState, seats: CellId[]): Int32Array {
  const district = new Int32Array(state.cells.length).fill(-1);
  const queue = [...seats];
  for (const seat of seats) district[seat] = seat;
  for (let head = 0; head < queue.length; head++) {
    const cell = state.cells[queue[head]!]!;
    for (const next of cell.neighbors) {
      if (district[next] !== -1 || state.cells[next]!.province !== cell.province || !state.cells[next]!.isLand) continue;
      district[next] = district[cell.id]!;
      queue.push(next);
    }
  }
  return district;
}

export function citySeats(state: WorldState, province?: number): CellId[] {
  return [...state.cityNames.keys()].filter(c => state.state.settlement[c] === Settlement.City &&
    (province === undefined || state.cells[c]!.province === province)).sort((a, b) => a - b);
}
