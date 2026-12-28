import { maxFret } from "./fret-range.js";
import { strings, steps } from "./music.js";
import { intervals } from "./ear.js";

const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const neck = strings.flatMap((open, i) =>
  Array.from({ length: maxFret + 1 }, (_, fret) => ({
    string: 6 - i,
    fret,
    midi: open + fret,
  })),
);

export function question(mode, level, rule, lo, hi, retry) {
  const jump = mode === "interval" || mode === "octave";
  let savedMidi, string, fret;
  if (retry) {
    if (mode === "explore" || typeof retry.target !== "string") return null;
    const [, r, a, b, m, s, f] = retry.target.split("|");
    if (r !== "exact" && (jump || r !== "degree")) return null;

    if (mode === "zone") {
      if (!Number.isInteger(+a) || +a < 0 || +a > 20) return null;
      lo = +a;
      if (lo + 4 > hi || +b !== lo + 4) return null;
      hi = lo + 4;
    } else if (
      a !== "0" ||
      (+b !== 24 && !(+b >= 5 && +b <= maxFret && Number.isInteger(+b)))
    )
      return null;
    rule = r;
    savedMidi = +m;
    string = +s;
    fret = +f;
  }
  const range = neck.filter((p) => p.fret >= lo && p.fret <= hi);
  const distances =
    mode === "octave"
      ? [12]
      : [
          [4, 5, 7],
          [2, 3, 4, 5, 7, 9],
          intervals.slice(1).map((_, i) => i + 1),
        ][level - 1];
  const available = new Set(range.map((p) => p.midi));
  let anchor, midi;
  if (jump) {
    if (retry) {
      anchor = range.find((p) => p.string === string && p.fret === fret);
      midi = savedMidi;
      if (!anchor || !available.has(midi)) return null;
      const delta = midi - anchor.midi;
      if ((level === 1 && delta < 0) || !distances.includes(Math.abs(delta)))
        return null;
    } else {
      const delta =
        pick(distances) * (level > 1 && Math.random() < 0.5 ? -1 : 1);
      anchor = pick(range.filter((p) => available.has(p.midi + delta)));
      midi = anchor.midi + delta;
    }
  } else {
    const scale = level === 1 ? [0, 4, 7] : steps(0);
    const candidates = [...available].filter(
      (n) =>
        scale.includes(n % 12) &&
        (mode !== "all" ||
          rule === "degree" ||
          range.filter((p) => p.midi === n).length > 1),
    );
    midi = retry ? savedMidi : pick(candidates);
    if (!candidates.includes(midi)) return null;
  }
  const answers = range.filter((p) =>
    rule === "degree" ? p.midi % 12 === midi % 12 : p.midi === midi,
  );
  const savedHi = retry ? Number(retry.target.split("|")[3]) : hi;
  const target = [
    "board1",
    rule,
    lo,
    savedHi,
    midi,
    anchor?.string ?? 0,
    anchor?.fret ?? 0,
  ].join("|");
  if (retry && retry.target !== target) return null;
  return { answers, anchor, midi, target, rule, lo, hi };
}
