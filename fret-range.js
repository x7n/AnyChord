import { storage } from "./storage.js";

const key = "anychord-fret-limit";
export const maxFret = 20;
export function fretLimit() {
  const saved = Number(storage.getItem(key));
  if (saved === 24) storage.setItem(key, "5");
  return Number.isInteger(saved) && saved >= 5 && saved <= maxFret ? saved : 5;
}

// A snapshot keeps a live question stable if another tab changes its preference.
export function rangeControl(root, limit, change, t, id = "") {
  const group = document.createElement("div");
  group.className = "fretRange";
  const label = document.createElement("label");
  label.textContent = t("末品", "Last fret");
  const select = document.createElement("select");
  if (id) select.id = id;
  for (let f = 5; f <= maxFret; f++) select.add(new Option(f, f));
  select.value = limit;
  function choose(value) {
    storage.setItem(key, String(value));
    if (value !== limit) change(value);
  }
  select.onchange = (event) => {
    event.stopPropagation();
    choose(Number(select.value));
  };
  label.append(select);
  group.append(label);
  for (const value of [5, 12, 15, 20]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = value;
    button.setAttribute("aria-pressed", value === limit);
    button.onclick = (event) => {
      event.stopPropagation();
      choose(value);
    };
    group.append(button);
  }
  root.prepend(group);
  return group;
}
