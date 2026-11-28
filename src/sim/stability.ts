// Step 3 (SPEC §4.3): big, loosely held, war-weary or many-raced nations become unstable.
import { Faith, Resource, RulerType, type Nation, type WorldState } from "../core/types";
import { clamp } from "../core/math";
import { blessing } from "../gen/faiths";
import { traits } from "../gen/races";
import { onlyDefending } from "./helpers";
import { SIM } from "./params";
import { resourceBonus } from "./resources";
import { greatBonus } from "./rulers";

/** How much land a nation can rule well: young realms can hold far more, and that vigor fades with age. */
export function adminCap(state: WorldState, nation: Nation): number {
  const age = state.year - nation.founded;
  const vigor = 1 + SIM.VIGOR_BONUS * Math.exp(-age / SIM.VIGOR_YEARS);
  // A Lawgiver's order and a Conqueror's glory both hold more land together, for as long as they reign.
  const great = greatBonus(nation, RulerType.Lawgiver, SIM.GREAT_LAWGIVER_CAP) * greatBonus(nation, RulerType.Conqueror, SIM.GREAT_CONQUEROR_CAP);
  return SIM.ADMIN_CAP_BASE * traits(nation.race).cohesion * vigor * great;
}

export function updateStability(state: WorldState): void {
  const atWar = new Set(state.wars.flatMap((w) => [w.attacker, w.defender]));

  for (const nation of state.nations.values()) {
    if (!nation.alive) continue;
    const ruler = traits(nation.race);

    // War weariness builds up during war (slower for enduring races, and for a people
    // only defending their homes) and fades in peace.
    const gain = (SIM.WEARINESS_GAIN / ruler.endurance) * (onlyDefending(state, nation.id) ? SIM.DEFEND_WEARINESS : 1);
    nation.warWeariness = clamp(
      nation.warWeariness + (atWar.has(nation.id) ? gain : -SIM.WEARINESS_DECAY),
      0,
      1,
    );

    const overextension = Math.max(0, nation.area - adminCap(state, nation)) * SIM.OVEREXT_K;
    // Land the capital barely reaches (far, or behind mountains and marshes) is hard to rule.
    const controlPenalty = Math.max(0, SIM.CONTROL_FREE - nation.control) * SIM.CONTROL_STAB_K;
    // Ruling many people of other races is hard, less so for tolerant rulers.
    const foreignPenalty = (Math.max(0, nation.foreignShare - SIM.FOREIGN_FREE) * SIM.FOREIGN_K) / ruler.tolerance;

    nation.stability = clamp(
      nation.stability +
        // Gold pays for order, and a Holy See's faithful obey.
        SIM.STAB_RECOVERY * resourceBonus(nation, Resource.Gold) * blessing(nation, Faith.RadiantCovenant) * (nation.holySee !== undefined ? SIM.HOLY_SEE_RECOVERY : 1) -
        overextension -
        nation.warWeariness * SIM.WEARINESS_STAB_K -
        controlPenalty -
        foreignPenalty,
      0,
      1,
    );
  }
}
