// Following the action at 5× and 10×: each war's latest news in the Wars list, and the
// tags on the map naming a war's big moments (render/callouts.ts).
import { describe, expect, it } from "vitest";
import type { WarRecord } from "../src/core/types";
import { battleTitle, warCallouts } from "../src/render/callouts";
import { latestNews } from "../src/ui/warRoom";
import { makeNation, makeState, row } from "./tinyWorld";

/** Mogmar (1) at war with Qaruun (2); cell 3 is the city of Barbek. */
function world() {
  const state = makeState(row(6), [1, 1, 1, 2, 2, 2], [makeNation(1, 0, { name: "Mogmar" }), makeNation(2, 5, { name: "Qaruun" })]);
  state.cityNames.set(3, "Barbek");
  state.year = 20;
  return state;
}

function record(extra: Partial<WarRecord> = {}): WarRecord {
  return { id: 1, attacker: 1, defender: 2, allies: [], goal: "conquer", start: 15, scores: [], battles: [], fallen: { attack: 0, defend: 0 }, moments: [], ...extra };
}

describe("a war's latest news", () => {
  it("tells the latest battle, with where it was fought", () => {
    const state = world();
    const r = record({ battles: [{ year: 19, cell: 3, winner: 1, loser: 2, lost: 10, routed: true }] });
    expect(latestNews(r, state)).toBe("Year 19: Mogmar routs the host of Qaruun at the Battle of Barbek.");
  });

  it("puts a city taken ahead of a battle in the same year", () => {
    const state = world();
    const r = record({
      battles: [{ year: 20, cell: 3, winner: 1, loser: 2, lost: 10, routed: false }],
      moments: [{ year: 20, kind: "city", cell: 3, text: "Mogmar occupies Barbek." }],
    });
    expect(latestNews(r, state)).toBe("Year 20: Mogmar occupies Barbek.");
  });

  it("says so when a war has had no battle", () => {
    expect(latestNews(record(), world())).toBe("No battle in 5 years of war.");
    expect(latestNews(record({ start: 20 }), world())).toBe("No fighting yet.");
  });
});

describe("battle callouts", () => {
  it("names a battle after its city, or its ground", () => {
    expect(battleTitle("at the Battle of Barbek")).toBe("Battle of Barbek");
    expect(battleTitle("in the hills of Krash")).toBe("Battle in the hills of Krash");
  });

  it("tags a capital taken over the city taken at the same place", () => {
    const state = world();
    const r = record({
      moments: [
        { year: 20, kind: "city", cell: 3, text: "Mogmar occupies Barbek." },
        { year: 20, kind: "capital", cell: 3, capitalOf: 2, text: "Mogmar takes the capital of Qaruun, Barbek." },
      ],
    });
    const tags = warCallouts(state, r);
    expect(tags).toHaveLength(1);
    expect(tags[0]!.title).toBe("Barbek falls");
  });

  it("tags routs and a war's bloodiest battle so far, but not an ordinary battle or an old one", () => {
    const state = world();
    const battle = (year: number, cell: number, lost: number, routed = false) => ({ year, cell, winner: 1, loser: 2, lost, routed });
    // Three earlier battles, then this year: a rout at Barbek and a bloodier-than-ever clash at cell 4.
    const r = record({ battles: [battle(17, 1, 5), battle(18, 2, 9), battle(19, 4, 50, true), battle(20, 3, 3, true), battle(20, 4, 60)] });
    const tags = warCallouts(state, r);
    expect(tags.map((t) => t.cell).sort()).toEqual([3, 4]);
    expect(tags.find((t) => t.cell === 3)!.line).toBe("Mogmar routs Qaruun · 60,000 fell");
    // An ordinary battle this year (not a rout, not the bloodiest) gets no tag.
    const quiet = record({ battles: [battle(17, 1, 50), battle(18, 2, 9), battle(20, 4, 10)] });
    expect(warCallouts(state, quiet)).toEqual([]);
  });
});
