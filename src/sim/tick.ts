// One year of history (SPEC §4). Steps always run in this order.
import { absorbPockets } from "./borders";
import type { Rng } from "../core/rng";
import type { SimEvent, WorldState } from "../core/types";
import { campaign, disbandArmies, musterArmies } from "./armies";
import { battleEvents } from "./battle";
import { collapses } from "./collapse";
import { assimilate } from "./culture";
import { diplomacy } from "./diplomacy";
import { emergence } from "./emergence";
import { expand } from "./expansion";
import { convertRealms, holySees, spreadFaith } from "./faith";
import { updateLand } from "./land";
import { growPopulation } from "./population";
import { rebellions } from "./rebellion";
import { updateStability } from "./stability";
import { succession } from "./succession";
import { independence } from "./independence";
import { updateTotals } from "./totals";
import { releaseOccupations } from "./siege";
import type { Controllers } from "./ai/controller";
import { controllersOf } from "./ai/player";
import { declareWars, endWars } from "./war";

/**
 * Advances `state` by one year, changing it in place, and returns the events
 * that happened this year (they are also added to `state.events`).
 *
 * `rng` is the simulation's random stream. Each year (and each step within it)
 * gets its own fork, so adding randomness to one step never changes another.
 *
 * `controllers` says who makes each nation's choices: unless told otherwise, the player's
 * nation (if anyone plays one) by the player's policies and everyone else by the AI.
 */
export function tick(state: WorldState, rng: Rng, controllers: Controllers = controllersOf(state)): SimEvent[] {
  state.year += 1;
  const year = rng.fork(`year-${state.year}`);
  const events: SimEvent[] = [];

  growPopulation(state); //                               1. Population
  const control = updateTotals(state); //                 2. Totals
  events.push(...updateLand(state, control, year.fork("land"))); // … and each cell's land
  assimilate(state, control, year.fork("culture")); //    … and each cell's people
  events.push(...spreadFaith(state, year.fork("faith")));
  events.push(...convertRealms(state, year.fork("conversion"), controllers));
  events.push(...holySees(state, year.fork("holy"), controllers)); //    … and priests take or lose thrones
  updateStability(state); //                              3. Stability
  expand(state, year.fork("expansion")); //               4. Expansion
  events.push(...diplomacy(state, year.fork("diplomacy"), controllers)); // 4b. Diplomacy
  events.push(...declareWars(state, year.fork("declare"), controllers)); //  5. War declared
  musterArmies(state, controllers); //                                 5b. Armies raised and reinforced
  campaign(state, year.fork("campaign"), controllers); //              6. Campaign: armies march, fight and besiege
  events.push(...battleEvents(state));
  events.push(...endWars(state, controllers, year.fork("peace"))); //  6b. Peace
  events.push(...rebellions(state, year.fork("rebellion"), controllers)); // 7. Rebellion
  events.push(...succession(state, year.fork("succession"), controllers)); // 7b. Succession
  events.push(...independence(state, year.fork("vassals"), controllers)); //  7c. Vassals go free or rise
  events.push(...collapses(state)); //                    8. Collapse
  disbandArmies(state); //                                … armies whose war is over go home
  releaseOccupations(state); //                           … and occupations with no war behind them end
  absorbPockets(state); //                                … and small pockets of cut-off land join the realm around them
  events.push(...emergence(state, year.fork("emergence"))); //  9. Emergence

  state.events.push(...events); //                        10. Events
  return events;
}
