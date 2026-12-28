export const keyTonics = [
  "C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B",
  "C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "G♯", "A", "B♭", "B",
];
export const keyLabels = keyTonics.map(
  (name, i) => name + (i < 12 ? " 大调" : " 自然小调"),
);
export const keyOptions = keyLabels.map((n) => "<option>" + n + "</option>").join("");
export function chordLabel(name, type, bass = "") {
  return name + (type === "major" ? "" : type) + (bass ? "/" + bass : "");
}
export const chineseQualities = {
  大: "major",
  大三: "major",
  小: "m",
  小三: "m",
  减: "dim",
  增: "aug",
  属七: "7",
  大七: "maj7",
  小七: "m7",
  半减七: "m7b5",
  减七: "dim7",
};
export const qualityAliases = { ...chineseQualities, M: "major" };
export const strings = [40, 45, 50, 55, 59, 64];
export const pitches = [
  "C",
  "C♯",
  "D",
  "D♯",
  "E",
  "F",
  "F♯",
  "G",
  "G♯",
  "A",
  "A♯",
  "B",
];
export const flats = [
  "C",
  "D♭",
  "D",
  "E♭",
  "E",
  "F",
  "G♭",
  "G",
  "A♭",
  "A",
  "B♭",
  "B",
];
export const types = {
  major: ["大三和弦", "135", 0, 4, 7],
  m: ["小三和弦", "135", 0, 3, 7],
  7: ["属七和弦", "1357", 0, 4, 7, 10],
  maj7: ["大七和弦", "1357", 0, 4, 7, 11],
  m7: ["小七和弦", "1357", 0, 3, 7, 10],
  sus2: ["挂二和弦", "125", 0, 2, 7],
  sus4: ["挂四和弦", "145", 0, 5, 7],
  dim: ["减三和弦", "135", 0, 3, 6],
  aug: ["增三和弦", "135", 0, 4, 8],
  5: ["强力和弦", "15", 0, 7],
  6: ["大六和弦", "1356", 0, 4, 7, 9],
  m6: ["小六和弦", "1356", 0, 3, 7, 9],
  dim7: ["减七和弦", "1357", 0, 3, 6, 9],
  m7b5: ["半减七和弦", "1357", 0, 3, 6, 10],
  mMaj7: ["小大七和弦", "1357", 0, 3, 7, 11],
  add9: ["加九和弦", "1352", 0, 4, 7, 2],
  madd9: ["小加九和弦", "1352", 0, 3, 7, 2],
  "7sus4": ["属七挂四和弦", "1457", 0, 5, 7, 10],
  9: ["属九和弦", "13572", 0, 4, 7, 10, 2],
  maj9: ["大九和弦", "13572", 0, 4, 7, 11, 2],
  m9: ["小九和弦", "13572", 0, 3, 7, 10, 2],
  "6/9": ["六九和弦", "13562", 0, 4, 7, 9, 2],
};
export function spell(root, degree, pitch) {
  const letter = "CDEFGAB"[
    ("CDEFGAB".indexOf(root[0]) + Number(degree) - 1) % 7
  ];
  const diff = ((pitch - pitches.indexOf(letter) + 18) % 12) - 6;
  return letter + (diff < 0 ? "♭" : "♯").repeat(Math.abs(diff));
}
export function tones(root, name, type) {
  const [, degrees, ...steps] = types[type];
  return Object.fromEntries(
    steps.map((s, i) => [(root + s) % 12, spell(name, degrees[i], root + s)]),
  );
}
// A barre may pass under higher fretted notes, never through open strings.
function assign(f, lo, hi) {
  const groups = [];
  for (let fret = lo; fret <= hi; fret++) {
    for (let i = 0; i < 6; i++)
      if (f[i] === fret) groups.push({ fret, i, j: i });
  }
  const choices = [groups];
  for (const [a, g] of groups.entries())
    for (let b = a + 1; b < groups.length; b++) {
      const h = groups[b];
      if (h.fret !== g.fret || f.slice(g.i, h.i).some((x) => x < g.fret)) break;
      if (g.fret !== lo && h.i - g.i > 2) continue;
      choices.push([
        ...groups.slice(0, a),
        { ...g, j: h.i },
        ...groups.slice(b + 1),
      ]);
    }
  let best;
  for (const gs of choices) {
    if (gs.length > 4) continue;
    const fingers = Array(6).fill(0);
    let bar,
      penalty = 0,
      feasible = true;
    for (const [k, g] of gs.entries()) {
      let n = Math.min(
        4 - gs.length + k + 1,
        Math.max(k + 1, g.fret - lo + 1, k ? gs[k - 1].n + 1 : 1),
      );
      if (k === gs.length - 1 && k && Math.abs(g.i - gs[k - 1].i) >= 4 && n < 4)
        n = 4;
      g.n = n;
      if (g.i !== g.j) {
        bar = g;
        penalty += g.j - g.i === 1 ? 2 : 1;
        if (n === 4 && g.j - g.i > 1) penalty += 3;
      }
      for (let i = g.i; i <= g.j; i++) if (f[i] === g.fret) fingers[i] = n;
      if (k) {
        const prev = gs[k - 1];
        const stretch = g.fret - prev.fret - (n - prev.n);
        const across = Math.max(0, prev.i - g.j, g.i - prev.j);
        if (
          stretch > 1 ||
          (stretch > 0 && across >= 4) ||
          (n - prev.n === 1 && across === 5)
        )
          feasible = false;
        if (stretch > 0 || across >= 4) penalty += 2;
      }
    }
    if (!feasible) continue;
    const cost = gs.length + penalty;
    if (!best || cost < best.cost)
      best = { fingers, bar: bar && { ...bar }, cost };
  }
  return best;
}
export function enumerate(root, type, bassPc) {
  const notes = types[type].slice(2).map((x) => (x + root) % 12);
  const added = bassPc != null && !notes.includes(bassPc);
  if (added) notes.push(bassPc);
  const options = strings.map((s) => [
    -1,
    ...Array.from({ length: 16 }, (_, i) => i).filter((i) =>
      notes.includes((s + i) % 12),
    ),
  ]);
  const result = [],
    f = [];
  function visit(i, lo = 16, hi = 0) {
    if (i < 6) {
      for (const x of options[i]) {
        f[i] = x;
        const min = x > 0 ? Math.min(lo, x) : lo,
          max = Math.max(hi, x);
        if (max - min <= 3) visit(i + 1, min, max);
      }
      return;
    }
    const midi = f.map((x, j) => (x < 0 ? -1 : x + strings[j]));
    const played = midi.filter((x) => x >= 0);
    if (bassPc != null && Math.min(...played) % 12 !== bassPc) return;
    if (added && played.filter(m => m % 12 === bassPc).length !== 1) return;
    if (played.length < (type === "5" ? 2 : 3)) return;
    const holes =
      midi.findLastIndex((x) => x >= 0) -
      midi.findIndex((x) => x >= 0) +
      1 -
      played.length;
    if (holes > 1 || (holes && played.length < 4)) return;
    if (new Set(played.map((x) => x % 12)).size !== notes.length) return;
    const hand = assign(f, lo, hi);
    if (!hand) return;
    const pos = hi ? lo : 1,
      span = hi - pos,
      inverted = Math.min(...played) % 12 !== root;
    const level =
      holes || span === 3 || hand.cost >= 6
        ? 2
        : hand.bar || pos > 3 || hi > 4 || hand.cost >= 4
          ? 1
          : 0;
    const score =
      level * 100 +
      pos * 2 +
      hand.cost +
      span +
      inverted * 10 +
      holes * 8 -
      played.length * 4;
    result.push({
      ...hand,
      pos,
      level,
      score,
      f: [...f],
      notes: midi.map((x) => x % 12),
    });
  }
  visit(0);
  // Surface different left-hand shapes before variants that only change open strings.
  result.sort((a, b) => a.score - b.score);
  const seen = new Set();
  for (const v of result) {
    const key = v.f.map((x) => Math.max(x, 0)).join();
    if (seen.has(key)) v.score += 17;
    seen.add(key);
  }
  return result.sort((a, b) => a.score - b.score);
}

export function fretLabel(n) {
  if (n < 0) return "不弹";
  if (n === 0) return "空弦";
  return (
    (n >= 20 ? "二十" : n >= 10 ? "十" : "") +
    ("一二三四五六七八九"[(n % 10) - 1] ?? "") +
    "品"
  );
}

export const steps = (key) =>
  key >= 12 ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
export const qualityAt = (key, i) =>
  ["major", "m", "m", "major", "major", "m", "dim"][
    (i + (key >= 12 ? 5 : 0)) % 7
  ];

export const pitchName = (midi) => pitches[midi % 12] + (Math.floor(midi / 12) - 1);
