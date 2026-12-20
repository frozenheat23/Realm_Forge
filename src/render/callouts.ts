// Battle callouts (SPEC §5.4g): a small paper tag on the map where a big moment of a war happened
// (a capital or city taken, a host routed, a war's bloodiest battle so far), so at 5× or 10× you can
// read what just happened and where. Only reads the world; it remembers its own tags.
import type { CellId, WarRecord, WorldState } from "../core/types";
import type { GeneratedWorld } from "../gen";
import { battlePlace } from "../sim/battle";
import { menText } from "../sim/events";
import {
  ATLAS_INK,
  CALLOUT_BLOODIEST_MIN_BATTLES,
  CALLOUT_FADE_SECONDS,
  CALLOUT_LINE_FONT,
  CALLOUT_MAX,
  CALLOUT_MIN_SECONDS,
  CALLOUT_OFFSET,
  CALLOUT_PAD,
  CALLOUT_PAPER,
  CALLOUT_SECONDS,
  CALLOUT_TITLE_FONT,
} from "./palette";
import { atMark, markScale, zoomOf } from "./marks";

/** One tag: where, what it says, and when it went up (milliseconds). */
export interface Callout {
  cell: CellId;
  title: string;
  line: string;
  /** Bigger moments push smaller ones off the map sooner. */
  weight: number;
  start: number;
}

/** What a tag says, before it goes up. */
export type CalloutNews = Omit<Callout, "start">;

const nameOf = (state: WorldState, id: number) => state.nations.get(id)?.name ?? "?";

/** "at the Battle of Barbek" → "Battle of Barbek"; "in the hills of Krash" → "Battle in the hills of Krash". */
export function battleTitle(place: string): string {
  return place.startsWith("at the ") ? place.slice("at the ".length) : `Battle ${place}`;
}

/** Weights: a capital taken matters most, then a city, then a rout, then a merely bloody battle. */
const WEIGHT = { capital: 4, city: 3, rout: 2, bloodiest: 1 };

/** This year's big moments in one war, at most one per place. */
export function warCallouts(state: WorldState, record: WarRecord): CalloutNews[] {
  const year = state.year;
  const byCell = new Map<CellId, CalloutNews>();
  const offer = (news: CalloutNews) => {
    const held = byCell.get(news.cell);
    if (!held || news.weight > held.weight) byCell.set(news.cell, news);
  };
  for (const m of record.moments) {
    if (m.year !== year || m.cell === undefined) continue;
    const city = state.cityNames.get(m.cell) ?? "a stronghold";
    if (m.kind === "capital") offer({ cell: m.cell, title: `${city} falls`, line: m.text, weight: WEIGHT.capital });
    if (m.kind === "city") offer({ cell: m.cell, title: `${city} taken`, line: m.text, weight: WEIGHT.city });
  }
  let worst = 0;
  for (const b of record.battles) {
    if (b.year !== year) {
      worst = Math.max(worst, b.lost);
      continue;
    }
    const bloodiest = record.battles.length >= CALLOUT_BLOODIEST_MIN_BATTLES && b.lost > worst;
    worst = Math.max(worst, b.lost);
    if (!b.routed && !bloodiest) continue;
    const verb = b.routed ? "routs" : "beats back";
    offer({
      cell: b.cell,
      title: battleTitle(battlePlace(state, b.cell)),
      line: `${nameOf(state, b.winner)} ${verb} ${nameOf(state, b.loser)} · ${menText(b.lost)} fell`,
      weight: b.routed ? WEIGHT.rout : WEIGHT.bloodiest,
    });
  }
  return [...byCell.values()];
}

export interface Callouts {
  /** After each year: puts up the year's biggest moment, of the followed war only if one is followed. `now` = milliseconds. */
  noteYear(state: WorldState, now: number, followed: number | null): void;
  /** Draws the tags still up, through the map's camera. */
  draw(ctx: CanvasRenderingContext2D, now: number): void;
}

export function createCallouts(world: GeneratedWorld): Callouts {
  let shown: Callout[] = [];

  function noteYear(state: WorldState, now: number, followed: number | null): void {
    shown = shown.filter((c) => now - c.start < CALLOUT_SECONDS * 1000);
    // Wars fought this year: going on, or ended this year.
    const records = state.warRecords.filter((r) => (r.end === undefined || r.end === state.year) && (followed === null || r.id === followed));
    const news = records.flatMap((r) => warCallouts(state, r)).sort((a, b) => b.weight - a.weight)[0];
    if (!news) return;
    // A new moment at a place already tagged takes over that tag.
    const same = shown.findIndex((c) => c.cell === news.cell || c.title === news.title);
    if (same >= 0) shown.splice(same, 1);
    else if (shown.length >= CALLOUT_MAX) {
      // The oldest tag gives way, once it has been read for a moment or if this news is bigger.
      const oldest = shown[0]!;
      if (now - oldest.start < CALLOUT_MIN_SECONDS * 1000 && news.weight <= oldest.weight) return;
      shown.shift();
    }
    shown.push({ ...news, start: now });
  }

  function draw(ctx: CanvasRenderingContext2D, now: number): void {
    // The part of the map on screen, so a tag near its edge opens toward the middle.
    const t = ctx.getTransform();
    const view = { left: -t.e / t.a, top: -t.f / t.d, right: (ctx.canvas.width - t.e) / t.a, bottom: (ctx.canvas.height - t.f) / t.d };
    const grow = markScale(zoomOf(ctx));
    for (const c of shown) {
      const age = (now - c.start) / 1000;
      if (age >= CALLOUT_SECONDS) continue;
      const alpha = Math.min(1, (CALLOUT_SECONDS - age) / CALLOUT_FADE_SECONDS);
      const [x, y] = world.cells[c.cell]!.site;
      atMark(ctx, x, y, () => drawTag(ctx, c, x, y, alpha, view, grow));
    }
    ctx.globalAlpha = 1;
  }

  return { noteYear, draw };
}

/**
 * One tag: a short ink line from the place to a paper slip with a title and a line under it.
 * Sizes are in marker units; `grow` is how much larger they are on the map (markScale), to keep the tag on screen.
 */
function drawTag(ctx: CanvasRenderingContext2D, c: Callout, x: number, y: number, alpha: number, view: { left: number; top: number; right: number; bottom: number }, grow: number): void {
  ctx.globalAlpha = alpha;
  ctx.font = CALLOUT_TITLE_FONT;
  const titleWidth = ctx.measureText(c.title).width;
  ctx.font = CALLOUT_LINE_FONT;
  const lineWidth = ctx.measureText(c.line).width;
  const pad = CALLOUT_PAD;
  const width = Math.max(titleWidth, lineWidth) + pad * 2;
  const height = pad * 9;
  // Up and to the right of the place, unless that would leave the screen.
  const right = x + (CALLOUT_OFFSET + width) * grow < view.right ? 1 : -1;
  const up = y - (CALLOUT_OFFSET + height) * grow > view.top ? -1 : 1;
  const boxX = right > 0 ? x + CALLOUT_OFFSET : x - CALLOUT_OFFSET - width;
  const boxY = up < 0 ? y - CALLOUT_OFFSET - height : y + CALLOUT_OFFSET;

  ctx.strokeStyle = ATLAS_INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(right > 0 ? boxX : boxX + width, up < 0 ? boxY + height : boxY);
  ctx.stroke();

  ctx.fillStyle = CALLOUT_PAPER;
  ctx.fillRect(boxX, boxY, width, height);
  ctx.strokeRect(boxX, boxY, width, height);
  ctx.fillStyle = ATLAS_INK;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = CALLOUT_TITLE_FONT;
  ctx.fillText(c.title, boxX + pad, boxY + pad * 4);
  ctx.font = CALLOUT_LINE_FONT;
  ctx.fillText(c.line, boxX + pad, boxY + pad * 7.6);
}
