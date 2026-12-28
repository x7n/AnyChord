import { choices, formula, sounding, written } from "./color-model.js";
import { fretLabel, types } from "./music.js";
export const t = (zh, en) => (document.documentElement.lang === "en" ? en : zh);
export function gripOptions({ root, type, map, list=choices(root,type) }) {
  return list.map(
    (v, i) => [fretLabel(v.pos), written(sounding(v.f)[0], map, v), i + 1].join(" · "),
  );
}
export function describe({ notes, map, root, type, v }, other) {
  const repeated = [
    ...new Set(
      notes
        .filter((m, i) => notes.slice(0, i).some((x) => x % 12 === m % 12))
        .map((m) => map[m % 12]),
    ),
  ];
  const formulaView = formula(type)
    .map(({ step, label }) => {
      const pc = (step + root) % 12;
      const missing = !notes.some((m) => m % 12 === pc);
      const unique = other && !other.some((m) => m % 12 === pc);
      return (
        '<span class="' +
        (missing ? "absent" : unique ? "different" : "") +
        '">' +
        label +
        " · " +
        map[pc] +
        "</span>"
      );
    })
    .join("");
  const gaps = notes.slice(1).map((m, i) => m - notes[i]);
  const bass = notes[0] % 12;
  const inversion = types[type].slice(2).indexOf((bass - root + 12) % 12);
  const position =
    inversion<0?t("附加低音","Added bass"):inversion === 0
      ? t("原位", "Root position")
      : t("转位", "Inversion") + " " + inversion;
  return (
    '<div class="swatches">' +
    formulaView +
    "</div><p>" +
    position +
    " · " +
    t("低音", "Bass") +
    " " +
    written(notes[0], map, v) +
    " · " +
    t("最高音", "Top") +
    " " +
    written(notes.at(-1), map) +
    "</p><p>" +
    notes
      .map(
        (m) =>
          '<b class="' +
          (other?.includes(m) ? "retained" : "") +
          '">' +
          written(m, map, v) +
          "</b>",
      )
      .join(" · ") +
    "</p><p>" +
    t("重复", "Doubled") +
    " " +
    (repeated.join(" / ") || "—") +
    " · " +
    t("间距（半音）", "Gaps in semitones") +
    " " +
    gaps.join(" / ") +
    "</p>"
  );
}
