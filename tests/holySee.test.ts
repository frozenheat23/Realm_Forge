// Holy See and faith-line revolts (docs/systems/faith.md): after a great Prophet, a realm of one
// faith may hand its throne to the priests; revolts keep to one people and one faith.
import { describe, expect, it } from "vitest";
import { createRng } from "../src/core/rng";
import { Faith, RulerType } from "../src/core/types";
import { TEMPLE_DYNASTY } from "../src/gen/params";
import { rulerName } from "../src/gen/rulers";
import { labelWord } from "../src/render/titles";
import { everyoneAI } from "../src/sim/ai/default";
import { applyAdoptFaith, holySeeOffered, holySees } from "../src/sim/faith";
import { SIM } from "../src/sim/params";
import { floodFill } from "../src/sim/rebellion";
import { updateStability } from "../src/sim/stability";
import { succession } from "../src/sim/succession";
import { makeNation, makeState, row } from "./tinyWorld";

/** Kethar holds four cells of the Radiant Covenant; `others` of them (from the far end) hold the Bone Drums. */
function kethar(others = 0) {
  const state = makeState(row(4), [1, 1, 1, 1], [makeNation(1, 0, { name: "Kethar" })], [1, 1, 1, 1]);
  for (let i = 0; i < others; i++) state.state.faith[3 - i] = Faith.BoneDrums;
  state.year = 100;
  return state;
}

/** Runs `fn` with the AI always proclaiming a Holy See when it may. */
function alwaysProclaim<T>(fn: () => T): T {
  const old = SIM.HOLY_SEE_CHANCE;
  SIM.HOLY_SEE_CHANCE = 1;
  try {
    return fn();
  } finally {
    SIM.HOLY_SEE_CHANCE = old;
  }
}

describe("becoming a Holy See", () => {
  it("is offered while a great Prophet reigns over a realm of one faith", () => {
    const state = kethar();
    const realm = state.nations.get(1)!;
    expect(holySeeOffered(state, realm)).toBe(false); // no Prophet yet
    realm.ruler.great = RulerType.Prophet;
    expect(holySeeOffered(state, realm)).toBe(true);
  });

  it("stays offered for a while after the Prophet dies, then lapses", () => {
    const state = kethar();
    const realm = state.nations.get(1)!;
    realm.prophetDied = state.year - SIM.HOLY_SEE_YEARS;
    expect(holySeeOffered(state, realm)).toBe(true);
    realm.prophetDied = state.year - SIM.HOLY_SEE_YEARS - 1;
    expect(holySeeOffered(state, realm)).toBe(false);
  });

  it("not when too many of its people hold another faith", () => {
    const state = kethar(1); // 75% of one faith, below HOLY_SEE_SHARE
    state.nations.get(1)!.ruler.great = RulerType.Prophet;
    expect(holySeeOffered(state, state.nations.get(1)!)).toBe(false);
  });

  it("is proclaimed by the Prophet, and logged", () => {
    const state = kethar();
    const realm = state.nations.get(1)!;
    realm.ruler.great = RulerType.Prophet;
    const events = alwaysProclaim(() => holySees(state, createRng("holy"), everyoneAI));
    expect(realm.holySee).toBe(100);
    expect(events[0]!.text).toBe("Year 100: Prophet Testa proclaims Kethar a Holy See: from now on the priests of the Radiant Covenant choose its rulers.");
    expect(labelWord(realm, 1, false)).toBe("Holy See");
    expect(labelWord(realm, 1, true)).toBe("March"); // a vassal is still called one
  });
});

describe("a Holy See", () => {
  it("passes the throne to a priest, with no new house", () => {
    const state = kethar();
    const realm = state.nations.get(1)!;
    realm.holySee = 50;
    realm.ruler.ends = state.year;
    const stability = realm.stability;
    succession(state, createRng("priests"), everyoneAI);
    expect(realm.ruler.dynasty).toBe(TEMPLE_DYNASTY);
    if (realm.ruler.great === undefined) expect(rulerName(realm.ruler, realm.race)).toMatch(/^High Priest(ess)? /);
    expect(realm.stability).toBeGreaterThanOrEqual(stability - SIM.CRISIS_STAB_HIT); // no lost-dynasty hit, at most a schism
  });

  it("recovers stability faster than a crown", () => {
    const state = makeState(row(2), [1, 2], [makeNation(1, 0, { stability: 0.5 }), makeNation(2, 1, { stability: 0.5, holySee: 0 })]);
    updateStability(state);
    expect(state.nations.get(2)!.stability).toBeGreaterThan(state.nations.get(1)!.stability);
  });

  it("loses its priests once its faith falls to a minority", () => {
    const state = kethar(3);
    const realm = state.nations.get(1)!;
    realm.holySee = 50;
    const events = holySees(state, createRng("end"), everyoneAI);
    expect(realm.holySee).toBeUndefined();
    expect(events[0]!.text).toContain("the priests of Kethar lose the throne");
  });

  it("casts off its priests when it takes up another faith", () => {
    const state = kethar(3);
    const realm = state.nations.get(1)!;
    realm.holySee = 50;
    const result = applyAdoptFaith(state, { kind: "adoptFaith", nation: 1, faith: Faith.BoneDrums });
    expect(result.ok && result.events[0]!.text).toBe("Year 100: Kethar casts off the priests of the Radiant Covenant.");
    expect(realm.holySee).toBeUndefined();
  });
});

describe("faith-line revolts", () => {
  it("keep to the seed's faith when asked", () => {
    const state = kethar(2); // cells 2 and 3 hold the Bone Drums
    const realm = state.nations.get(1)!;
    expect(floodFill(state, realm, 3, 10, true)).toEqual([3, 2]);
    expect(floodFill(state, realm, 3, 10).sort()).toEqual([1, 2, 3]); // a people alone crosses faiths
  });
});
