import { isRecord } from "./storage.js";
import { strings, spell, types } from "./music.js";

export const levels = ["入门", "进阶", "高级"];

export function diagramStart({ f, pos }) {
  return Math.max(...f) <= 4 ? 1 : pos;
}

// Low to high, frets followed by fingers. Zero means no fretting finger.
const open = {
  major:
    "x32010/032010 xx0232/000132 022100/023100 320003/210003 x02220/001230",
  m: "xx0231/000231 022000/023000 x02210/002310",
  7: "x32310/032410 xx0212/000213 020100/020100 320001/320001 x02020/001020 x21202/021304",
  maj7: "xx3210/003210 320002/310002 x32000/032000 xx0222/000111 021100/031200 x02120/002130",
  m7: "xx0211/000211 020000/020000 x02010/002010",
  sus2: "xx0230/000130 x02200/001200",
  sus4: "xx0233/000134 022200/012300 x02230/001240",
  5: "022xxx/013000 x022xx/001300 xx023x/000130",
  6: "x02222/001111 022120/023140",
  add9: "x32033/021034 024100/024100",
  "7sus4": "xx0213/000214 020200/010200 x02030/001030",
  mMaj7: "x02110/003120 021000/021000",
  9: "020102/020103",
};

// Reference voicings with root in bass. Shift the entire grip, including
// its barre, to the lowest fully fretted position for the requested root.
const movable = {
  "6/9": ["x32233/031124 五弦根音", "87778x/211130 六弦根音"],
  major: [
    "133211/134211 E型横按",
    "x13331/012341 A型横按",
    "xx1343/001243 D型",
  ],
  m: ["133111/134111 Em型横按", "x13321/013421 Am型横按", "xx1342/001342 Dm型"],
  7: ["131211/131211 E7型横按", "x13131/013141 A7型横按", "xx1323/001324 D7型"],
  maj7: [
    "1x221x/203410 低音跳弦",
    "x13231/013241 Amaj7型",
    "xx1333/001333 小横按",
  ],
  m7: [
    "131111/131111 Em7型横按",
    "x13121/013121 Am7型横按",
    "xx1322/001322 Dm7型",
  ],
  sus2: ["x13311/013411 Asus2型", "xx1341/001341 Dsus2型"],
  sus4: ["133311/123411 Esus4型", "x13341/012341 Asus4型"],
  5: ["133xxx/134000 六弦根音", "x133xx/013400 五弦根音"],
  6: ["8x798x/201430 六弦根音", "x35555/013333 A6型横按"],
  m6: ["8x788x/201340 六弦根音", "xx1312/001312 四弦根音"],
  dim7: ["8x787x/301420 六弦根音", "x3424x/023140 五弦根音"],
  m7b5: ["8x887x/203410 六弦根音", "x3434x/013240 五弦根音"],
  mMaj7: ["x13221/014231 AmMaj7型", "xx1332/001342 四弦根音"],
  add9: ["x54255/032144 五弦根音", "xx5435/003214 四弦根音"],
  "7sus4": ["131311/131411 六弦根音", "x13141/013141 五弦根音"],
  9: ["x32333/021333 五弦根音", "xx3243/002143 四弦根音"],
  maj9: ["x3243x/021430 五弦根音", "xx3253/002143 四弦根音"],
  m9: ["x3133x/021340 五弦根音", "xx3143/002143 四弦根音"],
  dim: ["x3454x/012430 五弦根音", "xx1242/001243 四弦根音"],
  aug: ["x3211x/032110 五弦根音", "xx3221/004231 四弦根音"],
  madd9: ["x5325x/032140 五弦根音", "xx5335/003114 四弦根音"],
};

function omitsFifth(root, type, notes) {
  return ["9", "maj9", "m9", "7"].includes(type) &&
    !notes.includes((root + 7) % 12);
}

export function selections(root, type) {
  const options = [];
  function add(pattern, shiftable) {
    const [frets, digits, label] = pattern.split(/[ /]/);
    const f = [...frets].map((x) => (x === "x" ? -1 : +x));
    const bass = f.findIndex((x) => x >= 0);
    const offset = (root + 24 - (strings[bass] % 12) - f[bass]) % 12;
    if (!shiftable && offset) return;
    if (shiftable) {
      const low = Math.min(...f.filter((x) => x > 0));
      const delta = offset + low > 12 ? offset - 12 : offset;
      f.forEach((x, i) => {
        if (x > 0) f[i] += delta;
      });
    }
    const fingers = [...digits].map(Number);
    let bar;
    for (let n = 1; n <= 4; n++) {
      const i = fingers.indexOf(n),
        j = fingers.lastIndexOf(n);
      if (j > i) bar = { i, j, n, fret: f[i] };
    }
    const notes = f.map((x, i) => (x < 0 ? -1 : (strings[i] + x) % 12));
    const omitted = omitsFifth(root, type, notes);
    const pos = Math.min(...f.filter((x) => x > 0));
    const level =
      Math.max(...f) - pos === 3 ||
      f
        .slice(
          bass,
          f.findLastIndex((x) => x >= 0),
        )
        .includes(-1)
        ? 2
        : shiftable || bar || fingers.includes(4)
          ? 1
          : 0;
    options.push({
      f,
      fingers,
      bar,
      notes,
      pos,
      level,
      omitted,
      hint: (label || "开放指型") + (omitted ? " · 省五音" : ""),
    });
  }
  if (open[type]) open[type].split(" ").forEach((p) => add(p, false));
  movable[type].forEach((p) => add(p, true));
  options.sort((a, b) => a.pos - b.pos);
  const picks = [];
  for (const v of options) {
    if (
      picks.some(
        (p) =>
          p.pos === v.pos ||
          (p.f.includes(0) &&
            v.f.every((x, i) => (x < 0 ? p.f[i] < 0 : x === p.f[i] + 12))),
      )
    )
      continue;
    if (["dim", "aug", "madd9"].includes(type)) v.hint = "备选 · " + v.hint;
    picks.push(v);
  }
  return picks;
}

export function validFavorite([key, args]) {
  if (!Array.isArray(args) || args.length !== 4) return false;
  const [v, root, name, type] = args;
  if (!isRecord(v) || !Number.isInteger(root) || root < 0 || root > 11 ||
      typeof name !== "string" || !/^[A-G][♯♭]{0,2}$/.test(name) ||
      spell(name, 1, root) !== name ||
      typeof type !== "string" || !Object.hasOwn(types, type)) return false;

  const { f, fingers, notes, bar, pos, level, hint, omitted = false } = v;
  const six = (a) => Array.isArray(a) && a.length === 6 && a.every(Number.isInteger);
  if (!six(f) || !six(fingers) || !six(notes) ||
      key !== [root, name, type, ...f].join("_") ||
      !Number.isInteger(level) || level < 0 || level >= levels.length ||
      (hint != null && (typeof hint !== "string" || /[<>&]/.test(hint)))) return false;

  const fretted = f.filter((x) => x > 0);
  if (pos !== (fretted.length ? Math.min(...fretted) : 1) ||
      Math.max(...f) - pos > 3 || omitted !== omitsFifth(root, type, notes)) return false;
  const expected = types[type].slice(2)
    .filter((step) => !omitted || step !== 7)
    .map((step) => (root + step) % 12);
  if (v.bassName != null) {
    const pc = Math.min(...f.map((x,i)=>x<0?Infinity:strings[i]+x))%12;
    if (typeof v.bassName!=="string" || !/^[A-G][♯♭]{0,2}$/.test(v.bassName) ||
        spell(v.bassName,1,pc)!==v.bassName) return false;
    if (!expected.includes(pc)) expected.push(pc);
  }
  const played = new Set(notes.filter((n) => n >= 0));
  if (played.size !== expected.length || !expected.every((n) => played.has(n))) return false;

  if (bar != null) {
    const { i, j, n, fret } = bar;
    if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j >= 6 || i >= j ||
        !(fret > 0) || fret !== f[i] || fret !== f[j] ||
        fingers[i] !== n || fingers[j] !== n ||
        f.slice(i, j + 1).some((x) => x < fret)) return false;
  }
  return f.every((x, i) => {
    if (x < -1 || x > 15 || notes[i] !== (x < 0 ? -1 : (strings[i] + x) % 12))
      return false;
    const finger = fingers[i];
    if (x <= 0) return finger === 0;
    if (finger < 1 || finger > 4) return false;
    if (bar != null && (finger === bar.n) !==
        (i >= bar.i && i <= bar.j && x === bar.fret)) return false;
    return fingers.every((other, j) =>
      other === finger ? i === j || finger === bar?.n : other < finger || f[j] >= x,
    );
  });
}
