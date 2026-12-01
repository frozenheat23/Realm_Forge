// Step 7b (docs/systems/rulers.md): reigns end, the throne passes on, and it can go badly.
import type { Rng } from "../core/rng";
import { RulerType, type Nation, type NationId, type SimEvent, type WorldState } from "../core/types";
import { clamp } from "../core/math";
import { traits } from "../gen/races";
import type { Controllers } from "./ai/controller";
import { opinion } from "./diplomacy";
import { civilWarEvent, crisisEvent, greatDiesEvent, greatRisesEvent, schemeEvent } from "./events";
import { livingNations, neighborPairs } from "./helpers";
import { SIM } from "./params";
import { bestCapital } from "./newNation";
import { claimantLands, faithHeartland } from "./faithClaimant";
import { faithUprising, uprising } from "./rebellion";
import { crown, rollGreatness } from "./rulers";
import { TEMPLE_DYNASTY } from "../gen/params";

/** Chance a handover of power turns into a crisis: bigger realms are harder to pass on. */
export function crisisChance(nation: Nation, wasGreat: boolean): number {
  return SIM.CRISIS_BASE * traits(nation.race).succession * (1 + nation.area / SIM.CRISIS_AREA) * (wasGreat ? SIM.CRISIS_GREAT : 1);
}

/** Pretenders of the ruling people rise, each taking a piece of the realm. Returns what happened. */
function civilWar(state: WorldState, nation: Nation, rng: Rng, controllers: Controllers, heir: boolean): SimEvent[] {
  const events = [civilWarEvent(state.year, nation)];
  const owner = state.state.owner;
  let cells: number[] = [];
  for (let c = 0; c < owner.length; c++) if (owner[c] === nation.id) cells.push(c);

  const pretenders = clamp(Math.floor(cells.length / SIM.CIVIL_WAR_CELLS_PER_SPLIT), 1, SIM.CIVIL_WAR_MAX_SPLITS);
  const mostCells = Math.floor(cells.length * SIM.CIVIL_WAR_SHARE);
  let raised = 0;
  const heartland = SIM.FAITH_CLAIM_SUPPORT > 0 && mostCells >= SIM.MIN_AREA ? faithHeartland(state, nation, cells) : null;
  if (heartland) {
    const odds = heartland.support * SIM.FAITH_CLAIM_SUPPORT * (heir ? 1 : SIM.FAITH_CLAIM_DISPUTED);
    const claimRng = rng.fork("faith-claim");
    const backed = claimRng.chance(Math.min(1, odds));
    const seat = bestCapital(state, heartland.cells);
    events[0]!.faithPetition = { faith: heartland.faith, seat, backed };
    if (backed) {
      events.push(...faithUprising(state, nation, claimantLands(state, heartland, seat, mostCells), heartland.faith, claimRng, controllers));
      cells = cells.filter(c => owner[c] === nation.id);
      raised++;
    }
  }
  for (let i = raised; i < pretenders; i++) {
    const happened = uprising(state, nation, cells, rng.fork(`pretender-${i}`), controllers, mostCells, "pretender");
    if (!happened) break;
    events.push(...happened);
    cells = cells.filter((c) => owner[c] === nation.id);
  }
  return events;
}

/** The crown has passed badly: the realm shakes, and a large one breaks. */
function crisis(state: WorldState, nation: Nation, rng: Rng, controllers: Controllers, heir: boolean): SimEvent[] {
  nation.stability = Math.max(0, nation.stability - SIM.CRISIS_STAB_HIT);
  if (nation.area < SIM.CIVIL_WAR_MIN_AREA) return [crisisEvent(state.year, nation)];
  return civilWar(state, nation, rng, controllers, heir);
}

/** Each Schemer works against its most hated neighbor. The log names the first one of each reign. */
function schemes(state: WorldState): SimEvent[] {
  const events: SimEvent[] = [];
  const schemers = livingNations(state).filter((n) => n.ruler.great === RulerType.Schemer);
  if (schemers.length === 0) return events;
  const pairs = neighborPairs(state);
  for (const schemer of schemers) {
    let target: NationId | null = null;
    let worst = Infinity;
    for (const [a, b] of pairs) {
      if (a !== schemer.id && b !== schemer.id) continue;
      const other = a === schemer.id ? b : a;
      const feeling = opinion(state, schemer.id, other);
      if (feeling < worst || (feeling === worst && other < target!)) [target, worst] = [other, feeling];
    }
    if (target === null) continue;
    const victim = state.nations.get(target)!;
    victim.stability = Math.max(0, victim.stability - SIM.GREAT_SCHEMER_STAB);
    // Only told, never read by the rules: which realm this reign's plots are known to aim at.
    if (schemer.ruler.schemesAgainst === undefined) {
      schemer.ruler.schemesAgainst = victim.id;
      events.push(schemeEvent(state.year, schemer, victim));
    }
  }
  return events;
}

export function succession(state: WorldState, rng: Rng, controllers: Controllers): SimEvent[] {
  const events: SimEvent[] = schemes(state);
  for (const nation of livingNations(state)) {
    if (nation.ruler.ends > state.year) continue;
    const nationRng = rng.fork(`nation-${nation.id}`);
    const old = nation.ruler;
    // A Holy See's priests always choose the next ruler; once the priests lose the throne, a new house takes it.
    const holy = nation.holySee !== undefined;
    const blood = nationRng.chance(SIM.HEIR_CHANCE) && old.dynasty !== TEMPLE_DYNASTY;
    const heir = holy || blood;
    const wasGreat = old.great !== undefined;
    if (wasGreat) events.push(greatDiesEvent(state.year, nation, old));
    if (old.great === RulerType.Prophet) nation.prophetDied = state.year; // the priests' claim outlives the Prophet a while
    if (!heir) nation.stability = Math.max(0, nation.stability - SIM.DYNASTY_STAB_HIT);
    nation.ruler = crown(state, nationRng.fork("crown"), nation.race, nation.capital, holy ? TEMPLE_DYNASTY : blood ? old.dynasty : undefined);
    rollGreatness(nation.ruler, nation, nationRng.fork("great"));
    if (nation.ruler.great !== undefined) events.push(greatRisesEvent(state.year, nation));
    const crisisOdds = crisisChance(nation, wasGreat) * (holy ? SIM.HOLY_SEE_CRISIS : 1);
    if (nationRng.chance(crisisOdds)) events.push(...crisis(state, nation, nationRng.fork("crisis"), controllers, heir));
  }
  return events;
}
