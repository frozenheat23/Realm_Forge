// War names and memory (docs/STORY-IDEAS.md, tier 1): a war between two realms that have
// fought before gets a name ("the Third Ormsa–Dolgrim War"), its declaration recalls how
// the last one ended, and its peace says what it cost. Built only from the war records the
// rules already keep, so it works on old saves too. Only reads the world.
import type { NationId, SimEvent, WarRecord, WorldState } from "../core/types";
import { menText } from "../sim/events";

const ORDINALS = ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth"];

/** "Third", or "12th" past the tenth. */
export function ordinal(n: number): string {
  if (n < ORDINALS.length) return ORDINALS[n]!;
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${suffix}`;
}

const nameOf = (state: WorldState, id: NationId) => state.nations.get(id)?.name ?? "?";
const samePair = (r: WarRecord, a: NationId, b: NationId) => (r.attacker === a && r.defender === b) || (r.attacker === b && r.defender === a);
/** A vassal's rising is told apart from the pair's other wars. */
const rising = (r: WarRecord) => r.goal === "independence";

/** Earlier wars of the same series as `record`, oldest first: the pair's other wars, or the same vassal's earlier risings (against any overlord). */
export function earlierWars(state: WorldState, record: WarRecord): WarRecord[] {
  return state.warRecords.filter(
    (r) => r.id < record.id && rising(r) === rising(record) && (rising(record) ? r.attacker === record.attacker : samePair(r, record.attacker, record.defender)),
  );
}

/**
 * The war's name: "the Ormsa–Dolgrim War", "the Third Ormsa–Dolgrim War", "the Dolgrim Rising".
 * The pair is named in the order of their first war, so the series keeps one name.
 */
export function warName(state: WorldState, record: WarRecord): string {
  const earlier = earlierWars(state, record);
  const count = earlier.length + 1;
  const nth = count === 1 ? "" : `${ordinal(count)} `;
  if (rising(record)) return `the ${nth}${nameOf(state, record.attacker)} Rising`;
  const first = earlier[0] ?? record;
  return `the ${nth}${nameOf(state, first.attacker)}–${nameOf(state, first.defender)} War`;
}

/** Whether the war is worth naming in the log: it is part of a series (a rising always is a story of its own). */
export function named(state: WorldState, record: WarRecord): boolean {
  return rising(record) || earlierWars(state, record).length > 0;
}

/** How the last war of the series ended, as a sentence, or "" if there was none or it is still going. */
export function lastTime(state: WorldState, record: WarRecord): string {
  const last = earlierWars(state, record).at(-1);
  const outcome = last?.outcome;
  if (!last || !outcome || last.end === undefined) return "";
  if (rising(record)) {
    // A rising with no clear winner can still free the vassal, so the end's own words tell.
    return outcome.text.includes("wins its independence")
      ? `${nameOf(state, last.attacker)} won its freedom in the last, in ${last.end}.`
      : `The last, in ${last.end}, failed.`;
  }
  if (outcome.winner === undefined) return `The last, in ${last.end}, ended with no victor.`;
  const winner = nameOf(state, outcome.winner);
  const loser = nameOf(state, outcome.winner === last.attacker ? last.defender : last.attacker);
  if (outcome.cells > 0) return `${winner} took ${outcome.cells} land cell${outcome.cells === 1 ? "" : "s"} from ${loser} in the last, in ${last.end}.`;
  return `${winner} won the last, in ${last.end}.`;
}

/** "The war lasted 8 years: 23 battles, 41,000 soldiers lost." (Lost counts hunger and desertion too, as the War Room does.) */
export function warCost(state: WorldState, record: WarRecord): string {
  const years = (record.end ?? state.year) - record.start;
  const span = years === 0 ? "less than a year" : `${years} year${years === 1 ? "" : "s"}`;
  const fights = record.battles.length === 0 ? "no pitched battles" : `${record.battles.length} battle${record.battles.length === 1 ? "" : "s"}`;
  const dead = record.fallen.attack + record.fallen.defend;
  const fell = dead > 0 ? `, ${menText(dead)} soldiers lost` : "";
  const what = named(state, record) ? capitalize(warName(state, record)) : "The war";
  return `${what} lasted ${span}: ${fights}${fell}.`;
}

/** The war an event starts or ends, if it is one of those. */
export function recordOf(state: WorldState, event: SimEvent): { record: WarRecord; ends: boolean } | undefined {
  const [a, b] = event.actors;
  if (a === undefined || b === undefined) return undefined;
  const records = state.warRecords;
  // A declaration (not an ally joining) or a vassal's declaration of independence starts a war.
  const starts = (event.type === "war" && event.actors.length === 2) || (event.type === "vassal" && event.text.includes("declares independence"));
  // Recent wars sit at the end of the list.
  for (let i = records.length - 1; i >= 0; i--) {
    const r = records[i]!;
    if (starts && r.start === event.year && r.attacker === a && r.defender === b) return { record: r, ends: false };
    // A war's end is logged with the very text its record keeps.
    if (!starts && r.end === event.year && r.outcome?.text === event.text) return { record: r, ends: true };
  }
  return undefined;
}

/**
 * An event's text, told with its war: the war's name and how the last one ended on a
 * declaration, its name and cost on a peace. `short` (for the banner and chronicle) adds
 * only the name, and only for a war of a series.
 */
export function tellEvent(state: WorldState, event: SimEvent, short = false): string {
  const found = event.type === "war" || event.type === "peace" || event.type === "vassal" || event.type === "annexed" ? recordOf(state, event) : undefined;
  if (!found) return event.text;
  const { record, ends } = found;
  const base = event.text.replace(/\.$/, "");
  if (!ends) {
    if (!named(state, record)) return event.text;
    const name = `${base}: ${warName(state, record)}.`;
    const last = short ? "" : lastTime(state, record);
    return last ? `${name} ${last}` : name;
  }
  if (short) return named(state, record) ? `${base}, ending ${warName(state, record)}.` : event.text;
  return `${event.text} ${warCost(state, record)}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
