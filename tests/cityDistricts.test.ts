import { describe, expect, it } from "vitest";
import { createRng } from "../src/core/rng";
import { Settlement } from "../src/core/types";
import { cityDistricts, citySeats } from "../src/sim/cityDistricts";
import { SIM } from "../src/sim/params";
import { besiege } from "../src/sim/siege";
import { pairKey } from "../src/sim/helpers";
import { concludeWar } from "../src/sim/war";
import { openRecord } from "../src/sim/warRecords";
import { makeNation, makeState, row } from "./tinyWorld";

function borderCity() {
  const state = makeState(row(9), [1, 1, 2, 2, 2, 2, 2, 2, 2], [makeNation(1, 0), makeNation(2, 8)]);
  state.state.settlement[2] = Settlement.City;
  state.cityNames.set(2, "Ashford");
  state.state.siege[2] = 0.999;
  state.armies.push({ id: 1, owner: 1, war: 1, cell: 2, target: 2, path: [], trail: [], size: 1, morale: 1 });
  state.wars.push({ id: 1, attacker: 1, defender: 2, startYear: 0, score: 0, battleScore: 0, goal: "conquer", goalCells: [2] });
  openRecord(state, state.wars[0]!);
  return state;
}

describe("city districts", () => {
  it("splits an old province between live cities and leaves a province without a seat unassigned", () => {
    const state = borderCity();
    state.cityNames.set(6, "Glen");
    state.state.settlement[6] = Settlement.City;
    state.cells[8]!.province = 1;
    expect([...cityDistricts(state, citySeats(state))]).toEqual([2, 2, 2, 2, 2, 6, 6, 6, -1]);
    state.state.settlement[2] = Settlement.Town;
    expect(citySeats(state)).toEqual([6]);
  });

  it("occupies connected countryside, then names the city in a limited peace", () => {
    const state = borderCity();
    besiege(state, new Set([pairKey(1, 2)]), createRng("city"));
    for (let distance = 0; distance <= SIM.CITY_SURRENDER_STEPS; distance++) {
      expect(state.state.occupier[2 + distance]).toBe(1);
    }
    expect(state.state.occupier[3 + SIM.CITY_SURRENDER_STEPS]).toBe(0);
    expect(state.state.owner[2]).toBe(2);
    const event = concludeWar(state, state.wars[0]!, state.nations.get(1)!, "goal", false)!;
    expect(event.text).toContain("gains Ashford");
    expect(state.warRecords[0]!.outcome?.limitedCityGains).toEqual(["Ashford"]);
    expect(state.state.prevOwner[2]).toBe(2);
    expect(state.state.owner[8]).toBe(2);
  });

  it("keeps the other city’s side of a province when its neighbor falls", () => {
    const state = borderCity();
    state.state.settlement[5] = Settlement.City;
    state.cityNames.set(5, "Glen");
    besiege(state, new Set([pairKey(1, 2)]), createRng("city"));
    expect([...state.state.occupier.slice(2, 6)]).toEqual([1, 1, 0, 0]);
  });

  it("remembers an earlier capital loss when classifying a city peace", () => {
    const state = borderCity();
    state.warRecords[0]!.moments.push({ year: 0, kind: "capital", capitalOf: 2, text: "The capital fell." });
    besiege(state, new Set([pairKey(1, 2)]), createRng("city"));
    const event = concludeWar(state, state.wars[0]!, state.nations.get(1)!, "goal", false)!;
    expect(event.text).toContain("gains Ashford");
    expect(state.warRecords[0]!.outcome?.limitedCityGains).toBeUndefined();
  });

  it.each(["town", "garrison", "province", "capital"])("respects a %s on the approach", obstacle => {
    const state = borderCity();
    if (obstacle === "town") state.state.settlement[3] = Settlement.Town;
    if (obstacle === "province") state.cells[3]!.province = 1;
    if (obstacle === "capital") state.nations.get(2)!.capital = 3;
    if (obstacle === "garrison") state.armies.push({ ...state.armies[0]!, id: 2, owner: 2, cell: 4 });
    besiege(state, new Set([pairKey(1, 2)]), createRng("city"));
    expect(state.state.occupier[2]).toBe(1);
    expect(state.state.occupier[3]).toBe(obstacle === "garrison" ? 1 : 0);
    expect(state.state.occupier[4]).toBe(0);
  });
});
