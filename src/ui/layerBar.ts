// The row of map layer buttons under the playback bar, with a legend for what's showing (UI-IDEAS item 6).
// Each button has a key too; both do the same thing, so the buttons always match the keys.

/** One switch on the bar. */
export interface LayerButton {
  label: string;
  /** Its keyboard key, lower case. */
  key: string;
  /** Tooltip: what it shows. */
  title: string;
  isOn: () => boolean;
  toggle: () => void;
}

/** One line of the legend: a swatch and its meaning, or a ramp from low to high. */
export interface LegendItem {
  label: string;
  /** A plain color, or a CSS background such as a gradient. */
  swatch: string;
}

export interface LayerBar {
  /** Lights up the buttons that are on and redraws the legend (after a key press, say). */
  refresh(): void;
}

/**
 * Builds the bar inside `container`: "Color by" buttons, "Show" buttons, a "?" that shows
 * `keysText`, and under them the legend from `legend()`.
 */
export function createLayerBar(container: HTMLElement, colorBy: LayerButton[], show: LayerButton[], legend: () => LegendItem[], keysText: string): LayerBar {
  const row = document.createElement("div");
  row.className = "layer-row";
  const buttons = new Map<LayerButton, HTMLButtonElement>();

  // `kind` styles the buttons: "choice" (pick one way to color the land) or "switch" (show or hide a thing).
  const group = (title: string, list: LayerButton[], kind: "choice" | "switch") => {
    const name = document.createElement("span");
    name.className = "layer-group";
    name.textContent = title;
    row.append(name);
    for (const layer of list) {
      const b = document.createElement("button");
      b.className = kind;
      b.textContent = layer.label;
      b.title = `${layer.title} (key ${layer.key.toUpperCase()})`;
      b.addEventListener("click", () => {
        layer.toggle();
        bar.refresh();
      });
      buttons.set(layer, b);
      row.append(b);
    }
  };
  group("Color by", colorBy, "choice");
  group("Show", show, "switch");

  const keys = document.createElement("div");
  keys.className = "layer-keys";
  keys.textContent = keysText;
  keys.hidden = true;
  const help = document.createElement("button");
  help.className = "help";
  help.textContent = "?";
  help.title = "Show every key";
  help.addEventListener("click", () => {
    keys.hidden = !keys.hidden;
    help.classList.toggle("active", !keys.hidden);
  });
  row.append(help);

  const legendRow = document.createElement("div");
  legendRow.className = "layer-legend";
  container.append(row, legendRow, keys);

  const bar: LayerBar = {
    refresh() {
      for (const [layer, b] of buttons) b.classList.toggle("active", layer.isOn());
      legendRow.replaceChildren(
        ...legend().map((item) => {
          const entry = document.createElement("span");
          const swatch = document.createElement("i");
          swatch.style.background = item.swatch;
          entry.append(swatch, item.label);
          return entry;
        }),
      );
    },
  };
  bar.refresh();
  return bar;
}
