// A succession crisis can unite a connected religious minority across old cultural borders.
import type { CellId, FaithId, Nation, WorldState } from "../core/types";
import { hopsFromCapital } from "./helpers";
import { SIM } from "./params";

export interface FaithHeartland {
  faith: FaithId;
  cells: CellId[];
  support: number;
}

/** Find the minority heartland with the most restless people. No cell is counted twice. */
export function faithHeartland(state: WorldState, nation: Nation, land: CellId[]): FaithHeartland | null {
  const { faith, pop, unrest } = state.state;
  const hops = hopsFromCapital(state, nation);
  const remaining = new Set(land.filter(c => c !== nation.capital && faith[c] && faith[c] !== nation.faith
    && (hops[c]! < 0 || hops[c]! >= SIM.REBEL_MIN_CAPITAL_DIST)));
  const total = land.reduce((sum, c) => sum + pop[c]!, 0);
  let best: FaithHeartland | null = null;
  let mostRestless = 0;
  for (const seed of remaining) {
    const cells = [seed];
    remaining.delete(seed);
    let population = 0;
    let restless = 0;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i]!;
      population += pop[c]!;
      restless += pop[c]! * unrest[c]!;
      for (const neighbor of state.cells[c]!.neighbors) {
        if (faith[neighbor] === faith[seed] && remaining.delete(neighbor)) cells.push(neighbor);
      }
    }
    if (cells.length < SIM.MIN_AREA || restless <= mostRestless) continue;
    mostRestless = restless;
    // Local unrest determines willingness. A larger share of the realm gives the claimant more backing.
    best = { faith: faith[seed]! as FaithId, cells, support: restless / population * Math.sqrt(population / total) };
  }
  return best;
}

/** Keep the claimant's seat and its connected neighbors within the usual civil-war land limit. */
export function claimantLands(state: WorldState, heartland: FaithHeartland, seat: CellId, limit: number): CellId[] {
  const remaining = new Set(heartland.cells);
  remaining.delete(seat);
  const lands = [seat];
  for (let i = 0; i < lands.length && lands.length < limit; i++) {
    for (const neighbor of state.cells[lands[i]!]!.neighbors) {
      if (remaining.delete(neighbor)) lands.push(neighbor);
      if (lands.length >= limit) break;
    }
  }
  return lands;
}
