import assert from "node:assert/strict";
import { enumerate, pitches, flats, types } from "./music.js";
import { selections, validFavorite } from "./shapes.js";

const openC = {
  f: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0],
  notes: [-1, 0, 4, 7, 0, 4], pos: 1, level: 0,
};
const savedC = (shape, name = "C", type = "major") =>
  validFavorite([`0_${name}_${type}_-1_3_2_0_1_0`, [shape, 0, name, type]]);
assert(savedC(openC));
assert(savedC(openC, "B♯"));
assert(!savedC(openC, "D"));
assert(!savedC(openC, "C", "m"));
assert(!savedC(openC, "C", "7"));
for (const change of [
  { pos: 2 }, { omitted: true }, { fingers: [1, 3, 2, 0, 1, 0] },
  { fingers: [0, 3, 2, 1, 1, 0] }, { fingers: [0, 0, 2, 0, 1, 0] },
  { fingers: [0, 2, 2, 0, 1, 0] }, { fingers: [0, 1, 2, 0, 3, 0] },
]) assert(!savedC({ ...openC, ...change }), JSON.stringify(change));

const fullF = {
  f: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1],
  notes: [5, 0, 5, 9, 0, 5], pos: 1, level: 1,
  bar: { i: 0, j: 5, n: 1, fret: 1 },
};
const savedF = (v) => validFavorite([["5_F_major", ...v.f].join("_"), [v, 5, "F", "major"]]);
assert(savedF(fullF));
for (const bar of [null, { ...fullF.bar, n: 2 }, { ...fullF.bar, j: 4 }, { ...fullF.bar, fret: 2 }])
  assert(!savedF({ ...fullF, bar }));
for (const fret of [-1, 0]) {
  const v = structuredClone(fullF);
  v.f[1] = fret;
  v.notes[1] = fret < 0 ? -1 : 9;
  v.fingers[1] = 0;
  assert(!savedF(v));
  v.bar.i = 4;
  v.fingers[0] = 2;
  v.fingers[3] = 3;
  assert(savedF(v));
}

let generated = 0, curated = 0;
for (const [root, name] of pitches.entries()) {
  for (const type of Object.keys(types)) {
    const all = enumerate(root, type);
    const picks = selections(root, type);
    generated += all.length;
    curated += picks.length;
    for (const grip of [...all, ...picks]) {
      const stored = JSON.parse(JSON.stringify(grip));
      for (const label of new Set([name, flats[root]])) {
        const key = [root, label, type, ...stored.f].join("_");
        assert(validFavorite([key, [stored, root, label, type]]), key);
      }
    }
  }
}
console.log("Favorite round trips", { generated, curated });
