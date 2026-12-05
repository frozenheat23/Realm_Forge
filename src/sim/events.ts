// Readable sentences for the event log (SPEC §4.9).
import { Faith, RulerType, type Nation, type Ruler, type SimEvent } from "../core/types";
import { faithInfo } from "../gen/faiths";
import { traits } from "../gen/races";
import { rulerName } from "../gen/rulers";
import { ARMY_MEN_PER_UNIT } from "./params";

/** "12,000": soldier units as a number of men. */
export function menText(units: number): string {
  return (Math.round((units * ARMY_MEN_PER_UNIT) / 100) * 100).toLocaleString("en-US");
}

export function foundedEvent(year: number, nation: Nation, where: string): SimEvent {
  return {
    year,
    type: "founded",
    actors: [nation.id],
    text: `Year ${year}: ${nation.name}, a realm of ${traits(nation.race).plural}, rises ${where}.`,
  };
}

export function rebellionEvent(year: number, rebel: Nation, from: Nation): SimEvent {
  // A subject people rising against rulers of another race gets told as such.
  // Heretics of the same race rise for their faith, and a Holy See's other faiths against its priests (docs/systems/faith.md).
  const heretics = rebel.faith !== from.faith;
  const against = heretics && from.holySee !== undefined ? `the priests of ${from.name}` : from.name;
  const text =
    rebel.race !== from.race
      ? `Year ${year}: the ${traits(rebel.race).plural} of ${rebel.name} rise against ${against}.`
      : heretics
        ? `Year ${year}: ${rebel.name} breaks away from ${from.name} in the name of ${faithInfo(rebel.faith).name}.`
        : `Year ${year}: ${rebel.name} breaks away from ${from.name}.`;
  return { year, type: "rebellion", actors: [rebel.id, from.id], text };
}

export function pretenderEvent(year: number, pretender: Nation, from: Nation): SimEvent {
  const text = `Year ${year}: ${rulerName(pretender.ruler, pretender.race)} of ${pretender.ruler.dynasty} claims the throne of ${from.name} and rules ${pretender.name}.`;
  return { year, type: "rebellion", actors: [pretender.id, from.id], text };
}

export function rebornEvent(year: number, reborn: Nation, from: Nation, yearsGone: number): SimEvent {
  const when = yearsGone === 0 ? "the very year it fell" : `${yearsGone} years after its fall`;
  const text = `Year ${year}: ${reborn.name} is reborn, ${when}, breaking free of ${from.name}.`;
  return { year, type: "rebellion", actors: [reborn.id, from.id], text };
}

/** The Old Gods take root in `at`, somewhere in `nation`. `capital` tells which part of the realm that is. */
export function oldGodsEvent(year: number, nation: Nation, capital: [number, number], at: [number, number]): SimEvent {
  const dx = at[0] - capital[0];
  const dy = at[1] - capital[1];
  const side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "east" : "west") : dy > 0 ? "south" : "north";
  return { year, type: "faith", actors: [nation.id], text: `Year ${year}: the Old Gods stir in the ${side} of ${nation.name}.` };
}

export function conversionEvent(year: number, nation: Nation): SimEvent {
  const faith = faithInfo(nation.faith).name;
  const text = nation.faith === Faith.OldGods ? `Year ${year}: ${nation.name} turns to ${faith}.` : `Year ${year}: ${nation.name} embraces ${faith}.`;
  return { year, type: "faith", actors: [nation.id], text };
}

/** A realm's priests take the throne (docs/systems/faith.md): proclaimed by a reigning Prophet, or after one. */
export function holySeeEvent(year: number, nation: Nation): SimEvent {
  const faith = faithInfo(nation.faith).name;
  const text =
    nation.ruler.great === RulerType.Prophet
      ? `Year ${year}: ${rulerName(nation.ruler, nation.race)} proclaims ${nation.name} a Holy See: from now on the priests of ${faith} choose its rulers.`
      : `Year ${year}: the priests of ${faith} take the throne of ${nation.name}, which becomes a Holy See.`;
  return { year, type: "faith", actors: [nation.id], text };
}

/** A Holy See is ruled by a crown again: its people left the faith, or the realm took up another. */
export function holySeeEndsEvent(year: number, nation: Nation, why: "minority" | "converted"): SimEvent {
  const faith = faithInfo(nation.faith).name;
  const text =
    why === "minority"
      ? `Year ${year}: with most of its people turned from ${faith}, the priests of ${nation.name} lose the throne; it is ruled by a crown again.`
      : `Year ${year}: ${nation.name} casts off the priests of ${faith}.`;
  return { year, type: "faith", actors: [nation.id], text };
}

export function greatRisesEvent(year: number, nation: Nation): SimEvent {
  return { year, type: "ruler", actors: [nation.id], text: `Year ${year}: ${rulerName(nation.ruler, nation.race)} rises in ${nation.name}.` };
}

export function greatDiesEvent(year: number, nation: Nation, ruler: Ruler): SimEvent {
  const text = `Year ${year}: ${rulerName(ruler, nation.race)} of ${nation.name} dies after ${year - ruler.crowned} years.`;
  return { year, type: "ruler", actors: [nation.id], text };
}

/** A Schemer sets to work against a neighbor (it quietly wears down that realm's stability). */
export function schemeEvent(year: number, schemer: Nation, victim: Nation): SimEvent {
  const text = `Year ${year}: ${rulerName(schemer.ruler, schemer.race)} of ${schemer.name} begins to scheme against ${victim.name}, sowing unrest at its court.`;
  return { year, type: "ruler", actors: [schemer.id, victim.id], text };
}

export function crisisEvent(year: number, nation: Nation): SimEvent {
  return { year, type: "ruler", actors: [nation.id], text: `Year ${year}: a succession crisis shakes ${nation.name}.` };
}

export function civilWarEvent(year: number, nation: Nation): SimEvent {
  return { year, type: "ruler", actors: [nation.id], text: `Year ${year}: civil war tears ${nation.name} apart.` };
}

export function collapseEvent(year: number, nation: Nation): SimEvent {
  return { year, type: "collapse", actors: [nation.id], text: `Year ${year}: ${nation.name} collapses.` };
}

export function annexedEvent(year: number, nation: Nation, by: Nation): SimEvent {
  return {
    year,
    type: "annexed",
    actors: [nation.id, by.id],
    text: `Year ${year}: ${nation.name} falls apart and is absorbed by ${by.name}.`,
  };
}

export function conquestEvent(year: number, winner: Nation, loser: Nation, cells: number): SimEvent {
  return {
    year,
    type: "annexed",
    actors: [loser.id, winner.id],
    text: `Year ${year}: ${winner.name} takes the capital of ${loser.name} and conquers the whole realm, ${cells} land cell${cells === 1 ? "" : "s"} in all.`,
  };
}

export function capitalMovedEvent(year: number, nation: Nation): SimEvent {
  return {
    year,
    type: "capital_moved",
    actors: [nation.id],
    text: `Year ${year}: ${nation.name} loses its capital and moves its court.`,
  };
}

/** `why`, if given, finishes the sentence, e.g. " to reclaim its lost lands" or ", coveting its iron". */
export function warEvent(year: number, attacker: Nation, defender: Nation, why = ""): SimEvent {
  return {
    year,
    type: "war",
    actors: [attacker.id, defender.id],
    text: `Year ${year}: ${attacker.name} declares war on ${defender.name}${why}.`,
  };
}

/** An ally of the defender joins the war against the attacker. */
export function joinDefenseEvent(year: number, ally: Nation, friend: Nation, enemy: Nation): SimEvent {
  return {
    year,
    type: "war",
    actors: [ally.id, enemy.id, friend.id],
    text: `Year ${year}: ${ally.name} marches to defend ${friend.name} against ${enemy.name}.`,
  };
}

/** An ally of the attacker joins its attack. */
export function joinAttackEvent(year: number, ally: Nation, friend: Nation, enemy: Nation): SimEvent {
  return {
    year,
    type: "war",
    actors: [ally.id, enemy.id, friend.id],
    text: `Year ${year}: ${ally.name} joins ${friend.name}'s war on ${enemy.name}.`,
  };
}

export function cityFoundedEvent(year: number, city: string, nation: Nation): SimEvent {
  return {
    year,
    type: "city_founded",
    actors: [nation.id],
    text: `Year ${year}: ${city} grows into a great city of ${nation.name}.`,
  };
}

export function allianceEvent(year: number, a: Nation, b: Nation): SimEvent {
  // Two realms of one race allying is told as kinship.
  const text =
    a.race === b.race
      ? `Year ${year}: the ${traits(a.race).plural} of ${a.name} and ${b.name} swear a kinship pact.`
      : `Year ${year}: ${a.name} and ${b.name} form an alliance.`;
  return { year, type: "alliance", actors: [a.id, b.id], text };
}

export function allianceLapsesEvent(year: number, leaver: Nation, other: Nation, idleYears: number): SimEvent {
  const text = `Year ${year}: after ${idleYears} years without a shared war, ${leaver.name} lets its alliance with ${other.name} lapse.`;
  return { year, type: "alliance_ended", actors: [leaver.id, other.id], text };
}

export function newRulerBreaksEvent(year: number, leaver: Nation, other: Nation): SimEvent {
  const text = `Year ${year}: ${rulerName(leaver.ruler, leaver.race)} of ${leaver.name}, new to the throne, breaks the alliance with ${other.name}.`;
  return { year, type: "alliance_ended", actors: [leaver.id, other.id], text };
}

export function allianceEndedEvent(year: number, a: Nation, b: Nation): SimEvent {
  return {
    year,
    type: "alliance_ended",
    actors: [a.id, b.id],
    text: `Year ${year}: the alliance between ${a.name} and ${b.name} breaks down.`,
  };
}

/**
 * `winner` is null for a white peace (nobody clearly won). `cells` = land the winner gained;
 * `prize` = a resource it took, if any.
 */
/** `place` starts the sentence, e.g. "at the Battle of Arvenna" or "in the hills of Kethar". */
export function battleEvent(year: number, place: string, winner: Nation, loser: Nation, lost: number, routed: boolean): SimEvent {
  const verb = routed ? "routs" : "beats back";
  return { year, type: "battle", actors: [winner.id, loser.id], text: `Year ${year}: ${place}, ${winner.name} ${verb} the host of ${loser.name} (${menText(lost)} fell).` };
}

/** A famous general's renown or death, `place` being where the battle was ("at the Battle of Arvenna"). */
export function generalEvent(year: number, place: string, name: string, nation: Nation, news: "renown" | "fell"): SimEvent {
  const where = place.charAt(0).toLowerCase() + place.slice(1);
  const text = news === "renown" ? `Year ${year}: General ${name} of ${nation.name} wins renown ${where}.` : `Year ${year}: The famed General ${name} of ${nation.name} falls ${where}.`;
  return { year, type: "general", actors: [nation.id], text };
}

/** The losing side sued for peace (M18) and the winner agreed. */
export function suedEvent(year: number, loser: Nation, winner: Nation, cells: number): SimEvent {
  const terms = cells === 0 ? `and pays ${winner.name} to end the war` : `and cedes ${cells} land cell${cells === 1 ? "" : "s"} to ${winner.name}`;
  return { year, type: "peace", actors: [winner.id, loser.id], text: `Year ${year}: ${loser.name} sues for peace ${terms}.` };
}

export function raidEvent(year: number, winner: Nation, loser: Nation): SimEvent {
  return { year, type: "peace", actors: [winner.id, loser.id], text: `Year ${year}: ${winner.name} plunders ${loser.name} and goes home laden with spoils.` };
}

export function peaceEvent(year: number, a: Nation, b: Nation, winner: Nation | null, cells: number, prize?: string): SimEvent {
  const loser = winner === a ? b : a;
  const spoils = prize ? ` and its ${prize}` : "";
  // A side can win on the score without holding any land the terms could hand over.
  const gains = cells === 0 ? ", but no land changes hands" : `, taking ${cells} land cell${cells === 1 ? "" : "s"}${spoils}`;
  // `a` started the war: a defender who wins without taking land has driven it off.
  const won = winner === b && cells === 0 ? `${winner.name} drives off ${loser.name}` : `${winner?.name} defeats ${loser.name}${gains}`;
  const text = winner ? `Year ${year}: ${won}.` : `Year ${year}: ${a.name} and ${b.name} sign a white peace.`;
  return { year, type: "peace", actors: [winner?.id ?? a.id, loser.id], text };
}

// --- Vassals (docs/systems/vassalage.md) ---

export function submitEvent(year: number, vassal: Nation, overlord: Nation, cells: number, capitalHeld: boolean, prize?: string): SimEvent {
  const terms = cells === 0 ? "" : `, ceding ${cells} land cell${cells === 1 ? "" : "s"}${prize ? ` including a source of ${prize}` : ""}`;
  const submission = capitalHeld
    ? `${overlord.name} takes the capital of ${vassal.name}, which submits`
    : `${vassal.name} submits to ${overlord.name}`;
  return { year, type: "vassal", actors: [vassal.id, overlord.id], text: `Year ${year}: ${submission} and becomes its vassal${terms}.` };
}

export function independenceEvent(year: number, vassal: Nation, overlord: Nation): SimEvent {
  return { year, type: "vassal", actors: [vassal.id, overlord.id], text: `Year ${year}: ${vassal.name} refuses to bow to the new ruler of ${overlord.name} and declares independence.` };
}

export function goesFreeEvent(year: number, vassal: Nation, overlord: Nation, why: "won" | "too far" | "fell"): SimEvent {
  const text =
    why === "won" ? `Year ${year}: ${vassal.name} wins its independence from ${overlord.name}.`
    : why === "too far" ? `Year ${year}: ${vassal.name}, too far for ${overlord.name} to hold, goes free.`
    : `Year ${year}: with ${overlord.name} fallen, ${vassal.name} serves no one.`;
  return { year, type: "vassal", actors: [vassal.id, overlord.id], text };
}

export function keptEvent(year: number, vassal: Nation, overlord: Nation): SimEvent {
  return { year, type: "vassal", actors: [vassal.id, overlord.id], text: `Year ${year}: ${vassal.name} fails to break free, and stays a vassal of ${overlord.name}.` };
}
