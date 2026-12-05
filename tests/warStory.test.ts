// Story pass 1 (docs/STORY-IDEAS.md, tier 1): wars named in series, their memory and cost,
// successors that keep their parent's name, and a chronicle without ordinary deaths.
import { describe, expect, it } from "vitest";
import type { SimEvent, WarRecord } from "../src/core/types";
import { successorName } from "../src/sim/rebellion";
import { createHeadlines } from "../src/ui/headlines";
import { lastTime, ordinal, tellEvent, warCost, warName } from "../src/ui/warStory";
import { makeNation, makeState, row } from "./tinyWorld";

/** Kethar (1) and Velmora (2), with Dolgrim (3), a vassal of Kethar. */
function world() {
  return makeState(row(6), [1, 1, 2, 2, 3, 3], [makeNation(1, 0, { name: "Kethar" }), makeNation(2, 2, { name: "Velmora" }), makeNation(3, 4, { name: "Dolgrim" })]);
}

function record(id: number, attacker: number, defender: number, start: number, extra: Partial<WarRecord> = {}): WarRecord {
  return { id, attacker, defender, allies: [], goal: "conquer", start, scores: [], battles: [], fallen: { attack: 0, defend: 0 }, moments: [], ...extra };
}

describe("war names", () => {
  it("counts in words, then in numbers", () => {
    expect(ordinal(3)).toBe("Third");
    expect(ordinal(11)).toBe("11th");
    expect(ordinal(22)).toBe("22nd");
  });

  it("names a series after its first war, and a vassal's rising after the vassal", () => {
    const state = world();
    state.warRecords.push(
      record(1, 1, 2, 10, { end: 15, outcome: { how: "decisive", winner: 2, raid: false, cells: 4, wholeRealm: false, text: "Year 15: Velmora defeats Kethar, taking 4 provinces." } }),
      record(2, 2, 1, 40),
      record(3, 3, 1, 50, { goal: "independence" }),
    );
    expect(warName(state, state.warRecords[0]!)).toBe("the Kethar–Velmora War");
    expect(warName(state, state.warRecords[1]!)).toBe("the Second Kethar–Velmora War");
    expect(warName(state, state.warRecords[2]!)).toBe("the Dolgrim Rising");
    expect(lastTime(state, state.warRecords[1]!)).toBe("Velmora took 4 land cells from Kethar in the last, in 15.");
  });

  it("tells a declaration with its name and the last war, and a peace with its cost", () => {
    const state = world();
    const peace = "Year 15: Velmora defeats Kethar, taking 4 provinces.";
    state.warRecords.push(
      record(1, 1, 2, 10, { end: 15, fallen: { attack: 30, defend: 20 }, battles: [{ year: 12, cell: 1, winner: 2, loser: 1, lost: 50, routed: false }], outcome: { how: "decisive", winner: 2, raid: false, cells: 4, wholeRealm: false, text: peace } }),
      record(2, 1, 2, 40),
    );
    const declared: SimEvent = { year: 40, type: "war", actors: [1, 2], text: "Year 40: Kethar declares war on Velmora to reclaim its lost lands." };
    expect(tellEvent(state, declared)).toBe(
      "Year 40: Kethar declares war on Velmora to reclaim its lost lands: the Second Kethar–Velmora War. Velmora took 4 land cells from Kethar in the last, in 15.",
    );
    expect(tellEvent(state, declared, true)).toBe("Year 40: Kethar declares war on Velmora to reclaim its lost lands: the Second Kethar–Velmora War.");
    // The first war of a pair is not named on its own; its peace still says what it cost.
    const ended: SimEvent = { year: 15, type: "peace", actors: [2, 1], text: peace };
    expect(tellEvent(state, ended)).toBe(`${peace} ${warCost(state, state.warRecords[0]!)}`);
    expect(warCost(state, state.warRecords[0]!)).toMatch(/^The war lasted 5 years: 1 battle, [\d,]+ soldiers lost\.$/);
    expect(tellEvent(state, ended, true)).toBe(peace);
  });

  it("leaves other events as they are", () => {
    const state = world();
    const founded: SimEvent = { year: 3, type: "founded", actors: [1], text: "Year 3: Kethar rises." };
    expect(tellEvent(state, founded)).toBe(founded.text);
  });
});

describe("successor names", () => {
  it("takes the side of the old realm, or Free for the ruling people breaking away", () => {
    const state = world();
    const kethar = state.nations.get(1)!;
    // Cell 5 lies east of Kethar's capital (cell 0) on the row.
    expect(successorName(state, kethar, 5, "pretender")).toBe("East Kethar");
    expect(successorName(state, kethar, 5, "revolt")).toBe("Free Kethar");
  });

  it("falls back to a new name when the name is taken or the parent is a successor itself", () => {
    const state = world();
    state.nations.get(2)!.name = "East Kethar";
    expect(successorName(state, state.nations.get(1)!, 5, "pretender")).toBeUndefined();
    expect(successorName(state, state.nations.get(2)!, 5, "pretender")).toBeUndefined();
  });
});

describe("chronicle", () => {
  it("leaves out an ordinary ruler's death, though the banner shows it", () => {
    const state = world();
    for (const n of state.nations.values()) n.area = 2;
    const headlines = createHeadlines(6);
    headlines.noteYear(state, [], 0);
    const kethar = state.nations.get(1)!;
    kethar.ruler = { ...kethar.ruler, name: "Berin", crowned: state.year };
    expect(headlines.noteYear(state, [], 1000)).toBeNull();
    expect(headlines.current(1001, true)?.text).toContain("dies after");
  });
});
