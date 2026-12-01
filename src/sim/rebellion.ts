// Step 7 (SPEC §4.6): unstable nations lose far-off provinces to rebels, subject peoples first.
import type { Rng } from "../core/rng";
import type { CellId, FaithId, Nation, RaceId, SimEvent, WorldState } from "../core/types";
import { traits } from "../gen/races";
import { raiseArmy } from "./armies";
import { carryOut, done, refuse, type Controllers } from "./ai/controller";
import type { CommandOf, CommandResult } from "./commands";
import { faithInfo } from "../gen/faiths";
import { rulerName } from "../gen/rulers";
import { commonFaith } from "./faith";
import { pretenderEvent, rebellionEvent, rebornEvent, warEvent } from "./events";
import { cellsByNation, hopsFromCapital, livingNations, pairKey, setOwner, takenNames, weightedPick } from "./helpers";
import { SIM } from "./params";
import { addNation, bestCapital, type Heritage } from "./newNation";
import { startWar, warsOf } from "./war";
import { claimedCells } from "./warGoals";

/**
 * Grows a region outward from `seed` through `nation`'s cells, up to `max` cells,
 * never taking the capital. Only enters cells of the seed's culture: rebels are one people.
 * With `oneFaith`, only cells of the seed's faith too: a revolt's rebels share one faith (docs/systems/faith.md).
 * Fills the seed's own province first and only then spills into neighboring ones,
 * so breakaways follow old regional lines.
 */
export function floodFill(state: WorldState, nation: Nation, seed: CellId, max: number, oneFaith = false): CellId[] {
  const { owner, culture, faith } = state.state;
  const people = culture[seed];
  const belief = faith[seed];
  const home = state.cells[seed]!.province;
  const region: CellId[] = [];
  const seen = new Set<CellId>([seed]);
  // Two queues: cells in the seed's province are always taken before cells outside it.
  const near = [seed];
  const far: CellId[] = [];
  let nearHead = 0;
  let farHead = 0;
  while (region.length < max && (nearHead < near.length || farHead < far.length)) {
    const cell = nearHead < near.length ? near[nearHead++]! : far[farHead++]!;
    region.push(cell);
    for (const n of state.cells[cell]!.neighbors) {
      if (!seen.has(n) && owner[n] === nation.id && culture[n] === people && (!oneFaith || faith[n] === belief) && n !== nation.capital) {
        seen.add(n);
        (state.cells[n]!.province === home ? near : far).push(n);
      }
    }
  }
  return region;
}

/** Picks where a revolt starts among `candidates`, most restless first. Null if it can't grow big enough to be a nation. */
function revoltRegion(state: WorldState, nation: Nation, candidates: CellId[], maxCells: number, rng: Rng, oneFaith = false): CellId[] | null {
  if (candidates.length === 0) return null;
  const seed = weightedPick(rng, candidates, candidates.map((c) => state.state.unrest[c]!));
  const region = floodFill(state, nation, seed, maxCells, oneFaith);
  return region.length >= SIM.MIN_AREA ? region : null;
}

/**
 * What rebels of culture `people` inherit. The ruling people breaking away become a new
 * culture. A conquered people carry on as themselves, and if no living nation rules
 * that culture, their old realm returns under its old name and color.
 */
function rebelHeritage(state: WorldState, nation: Nation, people: number): Heritage | undefined {
  if (people === nation.culture) return undefined;
  const kin = livingNations(state).some((n) => n.culture === people);
  const founder = state.nations.get(people)!;
  return kin ? { culture: people } : { culture: people, name: founder.name, color: founder.color };
}

/** The words a successor takes before its parent's name. */
const COMPASS = ["North", "South", "East", "West"] as const;
const FREE = "Free";

/**
 * A name for a realm breaking away from `parent` that keeps the parent's name: the side of the
 * old realm it holds ("East Sylvathe"), or for a revolt of the ruling people "Free Sylvathe" first.
 * Undefined if those names are taken, or the parent is itself a successor (no "East West Sylvathe").
 * Uses no dice, so it changes only names, never what happens.
 */
export function successorName(state: WorldState, parent: Nation, capital: CellId, kind: UprisingKind): string | undefined {
  const first = parent.name.split(" ")[0]!;
  if ((COMPASS as readonly string[]).includes(first) || first === FREE) return undefined;
  const [px, py] = state.cells[parent.capital]!.site;
  const [x, y] = state.cells[capital]!.site;
  const [dx, dy] = [x - px, y - py];
  // Map y grows downward, so a larger y is further south.
  const side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "East" : "West") : dy > 0 ? "South" : "North";
  const tries = kind === "pretender" ? [side] : [FREE, side];
  const taken = takenNames(state);
  return tries.map((word) => `${word} ${parent.name}`).find((name) => !taken.has(name));
}

/** Did this nation bring back a fallen realm? Then how long ago did that realm last fall. */
function yearsSinceFall(state: WorldState, rebels: Nation): number | null {
  const founder = state.nations.get(rebels.culture)!;
  if (founder.id === rebels.id || founder.name !== rebels.name) return null;
  let fell = 0;
  for (const n of state.nations.values()) if (n.culture === rebels.culture && n.fell !== undefined) fell = Math.max(fell, n.fell);
  return state.year - fell;
}

/**
 * Who rises. A "revolt" is subject peoples first, then the ruling people.
 * A "pretender" (in a civil war) is a rival claimant from the ruling people only.
 */
export type UprisingKind = "revolt" | "pretender";

/**
 * Tries to start one rebellion in `nation`. Returns the new rebel nation, or
 * null if no province is far enough away or the breakaway would be too small.
 */
export function rebel(state: WorldState, nation: Nation, cells: CellId[], rng: Rng, maxCells = SIM.REBEL_MAX_CELLS, kind: UprisingKind = "revolt"): Nation | null {
  const hops = hopsFromCapital(state, nation);
  // Rebels start far from the capital, or in land the capital can't even reach.
  const farAway = cells.filter((c) => hops[c]! === -1 || hops[c]! >= SIM.REBEL_MIN_CAPITAL_DIST);
  const { culture, faith } = state.state;
  const ownPeople = farAway.filter((c) => culture[c] === nation.culture);
  // Subject peoples, and the rulers' own people who hold another faith.
  const outsiders = farAway.filter((c) => culture[c] !== nation.culture || faith[c] !== nation.faith);
  // A pretender's followers are the rulers' own people. Otherwise subject peoples and heretics rise
  // first, each of one people and one faith, and if there are too few of them to form a nation,
  // the ruling people rise instead.
  const region =
    kind === "pretender"
      ? revoltRegion(state, nation, ownPeople, maxCells, rng)
      : (revoltRegion(state, nation, outsiders, maxCells, rng, true) ?? revoltRegion(state, nation, farAway, maxCells, rng));
  if (!region) return null;

  // The rebels are ruled by their own people. (`as RaceId`: the typed array only knows it's a number.)
  const rebelRace = state.state.race[region[0]!]! as RaceId;
  // A pretender's realm stays the same people, a sister state under a new dynasty.
  const heritage: Heritage | undefined = kind === "pretender" ? { culture: nation.culture } : rebelHeritage(state, nation, state.state.culture[region[0]!]!);
  const capital = bestCapital(state, region);
  // Pretenders and the ruling people breaking away keep the old realm's name ("East Sylvathe"); other peoples have their own.
  const sameName = kind === "pretender" || heritage === undefined ? successorName(state, nation, capital, kind) : undefined;
  const named = sameName === undefined ? heritage : { ...heritage, name: sameName };
  const rebelNation = addNation(state, rng.fork("name"), capital, SIM.REBEL_START_STABILITY, rebelRace, nation.id, named);
  rebelNation.faith = commonFaith(state, region) as FaithId;
  for (const c of region) {
    setOwner(state, c, rebelNation.id);
    state.state.culture[c] = rebelNation.culture;
    state.state.unrest[c] = 0; // free at last
  }
  // Rebels and their old rulers start out bitter (SPEC §4.12).
  state.relations.set(pairKey(rebelNation.id, nation.id), SIM.REBEL_OPINION);
  return rebelNation;
}

/** A faith coalition keeps the race and culture of every province. Its court comes from its seat. */
export function faithUprising(state: WorldState, parent: Nation, lands: CellId[], faith: FaithId, rng: Rng, controllers: Controllers): SimEvent[] {
  const seat = lands[0]!;
  const race = state.state.race[seat]! as RaceId;
  const realm = addNation(state, rng.fork("name"), seat, SIM.REBEL_START_STABILITY, race, parent.id,
    { culture: state.state.culture[seat]!, name: successorName(state, parent, seat, "pretender") });
  realm.faith = faith;
  realm.faithFounder = rulerName(realm.ruler, race);
  for (const cell of lands) {
    setOwner(state, cell, realm.id);
    state.state.unrest[cell] = 0;
  }
  state.relations.set(pairKey(realm.id, parent.id), SIM.REBEL_OPINION);
  const text = `Year ${state.year}: Followers of ${faithInfo(faith).name} rally to ${realm.faithFounder} of ${realm.ruler.dynasty}, who challenges the succession in ${parent.name} and rules ${realm.name}.`;
  const rose: SimEvent = { year: state.year, type: "rebellion", actors: [realm.id, parent.id], text };
  const war = takeUpArms(state, parent, realm, rng.fork("arms"), controllers);
  return war ? [rose, war] : [rose];
}

/** The "crushRevolt" command: the old nation goes to war to take back land that broke away, and the rebels stand up an army of their own. */
export function applyCrushRevolt(state: WorldState, cmd: CommandOf<"crushRevolt">): CommandResult {
  const nation = state.nations.get(cmd.nation);
  const rebels = state.nations.get(cmd.rebels);
  if (!nation?.alive || !rebels?.alive) return refuse("there's no such pair of nations");
  if (rebels.parent !== nation.id) return refuse("they didn't break away from it");
  if (state.wars.some((w) => pairKey(w.attacker, w.defender) === pairKey(nation.id, rebels.id))) return refuse("they're already at war");
  if (warsOf(state, nation.id) >= SIM.MAX_WARS_PER_NATION) return refuse("it has too many wars");

  const region = claimedCells(state, nation, rebels);
  const war = startWar(state, nation, rebels, "reclaim", region);
  let why = rebels.culture === nation.culture ? " to put down the pretender" : " to crush the rebellion";
  if (rebels.faithFounder) {
    war.faithClaimant = rebels.faithFounder;
    why = ` to retake the realm founded by ${rebels.faithFounder}`;
  }
  const { pop, race } = state.state;
  const levy = region.reduce((sum, c) => sum + pop[c]! * traits(race[c]!).martial, 0) * SIM.REBEL_LEVY;
  rebels.reserve += levy;
  raiseArmy(state, rebels, war, nation, levy);
  return done([warEvent(state.year, nation, rebels, why)], war);
}

/**
 * Part of the old nation's soldiers go over to the rebels. The old nation may fight at
 * once to take the land back (its controller decides). Returns the war event, if it comes to that.
 */
function takeUpArms(state: WorldState, nation: Nation, rebels: Nation, rng: Rng, controllers: Controllers): SimEvent | null {
  nation.reserve *= 1 - SIM.REBEL_LEVY;
  if (warsOf(state, nation.id) >= SIM.MAX_WARS_PER_NATION) return null;
  const controller = controllers(nation.id);
  if (!controller.crushRevolt(state, nation, rebels, rng)) return null;
  const cmd: CommandOf<"crushRevolt"> = { kind: "crushRevolt", nation: nation.id, rebels: rebels.id };
  const result = applyCrushRevolt(state, cmd);
  return carryOut(controller, cmd, result) ? result.events[0]! : null;
}

/**
 * One region of `nation` rises and takes up arms, if it can. Returns what happened,
 * or null if no region could break away. `rng` should be new to this uprising.
 */
export function uprising(
  state: WorldState,
  nation: Nation,
  cells: CellId[],
  rng: Rng,
  controllers: Controllers,
  maxCells = SIM.REBEL_MAX_CELLS,
  kind: UprisingKind = "revolt",
): SimEvent[] | null {
  const rebelNation = rebel(state, nation, cells, rng.fork("revolt"), maxCells, kind);
  if (!rebelNation) return null;
  const yearsGone = yearsSinceFall(state, rebelNation);
  const rose =
    kind === "pretender"
      ? pretenderEvent(state.year, rebelNation, nation)
      : yearsGone === null
        ? rebellionEvent(state.year, rebelNation, nation)
        : rebornEvent(state.year, rebelNation, nation, yearsGone);
  const war = takeUpArms(state, nation, rebelNation, rng.fork("arms"), controllers);
  return war ? [rose, war] : [rose];
}

/** Yearly chance of a first revolt: restless peoples, and a lot of restless land, raise it. */
function revoltChance(state: WorldState, nation: Nation, cells: CellId[]): number {
  const restlessLand = cells.reduce((sum, c) => sum + state.state.unrest[c]!, 0);
  return SIM.REBEL_PROB * nation.unrest * (restlessLand / SIM.REBEL_RESTLESS_CELLS);
}

export function rebellions(state: WorldState, rng: Rng, controllers: Controllers): SimEvent[] {
  const events: SimEvent[] = [];
  const groups = cellsByNation(state);
  // Only nations that existed at the start of this step can rebel (not this year's rebels).
  for (const nation of livingNations(state)) {
    if (nation.stability >= SIM.REBEL_THRESHOLD) continue;
    const nationRng = rng.fork(`nation-${nation.id}`);
    let cells = groups.get(nation.id) ?? [];
    let chance = revoltChance(state, nation, cells);
    // One revolt can set off the next: this is how a great empire falls in a few bad years.
    for (let revolt = 0; revolt < SIM.REBEL_MAX_SPREAD && nationRng.chance(chance); revolt++) {
      const happened = uprising(state, nation, cells, nationRng.fork(`revolt-${revolt}`), controllers);
      if (!happened) break;
      events.push(...happened);
      cells = cells.filter((c) => state.state.owner[c] === nation.id);
      chance = SIM.REBEL_SPREAD;
    }
  }
  return events;
}
