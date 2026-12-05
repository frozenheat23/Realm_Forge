/** A new element with a class and some text. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function labelled(text: string, input: HTMLElement): HTMLElement {
  const row = el("label", "sandbox-field");
  row.append(el("span", "", text), input);
  return row;
}

/** Fills a drop-down with options, keeping the chosen one if it's still there. */
export function fill(select: HTMLSelectElement, options: [string, string][], blank?: string): void {
  const before = select.value;
  select.replaceChildren();
  if (blank !== undefined) select.append(new Option(blank, ""));
  for (const [value, label] of options) select.append(new Option(label, value));
  if ([...select.options].some((o) => o.value === before)) select.value = before;
}
