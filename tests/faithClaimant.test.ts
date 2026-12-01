import { afterEach, describe, expect, it } from "vitest";
import { createRng } from "../src/core/rng";
import { Faith, Race } from "../src/core/types";
import { AI } from "../src/sim/ai/default";
import { faithHeartland } from "../src/sim/faithClaimant";
import { SIM } from "../src/sim/params";
import { succession } from "../src/sim/succession";
import { concludeWar } from "../src/sim/war";
import { makeNation, makeState, row } from "./tinyWorld";

const original = { CRISIS_BASE: SIM.CRISIS_BASE, FAITH_CLAIM_SUPPORT: SIM.FAITH_CLAIM_SUPPORT };
afterEach(() => Object.assign(SIM, original));

function borderland() {
  const parent = makeNation(1, 0, { area: 100, faith: Faith.RadiantCovenant });
  const land = Array.from({ length: 100 }, (_, i) => i);
  const state = makeState(row(100), land.map(() => 1), [parent]);
  state.state.faith.fill(Faith.RadiantCovenant);
  state.state.faith.fill(Faith.OldGods, 80);
  state.state.culture.fill(2, 90);
  state.state.race.fill(Race.Dwarf, 90);
  state.state.unrest.fill(1, 80);
  state.year = parent.ruler.ends;
  return { state, parent, land };
}

describe("a claimant at succession", () => {
  it("uses connected, restless believers and weighs their population", () => {
    const { state, parent, land } = borderland();
    expect(faithHeartland(state, parent, land)?.support).toBeCloseTo(Math.sqrt(0.2));
    state.state.faith[90] = parent.faith;
    expect(faithHeartland(state, parent, land)?.cells).toEqual(land.slice(80, 90));
    state.state.unrest.fill(0);
    expect(faithHeartland(state, parent, land)).toBeNull();
  });

  it("keeps the coalition's cultures and names its founder through the war and settlement", () => {
    const { state, parent } = borderland();
    SIM.CRISIS_BASE = 1;
    SIM.FAITH_CLAIM_SUPPORT = 100;
    const cultures = state.state.culture.slice();
    const events = succession(state, createRng("faith"), () => ({ ...AI, crushRevolt: () => true }));
    const petition = events.find(e => e.faithPetition)?.faithPetition;
    expect(petition?.backed).toBe(true);
    const realm = state.nations.get(2)!;
    expect(realm.faith).toBe(Faith.OldGods);
    expect(state.state.culture).toEqual(cultures);
    expect([...state.state.owner.slice(80)]).toEqual(Array(20).fill(realm.id));
    expect(state.state.owner[parent.capital]).toBe(parent.id);
    expect(realm.faithFounder).toBeTruthy();
    for (const type of ["rebellion", "war"]) expect(events.find(e => e.type === type)?.text).toContain(realm.faithFounder);
    const peace = concludeWar(state, state.wars[0]!, null, "too long", false)!;
    expect(peace.text).toContain(realm.faithFounder);
    expect(peace.text).toContain("remains independent");
    expect(state.warRecords[0]!.outcome?.text).toBe(peace.text);
  });
});
