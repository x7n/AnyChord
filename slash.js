import {
  types,
  spell,
  tones,
  chordLabel,
  steps,
  qualityAt,
  keyTonics,
  qualityAliases,
  pitches,
  strings,
  enumerate,
} from "./music.js";

const aliases = {
  ...qualityAliases,
  "m7♭5": "m7b5",
  "(7)": "7",
};
const degreeAliases = {
  "(7sus4)": "7sus4",
  "(6)": "6",
  "(9)": "9",
  "(5)": "5",
  "(6/9)": "6/9",
};
const accidental = (mark) => (!mark ? 0 : /[b♭降]/.test(mark) ? -1 : 1);
const symbol = (n) => (n < 0 ? "♭" : n > 0 ? "♯" : "");
const letters = "CDEFGAB";
const degreePattern = /^([b♭降#♯升]?)([1-7])/;
const notePattern = /^([A-Ga-g])([b♭]{1,2}|[#♯]{1,2}|)/;
function pitch(text, source) {
  const degree = degreePattern.exec(text);
  if (degree)
    return {
      degree: +degree[2],
      alter: accidental(degree[1]),
      size: degree[0].length,
    };
  const note = notePattern.exec(text);
  if (!note) return null;
  const letter = note[1].toUpperCase(),
    change = accidental(note[2]) * note[2].length;
  return {
    name: letter + symbol(change).repeat(Math.abs(change)),
    pc: (pitches.indexOf(letter) + change + 12) % 12,
    source,
    size: note[0].length,
  };
}
export function normalizeSlashes(text) {
  return text.replace(/[^\s|-]+(?:[ \t]+[^\s|-]+)*/g, (group) => {
    if (!group.includes("/")) return group;
    const words = group.split(/[ \t]+/);
    const tokens = [];
    for (let i = 0; i < words.length; i++) {
      let token = words[i], candidate = token;
      for (let j = i + 1; j < words.length; j++) {
        if (!candidate.endsWith("/") && !words[j].startsWith("/")) break;
        candidate += words[j];
        if (candidate.split("/").length > 3) break;
        try {
          parseChord(candidate);
          token = candidate;
          i = j;
        } catch {
          continue;
        }
      }
      tokens.push(token);
    }
    return tokens.join(" ");
  });
}
export function parseChord(raw, source = 0, count = 1, quizAliases = {}) {
  const base = pitch(raw, source);
  if (!base) throw Error("请输入和弦音名或一至七级。");
  const rest = raw.slice(base.size);
  const sixNine = base.degree ? "(6/9)" : "6/9";
  const index = rest.indexOf("/", rest.startsWith(sixNine) ? sixNine.length : 0);
  const suffix = index < 0 ? rest : rest.slice(0, index);
  const low = index < 0 ? undefined : rest.slice(index + 1);
  let type = suffix;
  if (base.degree && Object.hasOwn(degreeAliases, suffix)) type = degreeAliases[suffix];
  else if (base.name && Object.hasOwn(quizAliases, suffix)) type = quizAliases[suffix];
  else if (Object.hasOwn(aliases, suffix)) type = aliases[suffix];
  if (
    suffix &&
    (!Object.hasOwn(types, type) ||
      (base.degree && /^\d/.test(suffix)))
  )
    throw Error(
      "第 " +
        count +
        " 项「" +
        raw +
        "」性质不清。请把和弦分开，属七写成 5属七 或 5(7)，纯数字只作连写。",
    );
  const bass = low === undefined ? null : pitch(low, source);
  if (low !== undefined && (!bass || bass.size !== low.length))
    throw Error(
      "斜线后只写一个音名或一至七级，如 G/B、5/7。六九和弦写 C6/9 或 1(6/9)。",
    );
  return {
    raw,
    base,
    degree: base.degree,
    type: type || (base.name || base.alter ? "major" : ""),
    bass,
  };
}

function resolvePitch(p, key, tonic) {
  if (p.degree) {
    const pc = (key + steps(key)[p.degree - 1] + p.alter + 12) % 12;
    return { pc, name: spell(tonic, p.degree, pc) };
  }
  if (key === p.source) return p;
  const src = keyTonics[p.source];
  const degree =
    ((letters.indexOf(p.name[0]) - letters.indexOf(src[0]) + 7) % 7) + 1;
  const pc = (p.pc + key - p.source + 24) % 12;
  const name = spell(tonic, degree, pc);
  return { pc, name: name.length <= 3 ? name : pitches[pc] };
}
export function convert(item, key, tonic = keyTonics[key], plainMajor = false) {
  const { pc: root, name } = resolvePitch(item.base, key, tonic);
  const type =
    item.type || (plainMajor ? "major" : qualityAt(key, item.degree - 1));
  const low = item.bass ? resolvePitch(item.bass, key, tonic) : null;
  const map = tones(root, name, type);
  const bass = low?.name ?? name;
  const label = chordLabel(name, type, low?.name);
  return {
    root,
    name,
    type,
    bass,
    bassPc: low?.pc,
    label,
    chord: label,
    query: low ? (plainMajor ? { ...item, type } : item) : null,
    notes: types[type].slice(2).map((step) => map[(root + step) % 12]),
  };
}
export function minimum(f) {
  return Math.min(...f.map((n, i) => (n < 0 ? Infinity : strings[i] + n)));
}
export function bassKind(root, type, pc) {
  return pc === root
    ? "原位"
    : types[type].slice(2).includes((pc - root + 12) % 12)
      ? "转位"
      : "附加低音";
}
export function bassHint(v, root, name, type) {
  if (name === "G" && type === "major" && v.bassName === "B" &&
      v.f.join() === "-1,2,0,0,0,3")
    return "六弦静音，五弦二品 B 最低，根音仍为 G。";
  return bassKind(root, type, minimum(v.f) % 12);
}
const cache = new Map();
export function bassGrips({ root, name, type, bassPc, bass }) {
  const key = [root, name, type, bassPc, bass].join(":");
  if (!cache.has(key)) {
    const list = enumerate(root, type, bassPc);
    if (root === 7 && type === "major" && bassPc === 11) {
      const index = list.findIndex((v) => v.f.join() === "-1,2,0,0,0,3");
      if (index >= 0) list.unshift(...list.splice(index, 1));
    }
    if (cache.size >= 128) cache.delete(cache.keys().next().value);
    for (const v of list) {
      v.bassName = bass;
      v.hint = bassHint(v, root, name, type);
    }
    cache.set(key, list);
  }
  return cache.get(key);
}
export function gripMap(v, root, name, type) {
  const map = tones(root, name, type);
  if (v.bassName) {
    const pc = minimum(v.f) % 12;
    map[pc] ??= v.bassName;
  }
  return map;
}
export function voiceName(midi, map, v) {
  return v?.bassName && midi === minimum(v.f) ? v.bassName : map[midi % 12];
}
export function gripLabel(v, root, name, type) {
  const pc = minimum(v.f) % 12;
  return chordLabel(
    name,
    type,
    v.bassName || (pc === root ? "" : tones(root, name, type)[pc]),
  );
}
