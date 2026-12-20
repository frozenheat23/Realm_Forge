// The War Room (M16, docs/systems/warroom.md): the side panel's tabs, the list of
// wars going on, past wars, and the report of a war. Only reads the world.
import type { NationId, WarRecord, WorldState } from "../core/types";
import { rulerName } from "../gen/rulers";
import { menText } from "../sim/events";
import { SIM } from "../sim/params";
import { sideOf } from "../sim/warRecords";
import { battlePlace } from "../sim/battle";
import { WAR_ROW_ENDED_SECONDS } from "./config";
import { supplyStatus } from "../sim/supply";
import { fallbackPath, portraitPath } from "./portraits";
import { el } from "./dom";
import { ordinal, warName } from "./warStory";

export type Tab = "wars" | "past" | "log" | "sandbox" | "play" | "realm";

export interface WarRoom {
  /** Brings the lists up to date (after each year, or when following changes). */
  update(state: WorldState): void;
  /** Opens the report of a war in the Wars tab. */
  showReport(record: WarRecord, state: WorldState): void;
  showTab(tab: Tab): void;
}

/** Every nation fighting in a war, allies included. */
export function nationsOf(record: WarRecord): NationId[] {
  return [record.attacker, record.defender, ...record.allies.map((a) => a.nation)];
}

/** "The Kethar–Velmora War", "The Third Kethar–Velmora War", "The Dolgrim Rising" (ui/warStory.ts). */
export function warTitle(record: WarRecord, state: WorldState): string {
  const name = warName(state, record);
  return name.charAt(0).toUpperCase() + name.slice(1);
}

const GOALS: Record<WarRecord["goal"], string> = { conquer: "Conquest", reclaim: "Reclaiming lost lands", raid: "Raid", support: "Support", independence: "Independence" };
const ENDINGS: Record<NonNullable<WarRecord["outcome"]>["how"], string> = {
  goal: "the attacker took what it went to war for",
  decisive: "won on the field",
  exhausted: "the fighting wore one side out",
  "too long": "it dragged on until both gave up",
  "side fell": "one side fell",
  imposed: "the gods imposed peace",
  terms: "the losing side sued for peace",
  "one crown": "both sides came to serve one crown",
};

const nameOf = (state: WorldState, id: NationId) => state.nations.get(id)?.name ?? "?";
const colorOf = (state: WorldState, id: NationId) => state.nations.get(id)?.color ?? "#777";
/** Event text without its "Year 412: " start. */
const sentence = (text: string) => text.replace(/^Year -?\d+: /, "");

function swatch(state: WorldState, id: NationId): HTMLElement {
  const s = el("span", "sw");
  s.style.background = colorOf(state, id);
  return s;
}

/** "Fifth year" of a war that began in `start`. */
export function warYear(state: WorldState, start: number): string {
  return `${ordinal(state.year - start + 1)} year`;
}

/**
 * Faces already drawn, by war, realm and picture. At speed the war list is redrawn every year;
 * a brand-new image had no time to load before the next redraw, so its frame stayed empty.
 * Reusing the frame keeps the loaded picture.
 */
const drawnFaces = new Map<string, HTMLElement>();
/** Past this many, the store of drawn faces starts again (old wars' faces are not needed). */
const DRAWN_FACES_MAX = 200;

/**
 * A small cutout of a realm's ruler, framed in the realm's color, so a war reads as one face against another.
 * Shows the ruler of today, so it is only used for wars still being fought.
 */
function face(state: WorldState, id: NationId, warId: number): HTMLElement {
  const nation = state.nations.get(id);
  if (!nation) return swatch(state, id);
  const title = `${rulerName(nation.ruler, nation.race)} of ${nation.name}`;
  const key = `${warId}|${id}|${portraitPath(nation.race, nation.ruler)}|${nation.color}|${title}`;
  const drawn = drawnFaces.get(key);
  if (drawn) return drawn;
  if (drawnFaces.size >= DRAWN_FACES_MAX) drawnFaces.clear();
  // The frame is a small window; the picture inside is larger and shifted so only the face shows (sizes in ui/style.css).
  const frame = el("span", "face");
  drawnFaces.set(key, frame);
  frame.title = title;
  frame.style.borderColor = nation.color;
  const img = el("img");
  img.alt = "";
  // A great ruler's own picture may be missing: fall back to the ordinary one.
  img.onerror = () => {
    img.onerror = null;
    img.src = fallbackPath(nation.race, nation.ruler);
  };
  img.src = portraitPath(nation.race, nation.ruler);
  frame.append(img);
  return frame;
}

/** "Kethar ⚔ Velmora (+2 allies)" with color swatches, or with the rulers' faces (`faces`, for wars going on now). */
export function sides(record: WarRecord, state: WorldState, faces = false): HTMLElement {
  const mark = (state: WorldState, id: NationId) => (faces ? face(state, id, record.id) : swatch(state, id));
  const row = el("div", faces ? "war-sides with-faces" : "war-sides");
  const allies = (side: "attack" | "defend") => record.allies.filter((a) => a.side === side).length;
  const more = (n: number) => (n > 0 ? el("span", "allies", `+${n}`) : el("span"));
  row.append(
    mark(state, record.attacker),
    nameOf(state, record.attacker),
    more(allies("attack")),
    el("span", "vs", "vs"),
    mark(state, record.defender),
    nameOf(state, record.defender),
    more(allies("defend")),
  );
  return row;
}

/** A bar from the defender's win (left) to the attacker's (right), filled toward whoever leads. */
export function scoreBar(state: WorldState, record: WarRecord, score: number): HTMLElement {
  const bar = el("div", "score");
  const share = Math.max(-1, Math.min(1, score / SIM.PEACE_SCORE));
  const fill = el("div", "fill");
  fill.style.background = colorOf(state, share >= 0 ? record.attacker : record.defender);
  fill.style.left = `${50 + Math.min(0, share) * 50}%`;
  fill.style.width = `${Math.abs(share) * 50}%`;
  bar.append(fill, el("div", "mid"));
  return bar;
}

/** Soldiers each side has in the field in this war, allies included. */
function inTheField(state: WorldState, record: WarRecord): { attack: number; defend: number } {
  const wars = new Set(state.wars.filter((w) => w.id === record.id || w.joined === record.id).map((w) => w.id));
  const field = { attack: 0, defend: 0 };
  for (const army of state.armies) if (wars.has(army.war)) field[sideOf(record, army.owner)] += army.size;
  return field;
}

/** What the ledger shows of one side's army in a war; null when it has no army in the field. */
interface ArmyFacts {
  general: string;
  /** "12 victories", or "" before its first. */
  wins: string;
  supplied: boolean;
  morale: string;
  /** "64%, assaulting", or "" when it besieges nothing. */
  siege: string;
}
function armyFacts(state: WorldState, warId: number, nation: NationId): ArmyFacts | null {
  const army = state.armies.find((a) => a.war === warId && a.owner === nation);
  if (!army) return null;
  const general = army.general;
  const confidence = general?.boldness ?? 1;
  const temperament = confidence < 1 ? "cautious" : confidence > 1 ? "bold" : "measured";
  const wins = general && general.wins > 0 ? `${general.wins} victor${general.wins === 1 ? "y" : "ies"}` : "";
  const progress = state.state.siege[army.cell]!;
  const siege = progress > 0 && state.state.owner[army.cell] !== nation
    ? `${Math.round(progress * 100)}%, ${army.siegeMode === "assault" ? "assaulting" : "waiting"}` : "";
  return {
    general: general ? `${general.name}, ${temperament}` : "none",
    wins,
    supplied: supplyStatus(state, army).connected,
    morale: `${Math.round(army.morale * 100)}%`,
    siege,
  };
}

/**
 * A war going on now as a ledger: one row per matter, the attacker's side in the left column
 * and the defender's in the right, so each number sits under its own side.
 */
function ledger(state: WorldState, warId: number, record: WarRecord, field: { attack: number; defend: number }): HTMLTableElement {
  const table = el("table", "ledger");
  const a = armyFacts(state, warId, record.attacker);
  const d = armyFacts(state, warId, record.defender);
  /** One row: what it is, then each side's cell (text, an optional small second line, red when it's bad news). */
  type Cell = { text: string; small?: string; bad?: boolean };
  const row = (what: string, left: Cell, right: Cell) => {
    const tr = el("tr");
    const cell = (c: Cell, className: string) => {
      const td = el("td", `${className}${c.bad ? " bad" : ""}`, c.text);
      if (c.small) td.append(el("small", "", c.small));
      return td;
    };
    tr.append(el("td", "what", what), cell(left, "side-a"), cell(right, "side-d"));
    table.append(tr);
  };
  const none: Cell = { text: "no army in the field" };
  row("Strength", { text: menText(field.attack) }, { text: menText(field.defend) });
  row("Fallen", { text: menText(record.fallen.attack), bad: record.fallen.attack > record.fallen.defend }, { text: menText(record.fallen.defend), bad: record.fallen.defend > record.fallen.attack });
  if (!a && !d) return table;
  row("General", a ? { text: a.general, small: a.wins } : none, d ? { text: d.general, small: d.wins } : none);
  const supply = (f: ArmyFacts | null): Cell => (f ? (f.supplied ? { text: "supplied" } : { text: "cut off, foraging", bad: true }) : { text: "" });
  row("Supply", supply(a), supply(d));
  row("Morale", { text: a?.morale ?? "" }, { text: d?.morale ?? "" });
  if (a?.siege || d?.siege) row("Siege", { text: a?.siege ?? "" }, { text: d?.siege ?? "" });
  return table;
}

/**
 * The latest news of a war going on, for its row in the list: "Year 317: Mogmar routs the host of Qaruun
 * at the Battle of Barbek." A turning point (a capital or city taken, a storming) beats a battle of the same year.
 */
export function latestNews(record: WarRecord, state: WorldState): string {
  const moment = record.moments.filter((m) => m.kind !== "joined" && m.kind !== "rout").at(-1);
  const battle = record.battles.at(-1);
  if (moment && (!battle || moment.year >= battle.year)) return `Year ${moment.year}: ${moment.text}`;
  if (battle) {
    const verb = battle.routed ? "routs" : "beats back";
    return `Year ${battle.year}: ${nameOf(state, battle.winner)} ${verb} the host of ${nameOf(state, battle.loser)} ${battlePlace(state, battle.cell)}.`;
  }
  const quiet = state.year - record.start;
  return quiet === 0 ? "No fighting yet." : `No battle in ${quiet} year${quiet === 1 ? "" : "s"} of war.`;
}

/** The score line of a war, drawn small. */
function sparkline(scores: number[]): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const width = 300;
  const height = 60;
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("preserveAspectRatio", "none");
  const mid = document.createElementNS(ns, "line");
  mid.setAttribute("x1", "0");
  mid.setAttribute("x2", String(width));
  mid.setAttribute("y1", String(height / 2));
  mid.setAttribute("y2", String(height / 2));
  const line = document.createElementNS(ns, "polyline");
  const points = [0, ...scores].map((s, i, all) => {
    const x = (i / Math.max(1, all.length - 1)) * width;
    const y = height / 2 - Math.max(-1, Math.min(1, s / SIM.PEACE_SCORE)) * (height / 2 - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  line.setAttribute("points", points.join(" "));
  line.setAttribute("fill", "none"); // colors from ui/style.css
  line.setAttribute("stroke-width", "2");
  line.setAttribute("vector-effect", "non-scaling-stroke");
  svg.append(mid, line);
  return svg;
}

/** The report of a war, ongoing or over. */
export function reportOf(record: WarRecord, state: WorldState): HTMLElement {
  const box = el("div", "report");
  box.append(el("h3", "", warTitle(record, state)));
  const years = record.end === undefined ? `since year ${record.start} (${state.year - record.start} years so far)` : `years ${record.start}–${record.end}`;
  box.append(el("div", "years", years));
  box.append(sides(record, state));

  const declared = state.events.find((e) => e.type === "war" && e.year === record.start && e.actors[0] === record.attacker && e.actors[1] === record.defender);
  const facts = el("dl");
  const fact = (term: string, value: string) => facts.append(el("dt", "", term), el("dd", "", value));
  if (declared) fact("Began", sentence(declared.text));
  if (record.allies.length > 0) {
    fact("Allies", record.allies.map((a) => `${nameOf(state, a.nation)} (${a.side === "attack" ? nameOf(state, record.attacker) : nameOf(state, record.defender)}'s side)`).join(", "));
  }
  if (record.outcome) {
    fact("Ended", sentence(record.outcome.text));
    fact("How", ENDINGS[record.outcome.how]);
    if (record.outcome.cells > 0) fact("Land", `${record.outcome.cells} land cell${record.outcome.cells === 1 ? "" : "s"} changed hands`);
  }
  const won = { attack: 0, defend: 0 };
  for (const b of record.battles) won[sideOf(record, b.winner)]++;
  fact("Battles", record.battles.length === 0 ? "none" : `${record.battles.length}: ${won.attack} won by ${nameOf(state, record.attacker)}'s side, ${won.defend} by ${nameOf(state, record.defender)}'s`);
  fact("Fallen", `${menText(record.fallen.attack)} on ${nameOf(state, record.attacker)}'s side, ${menText(record.fallen.defend)} on ${nameOf(state, record.defender)}'s`);
  box.append(facts);

  if (record.scores.length > 0) {
    box.append(el("h4", "", "The score, year by year"), sparkline(record.scores));
  }
  if (record.moments.length > 0) {
    box.append(el("h4", "", "Turning points"));
    const list = el("ul");
    for (const m of record.moments) list.append(el("li", "", `Year ${m.year}: ${m.text}`));
    box.append(list);
  }
  return box;
}

type Sort = "newest" | "longest" | "bloodiest" | "land";
const SORTS: [Sort, string][] = [
  ["newest", "Newest"],
  ["longest", "Longest"],
  ["bloodiest", "Bloodiest"],
  ["land", "Most land"],
];
const sortKey: Record<Sort, (r: WarRecord) => number> = {
  newest: (r) => r.end ?? 0,
  longest: (r) => (r.end ?? 0) - r.start,
  bloodiest: (r) => r.fallen.attack + r.fallen.defend,
  land: (r) => r.outcome?.cells ?? 0,
};
/** Most past wars the list shows at once. */
const PAST_SHOWN = 150;

/** What the panel needs from a tab that lives in its own file: the Sandbox (M17, `ui/sandbox.ts`) and Play (M20, `ui/play.ts`). */
export interface PanelTab {
  update(state: WorldState): void;
  /** The tab was opened. */
  opened(): void;
}

/**
 * Builds the panel. `onFollow` runs with a war's id when a war going on is clicked,
 * or null to stop following.
 */
export function createWarRoom(panel: HTMLElement, followed: () => number | null, onFollow: (id: number | null) => void, others: { sandbox: PanelTab; play: PanelTab; realm: PanelTab }): WarRoom {
  const tab = (id: string) => panel.querySelector<HTMLElement>(`#tab-${id}`)!;
  const tabs = { wars: tab("wars"), past: tab("past"), log: tab("log"), sandbox: tab("sandbox"), play: tab("play"), realm: tab("realm") };
  const buttons = [...panel.querySelectorAll<HTMLButtonElement>(".tabs button")];
  let shown: Tab = "wars";
  let report: { record: WarRecord } | null = null;
  let sort: Sort = "newest";
  let pastDrawn = "";
  let lastState: WorldState | null = null;
  /** Wars listed as going on at the last drawing, and when (performance.now) each war since ended was first seen over. */
  let shownWars = new Set<number>();
  const endedAt = new Map<number, number>();

  const showTab = (tab: Tab) => {
    shown = tab;
    for (const [name, section] of Object.entries(tabs)) section.classList.toggle("shown", name === tab);
    for (const b of buttons) b.classList.toggle("active", b.dataset.tab === tab);
    if (tab === "sandbox" || tab === "play" || tab === "realm") others[tab].opened();
    if (lastState) room.update(lastState);
  };
  for (const b of buttons) b.addEventListener("click", () => showTab(b.dataset.tab as Tab));

  function drawWars(state: WorldState): void {
    const box = tabs.wars;
    box.replaceChildren();
    if (report) {
      const head = el("div", "room-head", "War report");
      const back = el("button", "", "Back to wars");
      back.addEventListener("click", () => {
        report = null;
        drawWars(state);
      });
      head.append(back);
      box.append(head, reportOf(report.record, state));
      return;
    }
    const following = followed();
    if (following !== null) {
      const head = el("div", "room-head", "Following a war");
      const stop = el("button", "", "Stop following");
      stop.addEventListener("click", () => onFollow(null));
      head.append(stop);
      box.append(head);
    }
    // Wars that just ended stay a moment, marked as over, so the rows below don't jump up under the mouse.
    const now = performance.now();
    const going = new Map(state.wars.filter((w) => w.joined === undefined).map((w) => [w.id, w]));
    for (const id of shownWars) {
      if (!going.has(id) && !endedAt.has(id)) endedAt.set(id, now);
    }
    for (const [id, at] of endedAt) if (now - at > WAR_ROW_ENDED_SECONDS * 1000) endedAt.delete(id);
    shownWars = new Set(going.keys());
    // Oldest war first, so each keeps its place as years go by and new wars join at the bottom.
    const records = state.warRecords
      .filter((r) => going.has(r.id) || (endedAt.has(r.id) && r.outcome !== undefined))
      .sort((a, b) => a.start - b.start || a.id - b.id);
    if (records.length === 0) {
      box.append(el("div", "wars-empty", "The realms are at peace."));
      return;
    }
    for (const record of records) {
      const war = going.get(record.id);
      if (!war) {
        // Just ended: clicking it opens its report.
        const row = el("div", "war-row ended");
        row.title = "Read the report";
        row.addEventListener("click", () => room.showReport(record, state));
        row.append(
          el("div", "war-name", warTitle(record, state)),
          sides(record, state),
          el("div", "war-latest", `Over: ${sentence(record.outcome!.text)}`),
        );
        box.append(row);
        continue;
      }
      const isFollowed = following === war.id;
      const row = el("div", `war-row${isFollowed ? " followed" : ""}`);
      row.title = isFollowed ? "Following this war" : "Follow this war, and see its ledger";
      row.addEventListener("click", () => onFollow(war.id));
      row.append(
        el("div", "war-name", warTitle(record, state)),
        el("div", "war-meta", `${GOALS[record.goal]} · ${warYear(state, record.start)} · ${record.battles.length} battle${record.battles.length === 1 ? "" : "s"}`),
        sides(record, state, true),
        scoreBar(state, record, war.score),
        el("div", "war-latest", latestNews(record, state)),
      );
      // Only the war you follow opens its full ledger, so several wars fit on the page.
      if (isFollowed) row.append(ledger(state, war.id, record, inTheField(state, record)));
      box.append(row);
    }
  }

  function drawPast(state: WorldState): void {
    const over = state.warRecords.filter((r) => r.outcome !== undefined);
    const key = `${over.length}-${sort}`;
    if (key === pastDrawn) return; // nothing new since last time
    pastDrawn = key;
    const box = tabs.past;
    box.replaceChildren();
    const bar = el("div", "sort");
    for (const [name, label] of SORTS) {
      const b = el("button", name === sort ? "active" : "", label);
      b.addEventListener("click", () => {
        sort = name;
        drawPast(state);
      });
      bar.append(b);
    }
    box.append(bar);
    if (over.length === 0) {
      box.append(el("div", "wars-empty", "No war has ended yet."));
      return;
    }
    const list = [...over].sort((a, b) => sortKey[sort](b) - sortKey[sort](a) || b.id - a.id).slice(0, PAST_SHOWN);
    for (const record of list) {
      const row = el("div", "war-row");
      row.title = "Read the report";
      row.addEventListener("click", () => room.showReport(record, state));
      row.append(sides(record, state), el("div", "war-name", warTitle(record, state)), el("div", "war-meta", `Years ${record.start}–${record.end} · ${sentence(record.outcome!.text)}`));
      box.append(row);
    }
    if (over.length > PAST_SHOWN) box.append(el("div", "room-note", `${over.length - PAST_SHOWN} more not shown.`));
  }

  const room: WarRoom = {
    update(state) {
      lastState = state;
      if (shown === "wars") drawWars(state);
      if (shown === "past") drawPast(state);
      if (shown === "sandbox" || shown === "play" || shown === "realm") others[shown].update(state);
    },
    showReport(record, state) {
      report = { record };
      if (shown !== "wars") showTab("wars");
      else drawWars(state);
    },
    showTab,
  };
  showTab("wars");
  return room;
}
