// Headlines (SPEC §5.4o): each year's most important event, picked for the banner on the map.
// An event's importance is its kind's weight × the size of the biggest realm involved,
// so the fall of an empire outranks a border raid. Only reads the world.
import type { Nation, NationId, Ruler, SimEvent, WorldState } from "../core/types";
import { rulerName } from "../gen/rulers";
import { tellEvent } from "./warStory";
import { CHRONICLE_LEAVES_OUT, CHRONICLE_MIN_SCORE, HEADLINE_FADE_SECONDS, HEADLINE_HOLD_SECONDS, HEADLINE_MIN_SCORE, HEADLINE_SECONDS, HEADLINE_SIZE_FLOOR, HEADLINE_WEIGHTS } from "./config";

export type HeadlineKind = keyof typeof HEADLINE_WEIGHTS;

/** What the banner shows right now. */
export interface Headline {
  text: string;
  /** Color of the realm the news is about, for the banner's seal. */
  color: string;
  /** 0..1: fades out at the end of its time. */
  alpha: number;
}

/** Which kind of news an event is. Events carry only a type and their text, so some kinds are told apart by their wording. */
export function headlineKind(event: SimEvent): HeadlineKind {
  const has = (words: string) => event.text.includes(words);
  switch (event.type) {
    case "annexed": return "conquest";
    case "collapse": return "collapse";
    case "rebellion": return has("is reborn") ? "reborn" : "rebellion";
    case "war": return has("joins") || has("marches to defend") ? "joinsWar" : "war";
    case "peace": return has("white peace") ? "whitePeace" : has("plunders") ? "raid" : "peace";
    case "vassal":
      if (has("submits")) return "submission";
      if (has("wins its independence")) return "independenceWon";
      if (has("declares independence")) return "independenceWar";
      return "vassalOther";
    case "ruler":
      if (has("civil war")) return "civilWar";
      if (has("succession crisis")) return "crisis";
      if (has("scheme against")) return "scheme";
      return has("rises in") ? "greatRises" : "greatDies";
    case "faith": return has("Holy See") || has("the priests of") ? "holySee" : "faith";
    case "founded": return "founded";
    case "alliance": return "alliance";
    default: return "minor";
  }
}

/** How important a piece of news is: its kind's weight × the size of the biggest realm in it (`share` = its share of all land, 0..1). */
export function importance(kind: HeadlineKind, share: number): number {
  return HEADLINE_WEIGHTS[kind] * (HEADLINE_SIZE_FLOOR + share);
}

/** The log's line as a headline: without "Year 12: " (the map shows the year) and starting with a capital. */
export function headlineText(text: string): string {
  const line = text.replace(/^Year \d+: /, "");
  return line.charAt(0).toUpperCase() + line.slice(1);
}

/**
 * News of a throne changing hands. The rules log only great rulers, so the banner
 * writes its own line for every succession: who died, and who follows.
 */
export function successionNews(year: number, nation: Nation, old: Ruler): SimEvent {
  const died = `${rulerName(old, nation.race)} of ${nation.name} dies after ${year - old.crowned} years`;
  const heir = rulerName(nation.ruler, nation.race);
  const next = old.dynasty === nation.ruler.dynasty ? `${heir} is crowned` : `${old.dynasty} ends, and ${heir} of ${nation.ruler.dynasty} takes the throne`;
  return { year, type: "ruler", actors: [nation.id], text: `Year ${year}: ${died}. ${next}.` };
}

/** A year's top news, for the chronicle below the map. */
export interface News {
  year: number;
  text: string;
  /** Color of the realm the news is about. */
  color: string;
  /** The realms involved, to light up on the map. */
  actors: NationId[];
}

/** News the rules do not log, written by the screen: a realm breaking apart, a new empire (SPEC §5.4r, §5.4s). */
export interface ExtraNews {
  event: SimEvent;
  kind: HeadlineKind;
  /** The size of the realm it is about (share of the land, 0..1), if that is not its size today. */
  share?: number;
}

export interface Headlines {
  /**
   * Call after each simulated year, with its events and the time now (ms). `extra` is news to weigh alongside them.
   * Returns the year's top news if it is great enough for the chronicle (CHRONICLE_MIN_SCORE), else null.
   */
  noteYear(state: WorldState, events: SimEvent[], now: number, extra?: ExtraNews[]): News | null;
  /** The headline to draw at time `now`, or null. While paused it stays up, so it can be read. */
  current(now: number, playing: boolean): Headline | null;
  /** A realm's share of the land (0..1): this year's or last year's, whichever is larger, so a realm that just fell still has a size. */
  sizeOf(id: NationId): number;
  /** The largest share of the land a realm has held since the headlines began watching. */
  peakOf(id: NationId): number;
}

/** `land` = how many land cells the map has. */
export function createHeadlines(land: number): Headlines {
  // Last year's size and ruler of each realm: a realm that just fell has no land left to judge it by.
  let sharesBefore = new Map<NationId, number>();
  let sharesNow = new Map<NationId, number>();
  const peaks = new Map<NationId, number>();
  const sizeOf = (id: NationId) => Math.max(sharesNow.get(id) ?? 0, sharesBefore.get(id) ?? 0);
  let rulersBefore = new Map<NationId, Ruler>();
  let shown: { text: string; color: string; score: number; start: number } | null = null;
  let lastNow = 0;

  /** The banner's news keeps its full weight while held, then loses it as it ages, so later news can take its place. */
  function scoreLeft(now: number): number {
    if (!shown) return 0;
    const aged = (now - shown.start) / 1000 - HEADLINE_HOLD_SECONDS;
    return shown.score * Math.min(1, Math.max(0, 1 - aged / (HEADLINE_SECONDS - HEADLINE_HOLD_SECONDS)));
  }

  return {
    noteYear(state, events, now, extra = []) {
      sharesBefore = sharesNow;
      sharesNow = new Map<NationId, number>();
      const shares = sharesNow;
      const rulers = new Map<NationId, Ruler>();
      for (const n of state.nations.values()) {
        if (!n.alive) continue;
        shares.set(n.id, n.area / land);
        peaks.set(n.id, Math.max(peaks.get(n.id) ?? 0, n.area / land));
        rulers.set(n.id, n.ruler);
      }
      // Every throne that changed hands this year gets its own line; the log's own "dies after" lines would repeat them.
      const news: ExtraNews[] = events.filter((e) => !(e.type === "ruler" && e.text.includes("dies after"))).map((event) => ({ event, kind: headlineKind(event) }));
      news.push(...extra);
      for (const [id, ruler] of rulers) {
        const old = rulersBefore.get(id);
        if (!old || old === ruler || ruler.crowned !== state.year) continue;
        news.push({ event: successionNews(state.year, state.nations.get(id)!, old), kind: old.great !== undefined ? "greatDies" : "succession" });
      }
      // The banner shows the year's top news; the chronicle, a record to read back, leaves some kinds out.
      let best: { event: SimEvent; score: number } | null = null;
      let bestKept: { event: SimEvent; score: number } | null = null;
      for (const { event, kind, share } of news) {
        const score = importance(kind, Math.max(share ?? 0, ...event.actors.map(sizeOf)));
        if (!best || score > best.score) best = { event, score };
        if (!CHRONICLE_LEAVES_OUT.includes(kind) && (!bestKept || score > bestKept.score)) bestKept = { event, score };
      }
      rulersBefore = rulers;
      const told = (event: SimEvent) => headlineText(tellEvent(state, event, true));
      const colorOf = (event: SimEvent) => state.nations.get(event.actors[0]!)?.color ?? "#000";
      if (best && best.score >= HEADLINE_MIN_SCORE && best.score > scoreLeft(now)) shown = { text: told(best.event), color: colorOf(best.event), score: best.score, start: now };
      if (!bestKept || bestKept.score < CHRONICLE_MIN_SCORE) return null;
      return { year: state.year, text: told(bestKept.event), color: colorOf(bestKept.event), actors: bestKept.event.actors };
    },

    sizeOf,
    peakOf: (id) => peaks.get(id) ?? 0,

    current(now, playing) {
      // While paused the clock stands still for the banner.
      if (shown && !playing) shown.start += now - lastNow;
      lastNow = now;
      if (!shown) return null;
      const left = HEADLINE_SECONDS - (now - shown.start) / 1000;
      if (left <= 0) {
        shown = null;
        return null;
      }
      return { text: shown.text, color: shown.color, alpha: Math.min(1, left / HEADLINE_FADE_SECONDS) };
    },
  };
}
