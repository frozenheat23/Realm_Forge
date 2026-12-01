// The realm card (UI-IDEAS item 9): what it says about a realm, its vassals and its land.
import { describe, expect, it } from "vitest";
import { foundedText, landText, realmFacts, type RealmContext } from "../src/ui/realmCard";
import { makeNation, makeState, row } from "./tinyWorld";

/** Realm 1 holds three of five cells, its vassal realm 2 holds two; realm 1 once held four. */
function crownAndVassal() {
  const state = makeState(row(5), [1, 1, 1, 2, 2], [makeNation(1, 0, { name: "Calira" }), makeNation(2, 3, { name: "Fael", overlord: 1 })]);
  state.year = 40;
  const context: RealmContext = { land: 5, rankOf: () => 1, peakOf: (id) => (id === 1 ? 0.8 : 0) };
  return { state, context };
}

describe("the realm card", () => {
  it("counts a crown's vassals in its share, and remembers its peak", () => {
    const { state, context } = crownAndVassal();
    const facts = realmFacts(state, 1, context)!;
    expect(facts.share).toBeCloseTo(1);
    expect(facts.ownShare).toBeCloseTo(0.6);
    expect(facts.vassals).toEqual(["Fael"]);
    expect(landText(facts)).toBe("100% of the land with its vassals (60% its own)");
  });

  it("names a vassal's overlord, and its own land only", () => {
    const { state, context } = crownAndVassal();
    const facts = realmFacts(state, 2, context)!;
    expect(facts.overlord).toBe("Calira");
    expect(landText(facts)).toBe("40% of the land");
  });

  it("tells the ruler's year of reign", () => {
    const { state, context } = crownAndVassal();
    state.nations.get(1)!.ruler.crowned = 38;
    expect(realmFacts(state, 1, context)!.ruler).toBe("King Testa, third year of his reign");
  });

  it("shows a peak only when the realm has shrunk from it", () => {
    const { state, context } = crownAndVassal();
    state.state.owner[3] = 3;
    state.state.owner[4] = 3;
    state.nations.set(3, makeNation(3, 3, { name: "Grim" }));
    state.nations.get(2)!.alive = false; // Grim took all of Fael
    expect(landText(realmFacts(state, 1, context)!)).toBe("60% of the land · at most 80%");
  });

  it("words the founding of an old kingdom of the settled start", () => {
    expect(foundedText(12)).toBe("Founded in year 12");
    expect(foundedText(-200)).toBe("Founded 200 years before the first year");
  });
});
