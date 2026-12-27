import "./favorites.test.js";
import { enumerate, types, tones, pitches, flats, strings } from "./music.js";
import assert from "node:assert/strict";
let total = 0,
  min = Infinity;
for (let root = 0; root < 12; root++)
  for (const type in types) {
    const expected = new Set(types[type].slice(2).map((d) => (root + d) % 12));
    for (const n of [pitches[root], flats[root]]) {
      for (const [pc, label] of Object.entries(tones(root, n, type))) {
        const offset = (label.length - 1) * (label.includes("♭") ? -1 : 1);
        assert.equal((pitches.indexOf(label[0]) + offset + 12) % 12, +pc);
      }
    }
    const list = enumerate(root, type);
    min = Math.min(min, list.length);
    assert(list.length);
    assert.equal(new Set(list.map((v) => v.f.join())).size, list.length);
    total += list.length;
    for (const [idx, { f, bar, fingers, level }] of list.entries()) {
      if (idx) assert(list[idx - 1].level <= level);
      const played = new Set(),
        used = new Map();
      f.forEach((x, i) => {
        assert(x >= -1 && x <= 15);
        if (x >= 0) played.add((strings[i] + x) % 12);
        const finger = fingers[i];
        if (x <= 0) return assert.equal(finger, 0);
        assert(finger >= 1 && finger <= 4);
        if (used.has(finger))
          assert(
            bar &&
              bar.n === finger &&
              x === bar.fret &&
              i <= bar.j &&
              i >= bar.i,
          );
        used.set(finger, x);
      });
      assert.deepEqual(played, expected);
      if (bar) {
        assert.equal(fingers[bar.i], bar.n);
        assert.equal(fingers[bar.j], bar.n);
        assert(f.slice(bar.i, bar.j + 1).every((x) => x >= bar.fret));
      }
      assert(Math.max(...used.values()) - Math.min(...used.values()) <= 3);
    }
  }
for (const [root, t, shape] of [
  [0, "major", "-1,3,2,0,1,0"],
  [5, "major", "1,3,3,2,1,1"],
  [7, "major", "3,2,0,0,0,3"],
  [9, "m", "-1,0,2,2,1,0"],
  [2, "7", "-1,-1,0,2,1,2"],
]) {
  assert(
    enumerate(root, t).some((v) => v.f.join() === shape),
    shape,
  );
}
console.log({ total, min });

import { selections } from "./shapes.js";
let selected = 0;
for (let root = 0; root < 12; root++) {
  for (const type in types) {
    const picks = selections(root, type);
    assert(picks.length > 0 && picks.length <= 4);
    assert.equal(new Set(picks.map((v) => v.pos)).size, picks.length);
    const full = new Set(enumerate(root, type).map((v) => v.f.join()));
    for (const { f, fingers, notes, bar, omitted, hint } of picks) {
      selected++;
      const id = [root, type, ...f].join(" ");
      assert(
        hint && (omitted ? hint.includes("省五音") : full.has(f.join())),
        id,
      );
      assert.equal(
        notes.find((n) => n >= 0),
        root,
        id,
      );
      const expected = types[type].slice(2).filter((x) => !omitted || x !== 7);
      assert.deepEqual(
        new Set(notes.filter((n) => n >= 0)),
        new Set(expected.map((x) => (root + x) % 12)),
        id,
      );
      f.forEach((x, i) => {
        assert.equal(notes[i], x < 0 ? -1 : (strings[i] + x) % 12, id);
        assert(x >= -1 && x <= 15, id);
        assert(
          x > 0 ? fingers[i] >= 1 && fingers[i] <= 4 : fingers[i] === 0,
          id,
        );
        if (x <= 0) return;
        fingers.forEach((n, j) => {
          if (n > fingers[i]) assert(f[j] >= x, id);
          if (n === fingers[i] && j !== i)
            assert(bar?.n === n && f[j] === x, id);
        });
      });
      if (bar)
        assert(
          f.slice(bar.i, bar.j + 1).every((x) => x >= bar.fret),
          id,
        );
    }
  }
}
for (const [r, t, shape, digits] of [
  [0, "major", "x32010", "032010"],
  [0, "major", "x35553", "012341"],
  [7, "major", "320003", "210003"],
  [5, "major", "133211", "134211"],
  [9, "m", "x02210", "002310"],
  [11, "m", "x24432", "013421"],
  [0, "7", "x32310", "032410"],
  [2, "7", "xx0212", "000213"],
  [0, "maj7", "x35453", "013241"],
  [0, "m7", "x35343", "013121"],
  [0, "9", "x32333", "021333"],
  [0, "maj9", "x3243x", "021430"],
  [0, "m9", "x3133x", "021340"],
]) {
  assert(
    selections(r, t).some(
      (v) =>
        v.f.map((x) => (x < 0 ? "x" : x)).join("") === shape &&
        v.fingers.join("") === digits,
    ),
    shape,
  );
}
console.log({ selected });

import { paths, resolve } from "./harmony.js";
const majorKeys = "C D♭ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
const minorKeys = "C C♯ D E♭ E F F♯ G G♯ A B♭ B".split(" ");
for (const path of paths) {
  assert(!/(?<![a-z])[IViv]+(?![a-z])/.test(Object.values(path).join(" ")));
  assert.equal(path.symbols.length, path.steps.length, path.title);
  for (const [k, n] of (path.minor ? minorKeys : majorKeys).entries()) {
    const scale = path.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    for (const s of path.symbols) {
      const chord = resolve(k, n, s);
      assert(chord.notes.includes(chord.bass));
      const degrees = chord.notes.map((note) => {
        const pc =
          (pitches.indexOf(note[0]) +
            (note.length - 1) * (note.includes("♭") ? -1 : 1) +
            12 -
            k) %
          12;
        const letters = "CDEFGAB";
        const d = (letters.indexOf(note[0]) - letters.indexOf(n[0]) + 7) % 7;
        assert.equal(
          pc,
          path.minor && s === "5(7)" && d === 6 ? 11 : scale[d],
          n + s + note,
        );
        return d;
      });
      assert.deepEqual(
        degrees,
        degrees.map((_, i) => (degrees[0] + i * 2) % 7),
      );
      if (s.includes("/")) {
        assert.equal(chord.bass, chord.notes[1]);
        assert(
          enumerate(chord.root, chord.type).some(
            (v) =>
              !v.f.includes(0) &&
              Math.min(
                ...v.f.map((x, i) => (x < 0 ? Infinity : x + strings[i])),
              ) %
                12 ===
                (chord.root + types[chord.type][3]) % 12,
          ),
        );
      }
    }
  }
}
assert.equal(
  paths[1].symbols.map((s) => resolve(2, "D", s).chord).join(" "),
  "D A/C♯ Bm F♯m/A G D/F♯ G A",
);
assert.deepEqual(resolve(8, "G♯", "5(7)").notes, ["D♯", "F♯♯", "A♯", "C♯"]);
console.log(paths.length * 12, "transpositions");

import { fretLabel } from "./music.js";
import { diagramFrets, formulas, fretNames } from "./expectations.js";
assert.deepEqual(Array.from({ length: 26 }, (_, i) => fretLabel(i - 1)), fretNames);
assert.throws(
  () => diagramFrets("六弦至一弦 未知 三品 二品 空弦 一品 空弦"),
  /Unknown fret label/,
);

import { course, stages } from "./course.js";
import { parseInput, convert } from "./practice.js";
import { pitchAt, matches, degrees, degreePitch } from "./memory.js";
assert.equal(course.length, 30);
for (const u of course) {
  assert(u.question && u.answer && u.example && u.principle && stages[u.stage]);
  if (u.path != null) assert(paths[u.path]);
  for (const c of u.chords) assert(selections(c.root, c.type).length);
  assert.doesNotMatch(JSON.stringify(u), /\d\s*品/);
}
const groups = parseInput("1564 | 6m-5属七\n1 2");
assert.deepEqual(
  groups.map((g) => g.line),
  [0, 0, 1],
);
for (const [k, n, expected] of [
  [0, "C", "C G Am F"],
  [2, "D", "D A Bm G"],
  [21, "A", "Am Em F Dm"],
])
  assert.equal(
    groups[0].items.map((item) => convert(item, k, n).label).join(" "),
    expected,
  );
assert.equal(convert(groups[1].items[1], 21, "A").label, "E7");
for (const bad of ["0", "18", "1--5", "15m", "1||5", "5foo", "|", ""])
  assert.throws(() => parseInput(bad));
for (let s = 0; s < 6; s++)
  for (let f = 0; f <= 24; f++) {
    const q = { string: s, fret: f },
      pc = ([4, 9, 2, 7, 11, 4][s] + f) % 12;
    assert.equal(pitchAt(s, f), pc);
    assert(matches(pitches[pc], q) && matches(flats[pc], q));
    if (f >= 12) assert.equal(pc, pitchAt(s, f - 12));
  }
for (const [r, t, yes, no] of [
  [0, "major", ["C", "Cmaj", "B#"], ["Cm", "G"]],
  [1, "m", ["C#m", "Dbmin"], ["Db"]],
  [0, "6", ["C6", "Am7", "Am7/C"], ["Am", "C6/G"]],
  [6, "maj7", ["GbM7", "F#maj7"], ["F#m7"]],
]) {
  const q = { root: r, v: selections(r, t)[0] };
  for (const x of yes) assert(matches(x, q), x);
  for (const x of no) assert(!matches(x, q), x);
}
console.log("30 lessons, grouped degree input and 150 fretboard positions OK");

for (let key = 0; key < 24; key++) {
  const scale = key < 12 ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10];
  for (let string = 0; string < 6; string++)
    for (let fret = 0; fret <= 24; fret++) {
      const q = { string, fret, key },
        pc = pitchAt(string, fret);
      const expected = scale.indexOf((pc - key + 24) % 12);
      const names = degrees(pc, key);
      if (expected >= 0) assert.deepEqual(names, [String(expected + 1)]);
      else assert.equal(names.length, 2);
      for (const n of names) {
        assert.equal(degreePitch(n, key), pc);
        assert(matches(n, q));
      }
      for (let i = 0; i < 7; i++)
        for (const [prefix, d] of [
          ["", -0],
          ["♭", -1],
          ["♯", 1],
        ]) {
          assert.equal(
            matches(prefix + (i + 1), q),
            (key + scale[i] + 12 + d) % 12 === pc,
          );
        }
    }
}
assert.equal(degreePitch("#4"), degreePitch("b5"));
assert.equal(degreePitch("♯7", 21), degreePitch("♭1", 21));
assert.equal(degreePitch("8"), null);
console.log("24 keys × 150 positions, accidentals and enharmonics OK");

import { reversePool, alternatives } from "./memory.js";
const reverseSounds = reversePool.map(({ v }) => {
  const notes = v.f.flatMap((f, i) => (f < 0 ? [] : [(strings[i] + f) % 12]));
  return [...new Set(notes)].sort().join();
});
assert(new Set(reverseSounds).size >= 4);
for (const target of reversePool) {
  const opts = alternatives(target);
  assert.equal(opts.length, 4);
  assert.equal(
    new Set(
      opts.map((x) =>
        [...new Set(x.v.notes.filter((n) => n >= 0))].sort().join(),
      ),
    ).size,
    4,
  );
  const label =
    pitches[target.root] + (target.type === "major" ? "" : target.type);
  assert.deepEqual(
    opts.filter((o) => matches(label, o)),
    [target],
  );
  for (const opt of opts) {
    const pcs = new Set(
      opt.v.f.flatMap((f, i) => (f < 0 ? [] : [(strings[i] + f) % 12])),
    );
    const matches = [];
    for (let r = 0; r < 12; r++)
      for (const [t, desc] of Object.entries(types)) {
        if (
          pcs.size === desc.length - 2 &&
          desc.slice(2).every((n) => pcs.has((r + n) % 12))
        )
          matches.push([r, t]);
      }
    assert.deepEqual(matches, [[opt.root, opt.type]]);
  }
}
console.log(reversePool.length, "unambiguous reverse questions");

for (const [root, bass] of [
  [0, 48],
  [5, 53],
]) {
  const shape = selections(root, "major").find((v) => v.pos === 8);
  const midi = shape.f.flatMap((f, i) => (f < 0 ? [] : [strings[i] + f]));
  assert.equal(Math.max(...midi), 72);
  assert.equal(Math.min(...midi), bass);
}

for (const [key, labels] of [
  [0, "1 ♯1 2 ♯2 3 4 ♯4 5 ♯5 6 ♯6 7"],
  [21, "3 ♯3 4 ♯4 5 6 ♯6 7 ♯7 1 ♯1 2"],
]) {
  labels
    .split(" ")
    .forEach((degree, pc) => assert.equal(degrees(pc, key)[0], degree));
}
assert(!matches("C#b", { root: 0, v: selections(0, "major")[0] }));
for (const [t, data] of Object.entries(types))
  assert.deepEqual(data.slice(2), formulas[t]);
for (const root of [4, 9]) assert.equal(selections(root, "5")[0].level, 0);
