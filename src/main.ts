// Entry point: generates a world from a seed, draws it, and plays its history.
// Page address options: ?seed=anything picks the world, ?style=cel or ?style=painted switches to an older look, ?view=3d opens the 3D relief view.
// Keys: Space play/pause, → step, + / − / 0 zoom (or wheel, drag, double-click), C cell outlines, N nations, R races, K cultures, F faiths, A alliances, M resources, T cities, H heatmaps, E effects, W armies, P ruler card, V 3D map. Hover the map to inspect a cell and see its ruler.
import "@fontsource/im-fell-english/400.css";
import "@fontsource/im-fell-english/400-italic.css";
import "@fontsource/im-fell-english-sc/400.css";
import "@fontsource/eb-garamond/400.css";
import "@fontsource/eb-garamond/400-italic.css";
import "@fontsource/eb-garamond/500.css";
import "./ui/style.css";
import { createRng } from "./core/rng";
import { Settlement, type FaithKind, type Nation, type NationId, type SimEvent, type WorldState } from "./core/types";
import { FAITHS, RACES } from "./gen/params";
import { PLAYABLE_RACES } from "./gen/races";

import { drawAlliances } from "./render/alliances";
import { drawArmies } from "./render/armies";
import { drawChartFrame, drawSailingLines, drawTitlePanel, planChart } from "./render/atlasChart";
import { drawAtlasLand } from "./render/atlasSymbols";
import { drawCellOutlines } from "./render/debug";
import { lookAt, sameCamera, setView, WHOLE_MAP, type Camera } from "./render/camera";
import { buildDisplayCells, buildViewCells, groupPixelsByCell, type ViewGrid } from "./render/displayCells";
import { createCallouts } from "./render/callouts";
import { createEffects } from "./render/effects";
import { HEAT_KINDS, renderHeatmap, type HeatKind } from "./render/heatmap";
import { drawHeadline, drawHeatmapName, drawYear } from "./render/hud";
import { createGhosts, drawGhosts, shatterNews } from "./render/ghosts";
import { drawLabels, planNameLabels } from "./render/labels";
import { markScale, zoomOf } from "./render/marks";
import { createSeams } from "./render/seams";
import { createTitles, rankNews } from "./render/titles";
import { ATLAS_FONTS, FAITH_COLORS, HEAT_RAMP, LOOK_ATLAS, LOOK_STANDARD, RACE_COLORS, VASSAL_HATCH_LEGEND } from "./render/palette";
import { createLayerBar, type LayerButton, type LegendItem } from "./ui/layerBar";
import { createNationOverlay, type NationOverlay, type OverlayTint } from "./render/overlay";
import { drawResources } from "./render/resources";
import { createDistrictOverlay } from "./render/cityDistricts";
import { drawSettlements, settlementZoom } from "./render/settlements";
import { drawRivers } from "./render/rivers";
import { renderAtlasTerrain } from "./render/terrainAtlas";
import { renderCelTerrain } from "./render/terrainCel";
import { renderPaintedTerrain } from "./render/terrainPainted";
import { drawWarFocus } from "./render/warFocus";
import type { ReliefView } from "./render3d/relief";
import { fromSnapshot, type Snapshot } from "./sim/snapshot";
import { createWorld, startFromText, startToText } from "./sim/start";
import { tick } from "./sim/tick";
import { FOLLOW_SPEED, FOLLOW_ZOOM_MAX, CLICK_SLOP, REALM_POPUP_GAP, REALM_POPUP_HEIGHT, REALM_POPUP_WIDTH, HIGHLIGHT_SECONDS, MAP_BESIDE_WIDTH, MAX_ZOOM, SIM_YEARS, ZOOM_SHARP_DELAY } from "./ui/config";
import { createControls, makeButton } from "./ui/controls";
import { cellAtPoint, cellUnderMouse, onKey, showCellOnHover, type CellFinder } from "./ui/debugInfo";
import { dispatchesFor, watchRealm } from "./ui/dispatches";
import { createEventLog } from "./ui/eventLog";
import { createRecorder, pickSnapshot, saveSnapshot } from "./ui/files";
import { createHeadlines, headlineText, type ExtraNews } from "./ui/headlines";
import { cityPopup, createRealmTab, landText, percentText, realmFacts, realmPopup, type RealmContext } from "./ui/realmCard";
import { createRulerCard, type CardMoment } from "./ui/rulerCard";
import { createVersus, pickDuel } from "./ui/versus";
import { createPeoplesWatch, peopleExtra } from "./ui/peoples";
import { createWorldBand } from "./ui/worldBand";
import { applyParams, createSettings, type Layers } from "./ui/settings";
import { createPlayTab } from "./ui/play";
import { createSandbox } from "./ui/sandbox";
import { createWarRoom, nationsOf, warTitle } from "./ui/warRoom";
import { attachZoom } from "./ui/zoom";

// --- Page elements ---
function element<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`index.html is missing ${selector}`);
  return el;
}
const canvas = element<HTMLCanvasElement>("#map");
const playback = element("#playback");
const atlasMenu = element("#atlas-menu");
const viewMenu = element("#view-menu");
const infoPanel = element("#info");
const settingsPanel = element("#settings");
const logFilters = element("#log-filters");
const logList = element("#log");
const panel = element("#panel");
const rulerCardBox = element("#ruler-card");

// --- Generate the world (or restore a loaded save) ---
const query = new URLSearchParams(location.search);
const seed = query.get("seed") ?? "realm-forge";
const styleParam = query.get("style");
let style = styleParam === "painted" || styleParam === "cel" ? styleParam : "atlas";
let look = style === "atlas" ? LOOK_ATLAS : LOOK_STANDARD;
// ?start=open for the old empty-land start, ?start=5 to 10 for that many old kingdoms (docs/systems/start.md).
const start = startFromText(query.get("start"));

// A save file picked with "Load" waits in sessionStorage while the page reloads with its seed.
const LOAD_KEY = "realm-forge-load";
function takePendingLoad(): Snapshot | null {
  try {
    const text = sessionStorage.getItem(LOAD_KEY);
    sessionStorage.removeItem(LOAD_KEY);
    return text ? (JSON.parse(text) as Snapshot) : null;
  } catch {
    return null;
  }
}

const generated = createWorld(seed, start);
const world = generated.world;
let state: WorldState = generated.state;
const pending = takePendingLoad();
if (pending && pending.seed === seed) {
  try {
    state = fromSnapshot(pending, world);
    applyParams(pending.params);
  } catch (error) {
    alert(`Couldn't load that save: ${(error as Error).message}`);
  }
}

canvas.width = world.width;
canvas.height = world.height;
const ctx = canvas.getContext("2d")!;

// The map is drawn at full size and shown as large as fits: beside the panel, in the height
// the controls below it leave (so everything is on one page); on narrow screens, the width.
const mapArea = element("#map-area");
const mainColumn = mapArea.parentElement!;
const wide = matchMedia(`(min-width: ${MAP_BESIDE_WIDTH}px)`);
/** Height of an element with its margins. */
function outerHeight(node: Element): number {
  const css = getComputedStyle(node);
  return node.getBoundingClientRect().height + parseFloat(css.marginTop) + parseFloat(css.marginBottom);
}
// --- 3D relief view (SPEC §5.4n): built the first time it's switched on ---
let relief: ReliefView | null = null;
/** Is the 3D view showing instead of the flat map? */
let show3d = false;
let reliefCityZoom = 1;
/**
 * How many canvas pixels each map pixel gets. 1 for the flat map; the 3D view asks for
 * more (RELIEF_SKIN_SCALE) so its skin stays sharp when the 3D camera comes close.
 */
let pictureScale = 1;
function fitMap(): void {
  const width = mapArea.clientWidth;
  let height = Infinity;
  if (wide.matches) {
    // The band takes whatever height is left over, so it doesn't count against the map.
    const below = [...mainColumn.children].filter((child) => child !== mapArea && child.id !== "band").reduce((sum, child) => sum + outerHeight(child), 0);
    height = mainColumn.clientHeight - below;
  }
  const scale = Math.max(0.1, Math.min(width / world.width, height / world.height));
  canvas.style.width = `${Math.floor(world.width * scale)}px`;
  canvas.style.height = `${Math.floor(world.height * scale)}px`;
  relief?.setSize(Math.floor(world.width * scale), Math.floor(world.height * scale));
}
// Refit when the window changes size, or anything below the map grows or shrinks (the settings opening).
const refit = new ResizeObserver(fitMap);
for (const child of [mainColumn, ...mainColumn.children]) refit.observe(child);
addEventListener("resize", fitMap);
fitMap();

// Makes an off-screen canvas the same size as the map, or `scale` times as large.
function offscreen(scale = 1): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = world.width * scale;
  c.height = world.height * scale;
  return [c, c.getContext("2d")!];
}

// The terrain only needs repainting when its map style changes.
const displayCells = buildDisplayCells(world);
const [terrain, terrainCtx] = offscreen();
// The parchment map also keeps its rivers and terrain symbols on a layer above the nation
// colors, and works out where its title panel and compass go.
let chart = style === "atlas" ? planChart(world) : null;
const [symbols, symbolsCtx] = offscreen();
function paintTerrain(): void {
  symbolsCtx.clearRect(0, 0, world.width, world.height);
  if (chart) {
    terrainCtx.putImageData(renderAtlasTerrain(world, chart), 0, 0);
    drawSailingLines(terrainCtx, world, chart);
    drawAtlasLand(symbolsCtx, world, chart);
  } else {
    terrainCtx.putImageData(style === "painted" ? renderPaintedTerrain(world.heightmap) : renderCelTerrain(world, displayCells), 0, 0);
    drawRivers(terrainCtx, world);
  }
}
paintTerrain();

// --- Drawing ---
const layers: Layers = { nations: true, races: false, cultures: false, faiths: false, alliances: true, resources: false, settlements: true, labels: true, effects: true, armies: true, cells: query.get("debug") === "cells", falls: true, headlines: true };
/** The Races, Cultures and Faiths layers replace nation colors. Only one shows at a time. */
function overlayTint(): OverlayTint {
  if (layers.faiths) return "faith";
  if (layers.cultures) return "culture";
  return layers.races ? "race" : "nation";
}
/** Nations of a clicked event, kept bright for a few seconds. */
let eventHighlight = new Set<NationId>();
let highlightTimer = 0;
/** The war being followed (its id), or null (M16 War Room). */
let followed: number | null = null;
const followedRecord = () => (followed === null ? undefined : state.warRecords.find((r) => r.id === followed));
/** Nations to keep bright: a clicked event's for a moment, otherwise the followed war's. */
function highlight(): Set<NationId> {
  if (eventHighlight.size > 0) return eventHighlight;
  const record = followedRecord();
  return record ? new Set(nationsOf(record)) : new Set();
}
/** Which heatmap is showing (H cycles through them), or null for none. */
let heat: HeatKind | null = null;

// Nation colors (and the heatmap) are redrawn only when the world may have changed.
const [nationLayer, nationCtx] = offscreen();
const [heatLayer, heatCtx] = offscreen();
// Animated war and unrest effects (SPEC §5.4g) remember last year themselves.
const cellPixels = groupPixelsByCell(displayCells, world.cells.length);
let effects = createEffects(world, cellPixels, look);
// Tags on the map naming a war's big moments (taken cities, routs), part of the war effects layer.
const callouts = createCallouts(world);
const landCells = world.cells.filter((c) => c.isLand).length;
const headlines = createHeadlines(landCells);
// Realm titles and split marks (SPEC §5.4r, §5.4s): worked out for the screen, never stored in the world.
const titles = createTitles(landCells);
const ghosts = createGhosts(world, landCells);
const districts = createDistrictOverlay(world, displayCells);
let selectedCity: number | null = null;
const seams = createSeams(world, displayCells, cellPixels);
let overlay = createNationOverlay(world, displayCells, cellPixels, look);
// Shares the overlay's memory; rebuilt only when a new style replaces the overlay.
let nationImage = new ImageData(new Uint8ClampedArray(overlay.pixels.buffer), world.width, world.height);
function redrawNations(): void {
  overlay.update(state, highlight(), overlayTint(), state.player?.nation);
  nationCtx.putImageData(nationImage, 0, 0);
  if (heat) heatCtx.putImageData(renderHeatmap(world, displayCells, state, heat), 0, 0);
  if (sharp) refreshSharp(sharp);
  if (layers.effects) effects.refresh(state);
  seams.update(state);
}

// --- Zoom (M19) ---
/** What part of the map is on screen. */
let camera: Camera = WHOLE_MAP;
const bounds = { width: world.width, height: world.height, maxZoom: MAX_ZOOM };

/**
 * A zoomed view drawn sharp: terrain, nation colors, heatmap and terrain symbols
 * redrawn for just the part on screen, at screen size. Rebuilt when the view settles;
 * while it moves, the whole-map pictures are stretched instead.
 * The 3D view's skin is one of these too: the whole map, at `pictureScale` times the size.
 */
interface SharpView {
  camera: Camera;
  cells: Int32Array;
  overlay: NationOverlay;
  nationImage: ImageData;
  nationCtx: CanvasRenderingContext2D;
  nation: HTMLCanvasElement;
  heatCtx: CanvasRenderingContext2D;
  heat: HTMLCanvasElement;
  /** Only the parchment map's terrain and symbols can be redrawn; the classic maps' are stretched. */
  terrain: HTMLCanvasElement | null;
  symbols: HTMLCanvasElement | null;
}
let sharp: SharpView | null = null;
let sharpTimer = 0;

function buildSharp(): SharpView | null {
  if (camera.zoom === 1) return null;
  const view: ViewGrid = { width: world.width * pictureScale, height: world.height * pictureScale, zoom: camera.zoom, x: camera.x, y: camera.y };
  const cells = buildViewCells(world, view);
  const grid = { width: view.width, height: view.height, cells: world.cells };
  // The tinted band and the played realm's border keep their look: as wide as at zoom 1, grown like a marker.
  const grow = (width: number) => Math.round(width * camera.zoom * markScale(camera.zoom));
  const viewOverlay = createNationOverlay(grid, cells, groupPixelsByCell(cells, world.cells.length), {
    ...look,
    overlayEdgeWidth: grow(look.overlayEdgeWidth),
    playedBorderWidth: grow(look.playedBorderWidth),
  });
  const [nation, viewNationCtx] = offscreen(pictureScale);
  const [heatCanvas, viewHeatCtx] = offscreen(pictureScale);
  let terrainCanvas: HTMLCanvasElement | null = null;
  let symbolCanvas: HTMLCanvasElement | null = null;
  if (chart) {
    const [t, tCtx] = offscreen(pictureScale);
    tCtx.putImageData(renderAtlasTerrain(world, chart, view), 0, 0);
    setView(tCtx, camera);
    drawSailingLines(tCtx, world, chart);
    const [s, sCtx] = offscreen(pictureScale);
    setView(sCtx, camera);
    drawAtlasLand(sCtx, world, chart);
    [terrainCanvas, symbolCanvas] = [t, s];
  }
  const built: SharpView = {
    camera,
    cells,
    overlay: viewOverlay,
    nationImage: new ImageData(new Uint8ClampedArray(viewOverlay.pixels.buffer), view.width, view.height),
    nationCtx: viewNationCtx,
    nation,
    heatCtx: viewHeatCtx,
    heat: heatCanvas,
    terrain: terrainCanvas,
    symbols: symbolCanvas,
  };
  refreshSharp(built);
  return built;
}

/** Brings a sharp view's nation colors and heatmap up to date with the world. */
function refreshSharp(view: SharpView): void {
  view.overlay.update(state, highlight(), overlayTint(), state.player?.nation);
  view.nationCtx.putImageData(view.nationImage, 0, 0);
  const size = { width: view.nation.width, height: view.nation.height };
  if (heat) view.heatCtx.putImageData(renderHeatmap(size, view.cells, state, heat), 0, 0);
}

/** Moves the view. It shows at once, stretched, and is redrawn sharp once it stops moving. */
function setCamera(next: Camera): void {
  // The 3D view wears the whole flat map as its skin, and has a camera of its own.
  if (show3d || sameCamera(next, camera)) return;
  camera = next;
  canvas.classList.toggle("zoomed", camera.zoom > 1);
  draw();
  clearTimeout(sharpTimer);
  sharpTimer = window.setTimeout(() => {
    sharp = buildSharp();
    draw();
  }, ZOOM_SHARP_DELAY);
}

/**
 * Makes the map picture `scale` times as large, showing the whole map (1 = the flat map's size).
 * A camera zoomed in by `scale` on a canvas `scale` times as large shows exactly the whole
 * map, so the sharp zoomed drawing (M19) does the work.
 */
function setPictureScale(scale: number): void {
  pictureScale = scale;
  for (const c of [canvas, base]) {
    c.width = world.width * scale;
    c.height = world.height * scale;
  }
  baseCtx.imageSmoothingQuality = "high"; // resizing a canvas resets its settings
  camera = { zoom: scale, x: 0, y: 0 };
  canvas.classList.remove("zoomed");
  clearTimeout(sharpTimer);
  sharp = buildSharp();
  draw();
}

// The whole still map is drawn to `base` only when something changes. Every screen
// frame copies it to the page and animates the effects on top (see `present`).
const [base, baseCtx] = offscreen();
baseCtx.imageSmoothingQuality = "high";
/** Draws one picture layer: the sharp view's if it has one, otherwise the whole-map picture through the camera. */
function layer(view: HTMLCanvasElement | null | undefined, whole: HTMLCanvasElement): void {
  if (view) baseCtx.setTransform(1, 0, 0, 1, 0, 0);
  else setView(baseCtx, camera);
  baseCtx.drawImage(view ?? whole, 0, 0);
}
function draw(): void {
  const view = sharp && sameCamera(sharp.camera, camera) ? sharp : null;
  baseCtx.setTransform(1, 0, 0, 1, 0, 0);
  baseCtx.clearRect(0, 0, base.width, base.height);
  layer(view?.terrain, terrain);
  if (layers.nations) layer(view?.nation, nationLayer);
  if (layers.nations && seams.any) layer(null, seams.canvas);
  if (heat) layer(view?.heat, heatLayer);
  if (chart) layer(view?.symbols, symbols);
  // Lines, markers and names are drawn through the camera, so they're sharp at any zoom.
  setView(baseCtx, camera);
  if (layers.cells) drawCellOutlines(baseCtx, world);
  if (layers.settlements) {
    districts.update(state, selectedCity);
    baseCtx.drawImage(districts.canvas, 0, 0);
    drawSettlements(baseCtx, world, state, look, show3d ? reliefCityZoom : camera.zoom, selectedCity);
  }
  if (layers.resources) drawResources(baseCtx, world, look);
  if (layers.alliances) drawAlliances(baseCtx, world, state, look);
  const record = followedRecord();
  if (record) drawWarFocus(baseCtx, world, state, record);
  // In 3D the names stand up as signs instead of lying on the map.
  const showNames = layers.nations && layers.labels;
  if (showNames) drawGhosts(baseCtx, ghosts.showing(state.year), state.year, look, markScale(zoomOf(baseCtx)));
  if (showNames) drawLabels(baseCtx, world, state, look, !show3d, titles);
  if (show3d) relief?.setNames(showNames ? planNameLabels(baseCtx, world, state, look, 1) : [], look);
  if (chart) drawChartFrame(baseCtx, world);
  // The title panel and year stay put on screen, whatever the zoom.
  baseCtx.setTransform(pictureScale, 0, 0, pictureScale, 0, 0);
  if (chart) {
    drawTitlePanel(baseCtx, chart, state.year, heat);
  } else {
    drawYear(baseCtx, state.year, world.width);
    if (heat) drawHeatmapName(baseCtx, heat, world.width);
  }
  present(performance.now()); // show it right away, without waiting for the next frame
}

function present(now: number): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(base, 0, 0);
  setView(ctx, camera);
  if (layers.effects) effects.draw(ctx, now);
  if (layers.armies) drawArmies(ctx, world, state, (now - yearStart) * controls.speed / 1000, look);
  if (layers.effects) callouts.draw(ctx, now);
  // Same scale as the year, so the headline keeps its place when the 3D skin is drawn larger.
  ctx.setTransform(pictureScale, 0, 0, pictureScale, 0, 0);
  // The headline stays put on screen, like the year. It is asked for every frame so its clock keeps time.
  const headline = headlines.current(now, controls.playing);
  if (headline && layers.headlines) drawHeadline(ctx, headline.text, headline.color, headline.alpha, world.width, world.height);
}

// --- Event log (click an event → its nations light up for a few seconds) ---
/** Lights up these nations on the map for a few seconds. */
function highlightNations(nations: NationId[]): void {
  eventHighlight = new Set(nations);
  redrawNations();
  draw();
  clearTimeout(highlightTimer);
  highlightTimer = window.setTimeout(() => {
    eventHighlight = new Set();
    redrawNations();
    draw();
  }, HIGHLIGHT_SECONDS * 1000);
}
const eventLog = createEventLog(logFilters, logList, highlightNations);
// The band below the map: the largest crowns, and a chronicle of great news. Clicking a line lights up its realms.
const peoplesWatch = createPeoplesWatch();
const worldBand = createWorldBand(element("#band"), landCells, highlightNations, peoplesWatch);
eventLog.add(state.events, state);

// --- War Room (M16): the side panel's wars, and following one ---
/** The speed before following slowed playback down, to go back to afterwards. */
let speedBefore: number | null = null;
// The Sandbox tab (M17): god commands go to the rules, then the screen catches up.
const sandbox = createSandbox(element("#tab-sandbox"), {
  state: () => state,
  world,
  pause: () => controls.pause(),
  changed(events) {
    eventLog.add(events, state);
    redrawNations();
    draw();
    warRoom.update(state);
    worldBand.update(state);
  },
});
// The Play tab (M20): taking over a nation and its policies are orders, as god commands are.
const playTab = createPlayTab(element("#tab-play"), {
  state: () => state,
  pause: () => controls.pause(),
  changed(events) {
    eventLog.add(events, state);
    redrawNations();
    draw();
    warRoom.update(state);
    worldBand.update(state);
  },
  follow: (war) => follow(war),
  resume: () => controls.play(),
});
// The realm card (UI-IDEAS item 9): a note on the map where you click, and the full card in the Realm tab.
const realmContext: RealmContext = { land: landCells, rankOf: titles.rankOf, peakOf: headlines.peakOf };
const factsOf = (current: WorldState, id: NationId) => realmFacts(current, id, realmContext);
const realmTab = createRealmTab(element("#tab-realm"), factsOf);
const popupBox = element("#realm-popup");
/** The realm whose note is open on the map, and where (pixels inside the map box). */
let popup: { id: NationId; x: number; y: number } | null = null;
function drawPopup(): void {
  if (!popup) {
    popupBox.hidden = true;
    return;
  }
  const city = layers.settlements ? selectedCity : null;
  const id = city === null ? popup.id : state.state.owner[city]!;
  const showRealm = () => {
    realmTab.show(id, state);
    warRoom.showTab("realm");
  };
  if (city !== null) {
    districts.update(state, city);
    popupBox.replaceChildren(cityPopup(state, city, districts.size(city), showRealm, closePopup));
  } else {
    const facts = factsOf(state, id);
    if (!facts) { popupBox.hidden = true; return; }
    popupBox.replaceChildren(realmPopup(facts, showRealm, closePopup));
  }
  popupBox.style.width = `${REALM_POPUP_WIDTH}px`;
  popupBox.style.left = `${popup.x}px`;
  popupBox.style.top = `${popup.y}px`;
  popupBox.hidden = false;
}
function closePopup(): void {
  popup = null;
  const redraw = selectedCity !== null;
  selectedCity = null;
  drawPopup();
  if (redraw) draw();
}
onKey("escape", closePopup);
/** Opens realm `id`'s note beside the mouse, kept inside the map box. */
function openPopup(id: NationId, event: MouseEvent): void {
  const box = popupBox.parentElement!.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  const gap = REALM_POPUP_GAP;
  popup = {
    id,
    x: x + gap + REALM_POPUP_WIDTH < box.width ? x + gap : Math.max(0, x - gap - REALM_POPUP_WIDTH),
    y: Math.max(0, Math.min(y - gap, box.height - REALM_POPUP_HEIGHT)),
  };
  drawPopup();
}
const warRoom = createWarRoom(panel, () => followed, follow, {
  realm: realmTab,
  sandbox: { update: sandbox.update, opened: () => controls.pause() },
  // Opening it pauses only to choose a nation; a player keeps it open while time runs.
  play: { update: playTab.update, opened: () => state.player === undefined && controls.pause() },
});

/** Starts following a war (dimming everyone else and slowing time), or stops with null. */
function follow(id: number | null): void {
  if (id !== null && followed === null && controls.speed > FOLLOW_SPEED) {
    speedBefore = controls.speed;
    controls.setSpeed(FOLLOW_SPEED);
  }
  if (id === null && speedBefore !== null) {
    controls.setSpeed(speedBefore);
    speedBefore = null;
  }
  followed = id;
  const record = followedRecord();
  if (record) setCamera(warView(record.attacker, record.defender));
  warRoom.update(state);
  worldBand.update(state);
  redrawNations();
  draw();
}

/** A view of both sides' capitals, with room around them. */
function warView(a: NationId, b: NationId): Camera {
  const [ax, ay] = world.cells[state.nations.get(a)!.capital]!.site;
  const [bx, by] = world.cells[state.nations.get(b)!.capital]!.site;
  // Fit the two capitals inside the middle half of the screen.
  const fit = Math.min(world.width / 2 / Math.max(1, Math.abs(ax - bx)), world.height / 2 / Math.max(1, Math.abs(ay - by)));
  return lookAt((ax + bx) / 2, (ay + by) / 2, Math.min(FOLLOW_ZOOM_MAX, fit), bounds);
}

/** After a year: pause on the followed war's big moments, and show its report when it ends. */
function watchFollowed(): void {
  const record = followedRecord();
  if (!record) return;
  if (record.end !== undefined) {
    controls.pause(`${warTitle(record, state)} is over.`);
    follow(null);
    warRoom.showReport(record, state);
    return;
  }
  const moment = record.moments.filter((m) => m.year === state.year && m.kind !== "joined").at(-1);
  if (moment) controls.pause(moment.text);
}

// --- History playback ---
const simRng = createRng(seed).fork("sim");

/** When the latest year began playing (milliseconds): armies slide along its march. */
let yearStart = 0;

// Hover a nation to see its ruler; a great ruler's rise shows on its own.
const rulerNote = element("#ruler-note");
const RULER_NOTE_EMPTY = "Hover a realm to see its ruler; click it for its card.";
rulerNote.textContent = RULER_NOTE_EMPTY;
/** The words beside the ruler card at the top of the side panel: whose realm it is, and why the card is up. */
function writeRulerNote(nation: Nation | null, moment: CardMoment): void {
  const facts = nation && factsOf(state, nation.id);
  if (!facts) {
    rulerNote.textContent = RULER_NOTE_EMPTY;
    return;
  }
  const line = (className: string, text: string) => {
    const div = document.createElement("div");
    div.className = className;
    div.textContent = text;
    return div;
  };
  const lines: HTMLElement[] = [];
  if (moment === "rise") lines.push(line("note-moment", "A great ruler rises"));
  if (moment === "fall") lines.push(line("note-moment", "The realm falls"));
  lines.push(line("note-head", facts.title), line("", facts.ruler), line("", facts.people));
  lines.push(line("", facts.alive ? landText(facts) : `At its height ${percentText(facts.peak)} of the land. ${facts.history}`));
  rulerNote.replaceChildren(...lines);
}
const rulerCard = createRulerCard(rulerCardBox, writeRulerNote);
// The versus screen sits over the ruler card at the top of the side panel, so it never covers the map.
// On narrow screens (no panel beside the map) it measures the page when it opens: the map shown, and where the controls below it end.
const versus = createVersus(
  element("#versus"),
  () => (show3d && relief ? relief.canvas : canvas).getBoundingClientRect(),
  () => element("#settings").getBoundingClientRect().bottom,
  () => wide.matches,
);

/** This year's news that only the screen knows: realms that broke apart, and empires made or unmade. */
function screenNews(events: SimEvent[]): ExtraNews[] {
  const year = state.year;
  const news: ExtraNews[] = [];
  for (const shatter of ghosts.noteYear(state, events)) {
    const text = `Year ${year}: ${shatterNews(shatter)}`;
    news.push({ event: { year, type: "collapse", actors: [shatter.nation.id], text }, kind: "shatter", share: shatter.share });
  }
  for (const change of titles.noteYear(state)) {
    const line = rankNews(change);
    if (!line) continue;
    const event: SimEvent = { year, type: "ruler", actors: [change.nation.id], text: `Year ${year}: ${line}` };
    news.push({ event, kind: change.to === 2 ? "proclaimed" : "diminished", share: change.share });
  }
  // A people that lost its last realm, or rules again (SPEC §5.4t).
  for (const change of peoplesWatch.noteYear(state, landCells)) news.push(peopleExtra(change, year));
  return news;
}

function advanceYear(): void {
  const realmBefore = watchRealm(state);
  const events = tick(state, simRng);
  yearStart = performance.now();
  // The screen's own news (a realm breaking apart, an empire proclaimed) goes in the log too, after the rules' events.
  const extra = screenNews(events);
  eventLog.add([...events, ...extra.map((n) => n.event)], state);
  effects.noteYear(state, events, performance.now());
  callouts.noteYear(state, performance.now(), followed);
  const greatNews = headlines.noteYear(state, events, performance.now(), extra);
  if (greatNews) worldBand.addNews(greatNews);
  watchFollowed();
  if (popup) drawPopup(); // the realm note on the map keeps up with the year
  // Playing (M20): pause on what happened to your realm, and say what it was.
  const news = dispatchesFor(state, events, realmBefore).filter((d) => playTab.wants(d.kind));
  if (news.length > 0) {
    controls.pause("news of your realm (Play tab).");
    warRoom.showTab("play");
    playTab.showDispatches(state.year, news);
  }
  // The last year: what became of the realms you played, and your people.
  if (state.player && state.year === SIM_YEARS) {
    controls.pause("the thousand years are done.");
    warRoom.showTab("play");
    playTab.showSummary(state);
  }
  for (const event of events) {
    const nation = event.type === "ruler" ? state.nations.get(event.actors[0]!) : undefined;
    // A great ruler crowned this year is a rise (other ruler events are deaths and crises).
    if (nation?.alive && nation.ruler.great !== undefined && nation.ruler.crowned === state.year) rulerCard.announce(nation);
  }
  // A realm that died this year, however it died: its last ruler's card burns. If several fell, the last is shown.
  if (layers.falls) {
    // A conquered realm of some size gets the versus screen: its ruler faces the conqueror's, then burns there.
    const duel = versus.busy ? null : pickDuel(events, headlines.peakOf);
    const winner = duel && state.nations.get(duel.winner);
    const loser = duel && state.nations.get(duel.loser);
    if (duel && winner?.alive && loser) versus.show(winner, loser, headlineText(duel.event.text));
    for (const nation of state.nations.values()) {
      if (!nation.alive && nation.fell === state.year && !(winner?.alive && nation === loser)) rulerCard.fall(nation);
    }
  }
}

const controls = createControls(playback, () => {
  advanceYear();
  redrawNations();
  draw();
  warRoom.update(state);
  worldBand.update(state);
});

// Runs every screen frame (~60 times a second). Works out how many years are
// due at the current speed, runs them, then redraws once.
let lastTime = performance.now();
let yearsDue = 0;
function frame(now: number): void {
  const seconds = Math.min(0.25, (now - lastTime) / 1000); // cap, in case the tab was hidden
  lastTime = now;
  if (controls.playing) {
    yearsDue += seconds * controls.speed;
    let ran = 0;
    // Something in a year can pause playback (the followed war's big moments): stop there.
    while (yearsDue >= 1 && state.year < SIM_YEARS && controls.playing) {
      advanceYear();
      yearsDue -= 1;
      ran++;
    }
    if (state.year >= SIM_YEARS) controls.pause("the thousand years are done.");
    if (ran > 0) {
      redrawNations();
      draw();
      warRoom.update(state);
      worldBand.update(state);
    }
  } else {
    yearsDue = 0;
  }
  if (show3d && relief) {
    const detail = settlementZoom(relief.zoom);
    if (detail !== reliefCityZoom) {
      reliefCityZoom = detail;
      draw();
    }
  }
  present(now); // every frame, so effects keep moving even while paused
  if (show3d) relief?.render(); // the 3D view copies the picture just drawn
  requestAnimationFrame(frame);
}

// --- Toolbar: world, save/load, video ---
/** Rebuilds only the drawing layers, keeping the world and all its controls in place. */
function switchMapStyle(): void {
  style = style === "atlas" ? "cel" : "atlas";
  look = style === "atlas" ? LOOK_ATLAS : LOOK_STANDARD;
  chart = style === "atlas" ? planChart(world) : null;
  paintTerrain();
  effects = createEffects(world, cellPixels, look);
  overlay = createNationOverlay(world, displayCells, cellPixels, look);
  nationImage = new ImageData(new Uint8ClampedArray(overlay.pixels.buffer), world.width, world.height);
  clearTimeout(sharpTimer);
  sharp = buildSharp();
  redrawNations();
  draw();
  styleButton.textContent = style === "atlas" ? "Classic map" : "Parchment map";
  const url = new URL(location.href);
  if (style === "atlas") url.searchParams.delete("style");
  else url.searchParams.set("style", style);
  history.replaceState(null, "", url);
  if (chart) void Promise.all(ATLAS_FONTS.map((font) => document.fonts.load(font))).then(draw);
}
const styleButton = makeButton(style === "atlas" ? "Classic map" : "Parchment map", "Switch map style while keeping your progress", switchMapStyle);

/**
 * Switches between the flat map and the 3D relief view, keeping the world as it is.
 * `await import(...)` fetches the 3D code (and three.js) only now, so people who never
 * use 3D never download it.
 */
async function switchView(): Promise<void> {
  if (!relief) {
    try {
      const { createReliefView } = await import("./render3d/relief");
      relief = createReliefView(world, canvas);
      relief.canvas.id = "map3d";
      canvas.after(relief.canvas);
      const view = relief;
      attachMapMouse(view.canvas, (event) => {
        const point = view.mapPointAt(event);
        return point ? cellAtPoint(world, ...point) : undefined;
      });
    } catch (error) {
      alert(`This browser can't show the 3D map: ${(error as Error).message}`);
      return;
    }
  }
  show3d = !show3d;
  setPictureScale(show3d ? relief.skinScale : 1);
  canvas.style.display = show3d ? "none" : "";
  relief.canvas.style.display = show3d ? "block" : "none";
  fitMap();
  viewButton.textContent = show3d ? "Flat map" : "3D map";
  const url = new URL(location.href);
  if (show3d) url.searchParams.set("view", "3d");
  else url.searchParams.delete("view");
  history.replaceState(null, "", url);
}
const viewButton = makeButton("3D map", "Show the map as raised terrain you can swing around (key V): drag to turn, wheel to zoom, right-drag to slide", () => void switchView());

function goTo(newSeed: string, newStyle: string = style, newStart: string = startToText(start)): void {
  const params = new URLSearchParams({ seed: newSeed });
  if (newStyle !== "atlas") params.set("style", newStyle);
  if (show3d) params.set("view", "3d");
  params.set("start", newStart);
  location.search = params.toString();
}

const seedBox = document.createElement("input");
seedBox.type = "text";
seedBox.value = seed;
seedBox.title = "World seed: same seed = same world and history";
seedBox.addEventListener("keydown", (e) => {
  if (e.key === "Enter") goTo(seedBox.value.trim() || seed);
});

const recorder = createRecorder(canvas, () => `realm-forge-${seed}.webm`);
const recordButton = makeButton("Record", "Record the map as a WebM video", () => {
  if (recorder.recording) recorder.stop();
  else recorder.start();
  recordButton.textContent = recorder.recording ? "Stop recording" : "Record";
  recordButton.classList.toggle("recording", recorder.recording);
});

// How history opens: old kingdoms (5 to 10) sharing the land, or small nations in empty land.
const startPicker = document.createElement("select");
startPicker.title = "How history opens (restarts this world from year 0)";
for (const value of ["5", "6", "7", "8", "9", "10", "open"]) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = value === "open" ? "Open land" : `${value} kingdoms`;
  startPicker.append(option);
}
startPicker.value = startToText(start);
startPicker.addEventListener("change", () => goTo(seed, style, startPicker.value));

/** A short italic line in a menu, saying what the controls under it are for. */
function menuNote(text: string): HTMLElement {
  const note = document.createElement("div");
  note.className = "menu-note";
  note.textContent = text;
  return note;
}
// The Atlas menu: which world, how it opens, and saving or recording it.
atlasMenu.append(
  menuNote("World seed: same seed, same history"),
  seedBox,
  makeButton("New world", "Generate the world for the seed in the box", () => goTo(seedBox.value.trim() || seed)),
  makeButton("Random world", "Generate a world from a new random seed", () => goTo(`world-${Date.now().toString(36)}`)),
  menuNote("How history opens"),
  startPicker,
  document.createElement("hr"),
  makeButton("Save", "Download this moment in history as a file", () => saveSnapshot(state)),
  makeButton("Load", "Continue from a saved file", async () => {
    try {
      const snapshot = await pickSnapshot();
      sessionStorage.setItem(LOAD_KEY, JSON.stringify(snapshot));
      goTo(snapshot.seed);
    } catch (error) {
      alert(`Couldn't read that file: ${(error as Error).message}`);
    }
  }),
  recordButton,
);
// The View menu: how the map is shown.
viewMenu.append(
  makeButton("Whole map", "Zoom out to show the whole map (key 0). Zoom in with the mouse wheel, double-click or +, and drag to move.", () => setCamera(WHOLE_MAP)),
  styleButton,
  viewButton,
);
element("#rail-sub").textContent = `A chronicle of the world “${seed}”`;
// A rail menu closes when you click anywhere outside it, and opening one closes the other.
const menus = [...document.querySelectorAll<HTMLDetailsElement>("#rail .menu")];
document.addEventListener("click", (event) => {
  for (const menu of menus) if (!menu.contains(event.target as Node)) menu.open = false;
});

// --- Settings, keys, hover ---
createSettings(settingsPanel, layers, () => {
  if (!layers.settlements && selectedCity !== null) closePopup();
  redrawNations(); // the Races, Cultures and Faiths toggles change the overlay itself
  draw();
});
/** Switches a land-tint layer on or off, and any other tint off. */
function toggleTint(layer: "races" | "cultures" | "faiths"): void {
  const on = !layers[layer];
  layers.races = layers.cultures = layers.faiths = false;
  layers[layer] = on;
  redrawNations();
  draw();
}
// The layer bar (UI-IDEAS item 6): each button and its key do the same thing.
const HEAT_NAMES: Record<HeatKind, string> = { unrest: "Unrest", control: "Control", devastation: "Devastation", development: "Development" };
const colorByButtons: LayerButton[] = [
  { label: "Realms", key: "n", title: "Each realm in its own color; N alone hides them", isOn: () => layers.nations && overlayTint() === "nation", toggle: () => {
    if (overlayTint() !== "nation") layers.races = layers.cultures = layers.faiths = false;
    else layers.nations = !layers.nations;
    redrawNations();
    draw();
  } },
  { label: "Peoples", key: "r", title: "Land tinted by the people who live there", isOn: () => layers.races, toggle: () => toggleTint("races") },
  { label: "Faiths", key: "f", title: "Land tinted by faith", isOn: () => layers.faiths, toggle: () => toggleTint("faiths") },
  { label: "Cultures", key: "k", title: "Land tinted by culture", isOn: () => layers.cultures, toggle: () => toggleTint("cultures") },
];
const showButtons: LayerButton[] = [
  { label: "Armies", key: "w", title: "Army camps and marches", isOn: () => layers.armies, toggle: () => {
    layers.armies = !layers.armies;
    present(performance.now());
  } },
  { label: "War effects", key: "e", title: "War fronts, battles, smoke and unrest", isOn: () => layers.effects, toggle: () => {
    layers.effects = !layers.effects;
    if (layers.effects) effects.refresh(state);
    present(performance.now());
  } },
  { label: "Alliances", key: "a", title: "Lines between allied capitals", isOn: () => layers.alliances, toggle: () => {
    layers.alliances = !layers.alliances;
    draw();
  } },
  { label: "Cities", key: "t", title: "Cities and their districts; zoom in for towns and villages", isOn: () => layers.settlements, toggle: () => {
    layers.settlements = !layers.settlements;
    if (!layers.settlements && selectedCity !== null) closePopup();
    draw();
  } },
  { label: "Resources", key: "m", title: "Gold, timber, iron and other deposits", isOn: () => layers.resources, toggle: () => {
    layers.resources = !layers.resources;
    draw();
  } },
  // H: no heatmap → each heatmap in turn → none again.
  { label: "Heatmap", key: "h", title: "Unrest, control, devastation or development, in turn", isOn: () => heat !== null, toggle: () => {
    const next = heat === null ? 0 : HEAT_KINDS.indexOf(heat) + 1;
    heat = HEAT_KINDS[next] ?? null;
    redrawNations();
    draw();
  } },
];
/** What the legend under the layer bar shows for the layers that are on. */
function layerLegend(): LegendItem[] {
  const items: LegendItem[] = [];
  if (layers.races) for (const race of PLAYABLE_RACES) items.push({ label: RACES[race].plural, swatch: RACE_COLORS[race]! });
  if (layers.faiths) for (const faith of Object.keys(FAITHS).map(Number) as FaithKind[]) items.push({ label: FAITHS[faith].name.replace(/^the /, ""), swatch: FAITH_COLORS[faith]! });
  if (layers.cultures) items.push({ label: "Each culture in the color of the realm it began in", swatch: "transparent" });
  if (layers.nations && overlayTint() === "nation") items.push({ label: "Hatched: a vassal's land, in its overlord's color", swatch: VASSAL_HATCH_LEGEND });
  if (heat) items.push({ label: `${HEAT_NAMES[heat]}: low → high`, swatch: `linear-gradient(90deg, ${HEAT_RAMP.map((stop) => stop.color).join(", ")})` });
  return items;
}
const KEYS_TEXT = "Keys: Space play/pause · → step a year · + − 0 zoom (or wheel, double-click, drag) · N realms · R peoples · F faiths · K cultures · W armies · E war effects · A alliances · T towns · M resources · H heatmaps · C cell outlines and numbers · P ruler card · V 3D map";
const layerBar = createLayerBar(element("#layer-bar"), colorByButtons, showButtons, layerLegend, KEYS_TEXT);
for (const button of [...colorByButtons, ...showButtons]) {
  onKey(button.key, () => {
    button.toggle();
    layerBar.refresh();
  });
}
onKey("c", () => {
  layers.cells = !layers.cells;
  draw();
});
onKey("p", () => rulerCard.toggle());
onKey("v", () => void switchView());
/**
 * What the mouse does on a map picture, flat or 3D: hover to inspect a cell and see its
 * ruler, click a realm to pick it as your war target. `cellAt` finds the cell under the mouse.
 * (A `function` declaration, so `switchView` above can call it.)
 */
function attachMapMouse(target: HTMLCanvasElement, cellAt: CellFinder): void {
  showCellOnHover(target, infoPanel, () => state, cellAt, () => layers.cells);
  target.addEventListener("mousemove", (event) => {
    const cell = cellAt(event);
    rulerCard.hover((cell && state.nations.get(state.state.owner[cell.id]!)) ?? null);
  });
  target.addEventListener("mouseleave", () => rulerCard.hover(null));
  // Click a realm for its card; playing (M20), it's also your war target. A drag to move the map isn't a click.
  let pressedAt: [number, number] = [0, 0];
  target.addEventListener("mousedown", (event) => (pressedAt = [event.clientX, event.clientY]));
  target.addEventListener("click", (event) => {
    if (Math.hypot(event.clientX - pressedAt[0], event.clientY - pressedAt[1]) > CLICK_SLOP) return;
    const cell = cellAt(event);
    const owner = cell ? state.state.owner[cell.id]! : 0;
    const city = cell && layers.settlements && state.state.settlement[cell.id] === Settlement.City && state.cityNames.has(cell.id) ? cell.id : null;
    if (owner === 0 && city === null) {
      closePopup();
      return;
    }
    selectedCity = city;
    openPopup(owner, event);
    draw();
    if (!owner) return;
    realmTab.show(owner, state);
    if (!state.player) return;
    warRoom.showTab("play");
    playTab.pickTarget(owner);
  });
}
attachMapMouse(canvas, (event) => cellUnderMouse(canvas, world, event, camera));
attachZoom(canvas, bounds, () => camera, setCamera);

redrawNations();
draw();
warRoom.update(state);
worldBand.update(state);
requestAnimationFrame(frame);
// ?view=3d opens straight into the 3D view.
if (query.get("view") === "3d") void switchView();
// Canvas text can't wait for a font, so draw again once the parchment map's fonts arrive.
if (chart) void Promise.all(ATLAS_FONTS.map((font) => document.fonts.load(font))).then(draw);
