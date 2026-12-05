// The realm card (UI-IDEAS item 9): click a realm on the map for a small note beside the click,
// and its full card in the side panel's Realm tab. Screen only: it reads the world, never changes it.
import type { Nation, NationId, WorldState } from "../core/types";
import { FAITHS } from "../gen/params";
import { traits } from "../gen/races";
import { rulerName } from "../gen/rulers";
import { crownShares, isVassal, labelWord, type Rank } from "../render/titles";
import { greatName } from "./play";
import { realmSizes } from "./realmStats";
import { el } from "./dom";
import { warTitle, warYear, type PanelTab } from "./warRoom";
import { ordinal } from "./warStory";

/** What the card says about one realm: plain words and numbers, so it can be tested without a page. */
export interface RealmFacts {
  id: NationId;
  alive: boolean;
  color: string;
  /** "Kingdom of Calira", "Holy See of Kethar". */
  title: string;
  /** "Queen Ilthilien, a Conqueror, 14th year of her reign". */
  ruler: string;
  /** "Light Elves · the Silver Choir", and its priests if it is a Holy See. */
  people: string;
  /** Share of the land with its vassals', its own, and the most it has held (0..1). */
  share: number;
  ownShare: number;
  peak: number;
  stability: number;
  /** Share of its people who aren't of its ruling race (0..1). */
  foreignShare: number;
  overlord: string | null;
  vassals: string[];
  allies: string[];
  /** One line per war it leads on either side: "The Third Grim Rising (defending, 14th year)". */
  wars: string[];
  /** "Founded in year 0", and "fell in year 412" for a dead realm. */
  history: string;
}

/** What the card needs from the screen's own memory, which the world doesn't keep. */
export interface RealmContext {
  land: number;
  rankOf: (state: WorldState, nation: Nation) => Rank;
  peakOf: (id: NationId) => number;
}

/** Everything the card says about realm `id`, or null if there's no such realm. */
export function realmFacts(state: WorldState, id: NationId, context: RealmContext): RealmFacts | null {
  const nation = state.nations.get(id);
  if (!nation) return null;
  const name = (other: NationId) => state.nations.get(other)?.name ?? "a lost realm";
  const vassal = isVassal(state, nation);
  const shares = crownShares(state, context.land);
  const size = realmSizes(state).get(id);
  const ownShare = (size?.cells ?? 0) / context.land;
  const share = shares.get(id) ?? 0;

  const { ruler } = nation;
  const great = greatName(nation);
  const reign = state.year - ruler.crowned + 1;
  const her = ruler.female ? "her" : "his";
  const rulerLine = nation.alive
    ? `${rulerName(ruler, nation.race)}${great ? `, a ${great}` : ""}, ${ordinal(reign).toLowerCase()} year of ${her} reign`
    : `Its last ruler was ${rulerName(ruler, nation.race)}`;
  const faith = FAITHS[nation.faith as keyof typeof FAITHS]?.name ?? "no faith";
  const priests = nation.holySee !== undefined ? `, ruled by its priests since year ${nation.holySee}` : "";

  const wars = state.wars
    .filter((war) => war.joined === undefined && (war.attacker === id || war.defender === id))
    .map((war) => {
      const record = state.warRecords.find((r) => r.id === war.id);
      const role = war.attacker === id ? "attacking" : "defending";
      return record ? `${warTitle(record, state)} (${role}, ${warYear(state, record.start).toLowerCase()})` : `At war with ${name(war.attacker === id ? war.defender : war.attacker)}`;
    });

  return {
    id,
    alive: nation.alive,
    color: nation.color,
    title: `${labelWord(nation, context.rankOf(state, nation), vassal)} of ${nation.name}`,
    ruler: rulerLine,
    people: `${traits(nation.race).plural} · ${capitalize(faith)}${priests}`,
    share,
    ownShare,
    peak: Math.max(context.peakOf(id), share),
    stability: nation.stability,
    foreignShare: size?.foreignShare ?? 0,
    overlord: vassal ? name(nation.overlord!) : null,
    vassals: [...state.nations.values()].filter((n) => n.alive && n.overlord === id).map((n) => n.name),
    allies: state.alliances.filter((a) => a.a === id || a.b === id).map((a) => name(a.a === id ? a.b : a.a)),
    wars,
    history: `${foundedText(nation.founded)}${nation.parent !== undefined ? `, breaking away from ${name(nation.parent)}` : ""}${nation.alive ? "" : `; fell in year ${nation.fell ?? state.year}`}.`,
  };
}

/** "Founded in year 12", or for an old kingdom of the settled start, "Founded 200 years before the first year". */
export function foundedText(year: number): string {
  return year < 0 ? `Founded ${-year} years before the first year` : `Founded in year ${year}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "35%", or "under 1%" for a sliver. */
export function percentText(share: number): string {
  return share > 0 && share < 0.005 ? "under 1%" : `${Math.round(share * 100)}%`;
}

/** The land line: "35% of the land with its vassals (22% its own) · at most 38%". */
export function landText(facts: RealmFacts): string {
  const own = facts.vassals.length > 0 ? `${percentText(facts.share)} of the land with its vassals (${percentText(facts.ownShare)} its own)` : `${percentText(facts.ownShare)} of the land`;
  return facts.peak > facts.share + 0.005 ? `${own} · at most ${percentText(facts.peak)}` : own;
}

/** A labelled line of names, or "none". */
function namesLine(label: string, names: string[]): HTMLElement {
  const line = el("div", "realm-line");
  line.append(el("span", "realm-key", `${label} `), names.length > 0 ? names.join(", ") : "none");
  return line;
}

/** A thin bar for a share 0..1. */
function meter(share: number, color: string): HTMLElement {
  const bar = el("div", "realm-meter");
  const fill = el("i");
  fill.style.width = `${Math.round(Math.min(1, share) * 100)}%`;
  fill.style.background = color;
  bar.append(fill);
  return bar;
}

/** Read the selected city’s current occupation and legal ownership from the live map. */
export function cityPopup(state: WorldState, cell: number, districtSize: number, onRealm: () => void, closeNote: () => void): HTMLElement {
  const box = el("div", "realm-popup");
  const close = el("button", "realm-close", "×");
  close.title = "Close";
  close.addEventListener("click", closeNote);
  const name = state.cityNames.get(cell)!;
  const { owner, prevOwner, ownedSince, occupier } = state.state;
  const ruler = state.nations.get(owner[cell]!);
  const previous = state.nations.get(prevOwner[cell]!);
  const occupation = state.nations.get(occupier[cell]!);
  const since = ownedSince[cell]!;
  const tenure = since < 0 ? "since before year 0" : `since year ${since}`;
  box.append(close, el("div", "realm-popup-title", name));
  if (districtSize) box.append(el("div", "", `${ruler?.capital === cell ? "Capital" : "City"} · ${districtSize} land cells in its district`));
  else box.append(el("div", "", "Former city"));
  box.append(el("div", "", ruler ? `Held by ${ruler.name} ${tenure}.` : "Independent of any realm."));
  if (previous && previous !== ruler) box.append(el("div", "", `Previously held by ${previous.name}.`));
  if (occupation) box.append(el("div", "", `Occupied by ${occupation.name}.`));
  if (ruler) {
    const more = el("button", "realm-more", `View ${ruler.name} ›`);
    more.addEventListener("click", onRealm);
    box.append(more);
  }
  return box;
}

/** The small realm note beside the click. `onMore` opens the full card. */
export function realmPopup(facts: RealmFacts, onMore: () => void, onClose: () => void): HTMLElement {
  const box = el("div", "realm-popup");
  const close = el("button", "realm-close", "×");
  close.title = "Close";
  close.addEventListener("click", onClose);
  const head = el("div", "realm-popup-title", facts.title);
  box.append(close, head, el("div", "", facts.ruler), el("div", "", facts.people), el("div", "", landText(facts)));
  if (facts.overlord) box.append(el("div", "", `Serves ${facts.overlord}`));
  if (facts.wars.length > 0) box.append(el("div", "", facts.wars.length === 1 ? facts.wars[0]! : `${facts.wars.length} wars`));
  if (!facts.alive) box.append(el("div", "", facts.history));
  const more = el("button", "realm-more", "More in the side panel ›");
  more.addEventListener("click", onMore);
  box.append(more);
  return box;
}

/** The full card, for the side panel. */
export function realmSheet(facts: RealmFacts): HTMLElement {
  const box = el("div", "realm-sheet");
  const head = el("div", "realm-head");
  const seal = el("span", "realm-seal");
  seal.style.background = facts.color;
  head.append(seal, el("span", "realm-title", facts.title));
  box.append(head, el("div", "realm-sub", facts.ruler), el("div", "realm-sub", facts.people));

  const land = el("div", "realm-part");
  land.append(el("div", "realm-line", landText(facts)), meter(facts.share, facts.color));
  if (facts.alive) {
    land.append(el("div", "realm-line", `Stability ${percentText(facts.stability)}`), meter(facts.stability, "var(--gilt)"));
    land.append(el("div", "realm-line", `${percentText(facts.foreignShare)} of its people are of another race`));
  }
  box.append(land);

  const ties = el("div", "realm-part");
  if (facts.overlord) ties.append(namesLine("Serves", [facts.overlord]));
  ties.append(namesLine("Vassals", facts.vassals), namesLine("Allies", facts.allies));
  box.append(ties);

  const wars = el("div", "realm-part");
  wars.append(el("div", "realm-key", facts.wars.length > 0 ? "At war" : "At peace"));
  for (const war of facts.wars) wars.append(el("div", "realm-line", war));
  box.append(wars, el("div", "realm-part realm-key", facts.history));
  return box;
}

/** The Realm tab: the full card of the realm last clicked, kept up to date while it's open. */
export interface RealmTab extends PanelTab {
  /** Shows realm `id` (the tab itself is opened by the caller). */
  show(id: NationId, state: WorldState): void;
}

export function createRealmTab(box: HTMLElement, facts: (state: WorldState, id: NationId) => RealmFacts | null): RealmTab {
  let shown: NationId | null = null;
  const draw = (state: WorldState) => {
    const card = shown === null ? null : facts(state, shown);
    box.replaceChildren(card ? realmSheet(card) : el("div", "wars-empty", "Click a realm on the map to see its card."));
  };
  box.append(el("div", "wars-empty", "Click a realm on the map to see its card."));
  return {
    update: draw,
    opened() {},
    show(id, state) {
      shown = id;
      draw(state);
    },
  };
}
