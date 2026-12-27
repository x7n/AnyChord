import { pitches, strings, tones } from "./music.js";

// Low E to high E. Each transformation moves just one sounding string.
export const shapes = {
  A: {
    major: "x02220",
    m: "x02210",
    sus2: "x02200",
    sus4: "x02230",
    7: "x02020",
    maj7: "x02120",
    m7: "x02010",
  },
  D: {
    major: "xx0232",
    m: "xx0231",
    sus2: "xx0230",
    sus4: "xx0233",
    7: "xx0212",
    maj7: "xx0222",
    m7: "xx0211",
  },
  E: {
    major: "022100",
    m: "022000",
    sus4: "022200",
    7: "020100",
    maj7: "021100",
    m7: "020000",
  },
};
const tiers = [
  ["major", "m"],
  ["sus2", "sus4"],
  ["7", "maj7", "m7"],
];
export const qualities = (level) => tiers.slice(0, level).flat();
export const degrees = [
  "1",
  "",
  "2",
  "♭3",
  "3",
  "4",
  "",
  "5",
  "",
  "",
  "♭7",
  "7",
];
export const rootMidi = (root) =>
  48 + pitches.indexOf(root) - (root === "A" ? 12 : 0);
export function voicing(root, quality) {
  const pc = pitches.indexOf(root),
    names = tones(pc, root, quality);
  return [...shapes[root][quality]].flatMap((digit, i) => {
    if (digit === "x") return [];
    const fret = Number(digit),
      midi = strings[i] + fret;
    return [
      {
        string: 6 - i,
        fret,
        midi,
        note: names[midi % 12],
        degree: degrees[(midi - pc) % 12],
      },
    ];
  });
}
export function questions(mode, level) {
  const list = [];
  for (const root of Object.keys(shapes)) {
    const options = qualities(level).filter((q) => shapes[root][q]);
    for (const quality of options) {
      const notes = voicing(root, quality);
      function add(source, index) {
        list.push({
          mode,
          root,
          quality,
          source,
          notes,
          index,
          target: ["h1", root, quality, source, index].join(":"),
        });
      }
      if (mode === "color") add("-", 0);
      if (mode === "build") notes.forEach((_, i) => add("-", i));
      if (mode === "transform")
        for (const source of options) {
          const before = voicing(root, source);
          const changed = notes.map((n, i) => n.fret !== before[i].fret);
          if (changed.filter(Boolean).length === 1)
            add(source, changed.indexOf(true));
        }
    }
  }
  return list;
}
export function stats(events) {
  const n = events.length;
  if (!n) return null;
  const accuracy = events.filter((e) => e.correct).length / n;
  const hints = events.filter((e) => e.hinted).length / n;
  const ms = events.reduce((s, e) => s + e.ms, 0) / n;
  const score =
    accuracy *
    (1 - 0.4 * hints) *
    Math.min(1, 5000 / Math.max(1, ms)) *
    Math.min(1, n / 5);
  return { n, accuracy, hints, ms, score };
}
export function recommendLevel(history, mode) {
  const recent = history
    .filter((e) => e.mode === mode)
    .sort((a, b) => a.at - b.at)
    .slice(-16);
  const s = stats(recent);
  if (!s || s.n < 5 || s.accuracy < 0.7 || s.hints > 0.4 || s.ms > 10000)
    return 1;
  return s.n >= 10 && s.score >= 0.85 ? 3 : 2;
}
// Only misses and assisted attempts start a review schedule.
export function reviews(history) {
  const pending = new Map();
  for (const event of [...history].sort((a, b) => a.at - b.at)) {
    const key = JSON.stringify([
      event.mode,
      event.level,
      event.target,
      event.string,
      event.fret,
    ]);
    const previous = pending.get(key);
    const missed = !event.correct || event.hinted;
    if (!previous && !missed) continue;
    const stage = missed ? 0 : Math.min(4, previous.stage + 1);
    const due = event.at + [0, 10, 1440, 4320, 10080][stage] * 60000;
    pending.set(key, { event, stage, due });
  }
  return [...pending.values()].sort((a, b) => a.due - b.due);
}
