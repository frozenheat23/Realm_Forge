// Settlements layer (SPEC §5.4f): small dots for towns, a marker and a name for cities.
import type { GeneratedWorld } from "../gen";
import { Settlement, type WorldState } from "../core/types";
import { drawCitySpire } from "./atlasMarkers";
import { atMark } from "./marks";
import { CITY_FILL, CITY_SIZE, OVERVIEW_CITY_NAMES, SETTLEMENT_DETAIL_ZOOM, VILLAGE_DETAIL_ZOOM, VILLAGE_RADIUS, CITY_SELECTION_RING, LOOK_STANDARD, TOWN_FILL, TOWN_RADIUS, type MapLook } from "./palette";

/** Group smooth camera zoom into the three detail levels baked into the map picture. */
export function settlementZoom(zoom: number): number {
  if (zoom >= VILLAGE_DETAIL_ZOOM) return VILLAGE_DETAIL_ZOOM;
  return zoom >= SETTLEMENT_DETAIL_ZOOM ? SETTLEMENT_DETAIL_ZOOM : 1;
}

export function drawSettlements(ctx: CanvasRenderingContext2D, world: GeneratedWorld, state: WorldState, look: MapLook = LOOK_STANDARD, zoom = 1, selected: number | null = null): void {
  const level = state.state.settlement;
  const capitals = new Set<number>();
  for (const nation of state.nations.values()) if (nation.alive) capitals.add(nation.capital);
  const detail = zoom >= SETTLEMENT_DETAIL_ZOOM;
  const cities = [...state.cityNames.keys()].filter(c => level[c] === Settlement.City && !capitals.has(c));
  cities.sort((a, b) => state.state.pop[b]! - state.state.pop[a]! || a - b);
  const major = new Set(cities.slice(0, OVERVIEW_CITY_NAMES));
  ctx.save();
  ctx.font = look.cityFont;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  for (const cell of world.cells) {
    const [x, y] = cell.site;
    if (level[cell.id] === Settlement.None || (!detail && level[cell.id] !== Settlement.City)) continue;
    if (level[cell.id] === Settlement.Village && zoom < VILLAGE_DETAIL_ZOOM) continue;
    atMark(ctx, x, y, () => {
      if (selected === cell.id) {
        ctx.beginPath();
        ctx.strokeStyle = look.labelColor;
        ctx.lineWidth = 1.4;
        ctx.arc(x, y, CITY_SELECTION_RING, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (level[cell.id]! < Settlement.City) {
        ctx.beginPath();
        ctx.arc(x, y, level[cell.id] === Settlement.Village ? VILLAGE_RADIUS : TOWN_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = TOWN_FILL;
        ctx.fill();
      } else if (level[cell.id] === Settlement.City) {
        ctx.fillStyle = CITY_FILL;
        ctx.strokeStyle = look.labelColor;
        ctx.lineWidth = 1.2;
        // On the parchment map a capital's castle stands here instead.
        if (look.cityMarker === "spire") {
          if (!capitals.has(cell.id)) drawCitySpire(ctx, x, y);
        } else {
          ctx.fillRect(x - CITY_SIZE / 2, y - CITY_SIZE / 2, CITY_SIZE, CITY_SIZE);
          ctx.strokeRect(x - CITY_SIZE / 2, y - CITY_SIZE / 2, CITY_SIZE, CITY_SIZE);
        }
        if (!detail && !capitals.has(cell.id) && !major.has(cell.id) && cell.id !== selected) return;
        const name = state.cityNames.get(cell.id) ?? "";
        const nameX = x + (capitals.has(cell.id) ? look.capitalNameGap : look.cityMarker === "spire" ? 8 : CITY_SIZE);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = look.labelHalo;
        ctx.strokeText(name, nameX, y);
        ctx.fillStyle = look.labelColor;
        ctx.fillText(name, nameX, y);
      }
    });
  }
  ctx.restore();
}
