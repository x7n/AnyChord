import { strings, pitches } from "./music.js";

// Equal temperament with a minimum tap area at the bridge end.
export function neckHTML(lo, hi, flipped, cell) {
  const frets = Array.from({ length: hi - lo + 1 }, (_, i) => i + lo);
  const columns = frets
    .map((f) =>
      f === 0
        ? "46px"
        : `minmax(${hi - lo <= 5 ? 44 : 44 + Math.round(38 * (2 ** (-f / 12) - 0.25))}px,${2 ** ((24 - f) / 12)}fr)`,
    )
    .join(" ");
  const header = frets.map((f) => `<b>${f}</b>`).join("");
  const rows = Array.from({ length: 6 }, (_, i) => {
    const s = flipped ? 6 - i : i + 1;
    return (
      `<b class="tuning">${s} · ${pitches[strings[6 - s] % 12]}</b>` +
      frets
        .map((f) => {
          const dot =
            f === 12
              ? i === 1 || i === 3
              : i === 2 && [3, 5, 7, 9, 15, 17, 19].includes(f);
          return `<div class="slot${dot ? " pearl" : ""}" data-course="${s}" data-position="${f}" style="--gauge:${0.9 + s * 0.54}px">${cell(s, f)}</div>`;
        })
        .join("")
    );
  }).join("");
  return `<div class="fingerboard" data-short="${hi - lo <= 5}" style="grid-template-columns:48px ${columns}"><b class="tuning">♪</b>${header}${rows}</div>`;
}
export function pluck(root, s) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const slot of root.querySelectorAll(`[data-course="${s}"] button`)) {
    slot.animate(
      [
        { translate: "0 0" },
        { translate: "0 -2px" },
        { translate: "0 2px" },
        { translate: "0 -1px" },
        { translate: "0 1px" },
        { translate: "0 0" },
      ],
      { duration: 190, pseudoElement: "::before" },
    );
  }
}
export function link(root, from, to) {
  const board = root.querySelector(".fingerboard");
  board.querySelector(".pitch-link")?.remove();
  if (!from || !to) return;
  const point = (p) => {
    const cell = board.querySelector(
      `[data-course="${p.string}"][data-position="${p.fret}"]`,
    );
    return [
      cell.offsetLeft + cell.offsetWidth / 2,
      cell.offsetTop + cell.offsetHeight / 2,
    ];
  };
  const [x, y] = point(from),
    [u, v] = point(to);
  board.insertAdjacentHTML(
    "beforeend",
    `<svg class="pitch-link" aria-hidden="true" width="100%" height="100%"><path d="M${x},${y} L${u},${v}" stroke="#ffd784" stroke-width="4" stroke-dasharray="7 3"/></svg>`,
  );
}
