import {gripMap,voiceName,gripLabel,bassGrips} from "./slash.js";
import { strings, types, pitches, enumerate, flats,tones } from "./music.js";
import { selections } from "./shapes.js";
import { resolve } from "./harmony.js";

export function sounding(f) {
  return f
    .flatMap((x, i) => (x < 0 ? [] : [strings[i] + x]))
    .sort((a, b) => a - b);
}
// Written octave follows the natural letter, including B sharp and C flat.
export function written(m, map, v) {
  const note = voiceName(m, map, v);
  const accidental = (note.length - 1) * (note.includes("♭") ? -1 : 1);
  return note + ((m - accidental - pitches.indexOf(note[0])) / 12 - 1);
}
export function formula(type) {
  const [, degrees, ...steps] = types[type];
  return steps.map((step, i) => {
    const d = Number(degrees[i]);
    const diff = step - [0, 0, 2, 4, 5, 7, 9, 11][d];
    return {
      step,
      label:
        (diff < 0 ? "♭" : "♯").repeat(Math.abs(diff)) +
        (d === 2 && type.endsWith("9") ? 9 : d),
    };
  });
}
export function fixed(type) {
  return formula(type).map(
    ({ step, label }) => 48 + step + (label === "9" ? 12 : 0),
  );
}
export const progression = "1 5 6m 4";
const grips = [
  ["x3201x/032010", "3200xx/210000", "x0221x/002310", "1332xx/134200"],
  ["xx2010/002010", "xx0003/000003", "xx2210/002310", "xx3211/004311"],
];
export const routes = grips.map((row) =>
  progression.split(" ").map((degree, i) => {
    const { root, name, type } = resolve(0, "C", degree);
    const [frets, digits] = row[i].split("/");
    const f = Array.from(frets, (x) => (x === "x" ? -1 : +x));
    const notes = f.map((x, j) => (x < 0 ? -1 : (strings[j] + x) % 12));
    const fingers = Array.from(digits, Number);
    const bar = digits === "004311" ? { i: 4, j: 5, n: 1, fret: 1 } : undefined;
    const v = {
      f,
      notes,
      fingers,
      pos: Math.min(...f.filter((x) => x > 0)),
      bar,
    };
    return { degree, ...voicing(root, type, name, v) };
  }),
);
export const motion = (a, b) => (a === b ? "→" : a < b ? "↑" : "↓");

export function gripIndex(list, frets) {
  const key = frets.join();
  return list.findIndex((v) => v.f.join() === key);
}
const cache = new Map();
export function choices(root, type, bassPc) {
  if(bassPc!=null)return bassGrips({root,name:flats[root],type,bassPc,bass:tones(root,flats[root],type)[bassPc]??flats[bassPc]});
  const key = root + ":" + type;
  if (!cache.has(key)) {
    const list = selections(root, type);
    for (const g of routes.flat()) {
      if (
        g.root === root &&
        g.type === type &&
        gripIndex(list, g.v.f) < 0
      )
        list.push(g.v);
    }
    const more = enumerate(root, type);
    for (const interval of types[type].slice(2)) {
      const examples = more.filter(
        (v) => sounding(v.f)[0] % 12 === (root + interval) % 12,
      );
      for (const v of [
        examples[0],
        examples.find((v) => v.pos >= 5 && !v.f.includes(0)),
        examples.find((v) => sounding(v.f).length === types[type].length),
      ]) {
        if (v && gripIndex(list, v.f) < 0) list.push(v);
      }
    }
    cache.set(key, list);
  }
  return cache.get(key);
}
export function grip([root, type, index,bass], name = flats[root]) {
  const list=choices(root,type,bass);
  return {...voicing(root,type,name,list[index]),list};
}
export function voicing(root, type, name, v) {
  const map = gripMap(v,root,name,type);
  const notes = sounding(v.f),
    bass = notes[0] % 12;
  return {
    root,
    type,
    v,
    map,
    name,
    notes,
    bass,
    chord: gripLabel(v,root,name,type),
  };
}
export function lanes({ notes, root }) {
  return [
    notes.find((m) => m % 12 === root),
    notes[0],
    ...Array.from({ length: 4 }, (_, i) => notes.slice(1, -1)[i]),
    notes.at(-1),
  ];
}
