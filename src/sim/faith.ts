// Step 2, after the land (SPEC §4.14): faiths spread from neighbor to neighbor, and the Old Gods stir.
import type { Rng } from "../core/rng";
import { Faith, RulerType, type CellId, type FaithId, type Nation, type NationId, type SimEvent, type WorldState } from "../core/types";
import { faithInfo } from "../gen/faiths";
import { traits } from "../gen/races";
import { carryOut, done, refuse, type Controllers } from "./ai/controller";
import type { CommandOf, CommandResult } from "./commands";
import { conversionEvent, holySeeEndsEvent, holySeeEvent, oldGodsEvent } from "./events";
import { livingNations } from "./helpers";
import { SIM } from "./params";

/** One slot per FaithId, 0 included. */
const FAITH_COUNT = Object.keys(Faith).length;

/** Yearly chance the people of `cell`, under `nation`, take up `faith` from a neighbor. 0 if they can't. */
export function conversionChance(state: WorldState, cell: CellId, faith: number, nation: Nation): number {
  const { race, unrest } = state.state;
  const people = traits(race[cell]!);
  const info = faithInfo(faith);
  if (info.races && !info.races.includes(race[cell]! as never)) return 0;
  let chance = SIM.FAITH_RATE * info.reach * people.conversion;
  if (faith !== nation.faith) chance *= SIM.FAITH_FOREIGN_SPREAD;
  if (faith === Faith.OldGods) {
    chance *= 1 + SIM.OLD_GODS_UNREST_REACH * unrest[cell]!; // they find their followers in troubled land
    if (people.family === "elf") chance *= SIM.OLD_GODS_ELF_SPREAD;
  }
  return chance;
}

/**
 * Each cell looks at one random neighbor and may take up its faith, which grows
 * solid blobs of belief. Capitals keep theirs. Very restless land may turn to the
 * Old Gods all by itself, even where they were long forgotten.
 */
export function spreadFaith(state: WorldState, rng: Rng): SimEvent[] {
  const events: SimEvent[] = [];
  const { owner, faith, unrest } = state.state;
  // A great Prophet's faith spreads faster everywhere, not just at home.
  const preached = new Set(livingNations(state).filter((n) => n.ruler.great === RulerType.Prophet).map((n) => n.faith as number));
  // Only a nation's first cult makes the news; after that it's old news.
  const haunted = new Set<number>();
  for (let c = 0; c < owner.length; c++) if (faith[c] === Faith.OldGods) haunted.add(owner[c]!);

  for (let c = 0; c < owner.length; c++) {
    const nation = state.nations.get(owner[c]!);
    if (!nation || c === nation.capital) continue;
    const neighbor = faith[rng.pick(state.cells[c]!.neighbors)]!;
    const prophet = preached.has(neighbor) ? SIM.GREAT_PROPHET_SPREAD : 1;
    if (neighbor !== 0 && neighbor !== faith[c] && rng.chance(conversionChance(state, c, neighbor, nation) * prophet)) faith[c] = neighbor;

    if (unrest[c]! >= SIM.OLD_GODS_MIN_UNREST && faith[c] !== Faith.OldGods && rng.chance(SIM.OLD_GODS_SPARK)) {
      faith[c] = Faith.OldGods;
      if (!haunted.has(nation.id)) events.push(oldGodsEvent(state.year, nation, state.cells[nation.capital]!.site, state.cells[c]!.site));
      haunted.add(nation.id);
    }
  }
  return events;
}

/** A nation whose people have mostly left its faith may follow them (SPEC §4.14). */
/** The "adoptFaith" command: the realm takes up `faith`, and its throne first. A Holy See's priests fall with their faith. */
export function applyAdoptFaith(state: WorldState, cmd: CommandOf<"adoptFaith">): CommandResult {
  const nation = state.nations.get(cmd.nation);
  if (!nation?.alive) return refuse("there's no such nation");
  if (!(cmd.faith > Faith.None && cmd.faith < FAITH_COUNT)) return refuse("there's no such faith");
  if (cmd.faith === nation.faith) return refuse("it already holds that faith");
  const events: SimEvent[] = [];
  if (nation.holySee !== undefined) events.push(endHolySee(state, nation, "converted"));
  nation.faith = cmd.faith;
  state.state.faith[nation.capital] = cmd.faith; // the throne goes first; capitals don't change on their own
  return done([...events, conversionEvent(state.year, nation)]);
}

/** People per faith in each living nation (index = FaithId). */
function tallyFaiths(state: WorldState): Map<NationId, Float64Array> {
  const { owner, faith, pop } = state.state;
  const believers = new Map<NationId, Float64Array>();
  for (const nation of livingNations(state)) believers.set(nation.id, new Float64Array(FAITH_COUNT));
  for (let c = 0; c < owner.length; c++) {
    const tally = believers.get(owner[c]!);
    if (tally) tally[faith[c]!] = tally[faith[c]!]! + pop[c]!;
  }
  return believers;
}

/** Share of the realm's people (0..1) who hold its rulers' faith, from a `tally` of people per faith. */
function ownFaithShare(nation: Nation, tally: Float64Array): number {
  const total = tally.reduce((sum, count) => sum + count, 0);
  return total > 0 ? tally[nation.faith]! / total : 0;
}

/**
 * May the realm's priests take the throne (docs/systems/faith.md)? While a great Prophet reigns or
 * for SIM.HOLY_SEE_YEARS after, if SIM.HOLY_SEE_SHARE of its people hold its faith.
 */
function holySeeOpen(state: WorldState, nation: Nation, tally: Float64Array): boolean {
  if (!nation.alive || nation.holySee !== undefined) return false;
  const prophet = nation.ruler.great === RulerType.Prophet || (nation.prophetDied !== undefined && state.year - nation.prophetDied <= SIM.HOLY_SEE_YEARS);
  return prophet && ownFaithShare(nation, tally) >= SIM.HOLY_SEE_SHARE;
}

/** Whether `nation` may become a Holy See this year. For the player's orders. */
export function holySeeOffered(state: WorldState, nation: Nation): boolean {
  const tally = tallyFaiths(state).get(nation.id);
  return tally !== undefined && holySeeOpen(state, nation, tally);
}

/** The "proclaimHolySee" command: the priests of the realm's faith take the throne. */
export function applyProclaimHolySee(state: WorldState, cmd: CommandOf<"proclaimHolySee">): CommandResult {
  const nation = state.nations.get(cmd.nation);
  if (!nation?.alive) return refuse("there's no such nation");
  if (nation.holySee !== undefined) return refuse("it is a Holy See already");
  if (!holySeeOffered(state, nation)) return refuse("only after a great Prophet, with most of the realm of one faith");
  nation.holySee = state.year;
  return done([holySeeEvent(state.year, nation)]);
}

/** A Holy See goes back to being ruled by a crown. Its priest on the throne reigns on; the next ruler founds a house. */
function endHolySee(state: WorldState, nation: Nation, why: "minority" | "converted"): SimEvent {
  const event = holySeeEndsEvent(state.year, nation, why);
  delete nation.holySee;
  return event;
}

/**
 * Each year: a Holy See whose faith has fallen to a minority loses its priests, and a realm
 * whose priests may take the throne is asked whether they do.
 */
export function holySees(state: WorldState, rng: Rng, controllers: Controllers): SimEvent[] {
  const events: SimEvent[] = [];
  for (const [id, tally] of tallyFaiths(state)) {
    const nation = state.nations.get(id)!;
    if (nation.holySee !== undefined) {
      if (ownFaithShare(nation, tally) < SIM.HOLY_SEE_END_SHARE) events.push(endHolySee(state, nation, "minority"));
      continue;
    }
    if (!holySeeOpen(state, nation, tally)) continue;
    const controller = controllers(id);
    if (!controller.proclaimHolySee(state, nation, rng.fork(`holy-${id}`))) continue;
    const cmd: CommandOf<"proclaimHolySee"> = { kind: "proclaimHolySee", nation: id };
    const result = applyProclaimHolySee(state, cmd);
    if (carryOut(controller, cmd, result)) events.push(...result.events);
  }
  return events;
}

/** The biggest faith among a realm's people (`tally` = people per faith), if it isn't the realm's and holds SIM.FAITH_MAJORITY. */
function rivalFaith(nation: Nation, tally: Float64Array): FaithId | null {
  const total = tally.reduce((sum, count) => sum + count, 0);
  let rival: number = nation.faith;
  for (let f = 1; f < FAITH_COUNT; f++) if (tally[f]! > tally[rival]!) rival = f;
  if (rival === nation.faith || tally[rival]! < total * SIM.FAITH_MAJORITY) return null;
  return rival as FaithId;
}

/** The faith `nation` is offered: the one it would be asked to adopt this year, or null. For the player's orders. */
export function offeredFaith(state: WorldState, nation: Nation): FaithId | null {
  const tally = new Float64Array(FAITH_COUNT);
  const { owner, faith, pop } = state.state;
  for (let c = 0; c < owner.length; c++) if (owner[c] === nation.id) tally[faith[c]!] = tally[faith[c]!]! + pop[c]!;
  return rivalFaith(nation, tally);
}

/** A realm where another faith holds the majority is asked whether to adopt it. */
export function convertRealms(state: WorldState, rng: Rng, controllers: Controllers): SimEvent[] {
  const events: SimEvent[] = [];
  for (const [id, tally] of tallyFaiths(state)) {
    const nation = state.nations.get(id)!;
    const rival = rivalFaith(nation, tally);
    if (rival === null) continue;
    const controller = controllers(id);
    if (!controller.adoptFaith(state, nation, rival, rng.fork(`faith-${id}`))) continue;
    const cmd: CommandOf<"adoptFaith"> = { kind: "adoptFaith", nation: id, faith: rival };
    const result = applyAdoptFaith(state, cmd);
    if (carryOut(controller, cmd, result)) events.push(...result.events);
  }
  return events;
}

/** The faith most people in `cells` hold (lowest id wins a tie). */
export function commonFaith(state: WorldState, cells: CellId[]): number {
  const believers = new Map<number, number>();
  for (const c of cells) believers.set(state.state.faith[c]!, (believers.get(state.state.faith[c]!) ?? 0) + state.state.pop[c]!);
  let best = 0;
  let most = -1;
  for (const [faith, count] of [...believers].sort((a, b) => a[0] - b[0])) {
    if (count > most) [best, most] = [faith, count];
  }
  return best;
}
