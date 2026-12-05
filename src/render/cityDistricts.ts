// Districts follow the same coastline and cell edges as the political map.
import type { WorldState } from "../core/types";
import type { GeneratedWorld } from "../gen";
import { cityDistricts, citySeats } from "../sim/cityDistricts";
import { CITY_DISTRICT_INK, CITY_DISTRICT_WASH } from "./palette";

export function createDistrictOverlay(world: GeneratedWorld, display: Int32Array) {
  const canvas = document.createElement("canvas");
  canvas.width = world.width;
  canvas.height = world.height;
  const ctx = canvas.getContext("2d")!;
  const pixels = ctx.createImageData(canvas.width, canvas.height);
  let signature: string | undefined;
  const districts = new Int32Array(world.cells.length).fill(-1);
  let selected: number | null = null;
  return {
    canvas,
    update(state: WorldState, city: number | null) {
      const seats = citySeats(state);
      const key = seats.join(",");
      if (key === signature && city === selected) return;
      if (key !== signature) districts.set(cityDistricts(state, seats));
      signature = key;
      selected = city;
      pixels.data.fill(0);
      const width = canvas.width;
      for (let i = 0; i < display.length; i++) {
        const c = display[i]!;
        const seat = c < 0 ? -1 : districts[c]!;
        if (seat < 0) continue;
        const east = i % width < width - 1 ? display[i + 1]! : -1;
        const south = i + width < display.length ? display[i + width]! : -1;
        const border = (east >= 0 && districts[east] !== seat) || (south >= 0 && districts[south] !== seat);
        if (border || seat === city) pixels.data.set(border ? CITY_DISTRICT_INK : CITY_DISTRICT_WASH, i * 4);
      }
      ctx.putImageData(pixels, 0, 0);
    },
    size(seat: number): number {
      return districts.reduce((count, id) => count + Number(id === seat), 0);
    },
  };
}
