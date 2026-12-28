import { fretLimit, rangeControl } from "./fret-range.js";
import {parseChord,convert,minimum,gripLabel,bassGrips,gripMap,voiceName,bassKind} from "./slash.js";
import { storage } from "./storage.js";
import { activities, record } from "./activity.js";
import {
  strings, pitches, flats, types, fretLabel, tones, steps,
  keyLabels, keyOptions, keyTonics,
} from "./music.js";
import { selections } from "./shapes.js";

export function pitchAt(string, fret) {
  return (strings[string] + fret) % 12;
}
export function degrees(pc, key = 0) {
  const delta = (pc - key + 24) % 12;
  const scale = steps(key);
  const i = scale.indexOf(delta);
  if (i >= 0) return [String(i + 1)];
  const above = scale.findIndex((n) => n > delta);
  const lower = above < 0 ? 7 : above;
  return ["♯" + lower, "♭" + ((lower % 7) + 1)];
}
export function degreePitch(input, key = 0) {
  const match = /^([#♯升b♭降]?)([1-7])$/.exec(
    input.normalize("NFKC").replace(/\s/g, ""),
  );
  if (!match) return null;
  const adjust = !match[1] ? 0 : /[♯#升]/.test(match[1]) ? 1 : -1;
  return (key + steps(key)[Number(match[2]) - 1] + adjust + 12) % 12;
}
export function readName(input) {
  const s = input
    .normalize("NFKC")
    .replaceAll("𝄫", "bb")
    .replaceAll("𝄪", "##")
    .replace(/\s/g, "")
    .replaceAll("♯", "#")
    .replaceAll("♭", "b");
  const m = /^([a-gA-G])([#b]*)(.*)$/.exec(s);
  if (!m || /#b|b#/.test(m[2]) || m[2].length > 2) return null;
  const root =
    (pitches.indexOf(m[1].toUpperCase()) +
      [...m[2]].reduce((n, x) => n + (x === "#" ? 1 : -1), 0) +
      1200) %
    12;
  return { root, suffix: m[3] };
}
const aliases = {
  maj: "major",
  Maj: "major",
  Maj7: "maj7",
  Min: "m",
  Min7: "m7",
  min: "m",
  minor: "m",
  "-": "m",
  M7: "maj7",
  Δ7: "maj7",
  min7: "m7",
  "-7": "m7",
  "°": "dim",
  "°7": "dim7",
  "+": "aug",
  ø7: "m7b5",
  ø: "m7b5",
  sus: "sus4",
};
const setKey = (a) => [...new Set(a)].sort((a, b) => a - b).join(",");
const sounding = (v) => setKey(v.notes.filter((x) => x >= 0));
const chordSet = (root, quality) =>
  setKey(quality.slice(2).map((x) => (root + x) % 12));
export function matches(input, q) {
  if (!q.v) {
    const note = readName(input);
    return (
      (note && !note.suffix ? note.root : degreePitch(input, q.key)) ===
      pitchAt(q.string, q.fret)
    );
  }
  const normalized = input.normalize("NFKC").replace(/\s/g, "")
    .replaceAll("𝄫", "bb").replaceAll("𝄪", "##");
  const key = q.key ?? 0;
  let chord;
  try {
    chord = convert(parseChord(normalized, key, 1, aliases), key);
  } catch {
    return false;
  }
  const { root, type, bassPc: bass } = chord;
  const actual=minimum(q.v.f)%12;
  if(bass!=null?bass!==actual:actual!==q.root)return false;
  const expected=types[type].slice(2).map(x=>(x+root)%12);
  if(bass!=null)expected.push(bass);
  return setKey(expected)===sounding(q.v);
}
const pool = [];
for (let root = 0; root < 12; root++)
  for (const type of [
    "major",
    "m",
    "7",
    "maj7",
    "m7",
    "sus2",
    "sus4",
    "6",
    "m6",
    "m7b5",
    "dim7",
    "add9",
  ])
    for (const v of selections(root, type))
      if (!v.omitted) pool.push({ root, type, v });
const id = (q) => (q.v ? q.v.f.join(",") : [q.key, q.string, q.fret].join("-"));
const sample = (arr) => arr[Math.floor(Math.random() * arr.length)];
const interpretations = new Map();
for (let r = 0; r < 12; r++)
  for (const t of Object.values(types)) {
    const key = chordSet(r, t);
    interpretations.set(key, (interpretations.get(key) || 0) + 1);
  }
const chordName = (q) => gripLabel(q.v,q.root,flats[q.root],q.type);
export function reverseTargets(grips) {
  const unique = grips.filter((q) => interpretations.get(sounding(q.v)) === 1);
  const sounds = new Set(unique.map((q) => sounding(q.v)));
  return sounds.size >= 4 ? unique : [];
}
export const reversePool = reverseTargets(pool);
// Name-the-chord questions require a stated bass for these non-root voicings.
for(const raw of ["G/B","G7/B","C/E","F/A","Am/G","C/D","C6/9/E"]){
  const c=convert(parseChord(raw),0);
  pool.push({root:c.root,type:c.type,v:bassGrips(c)[0]});
}
export function alternatives(target) {
  const used = new Set([sounding(target.v)]);
  const candidates = reversePool
    .map((q) => {
      const diff = target.v.f.filter((f, i) => f !== q.v.f[i]).length;
      const distance = Math.abs(target.v.pos - q.v.pos);
      return {
        q,
        cost:
          diff * 3 +
          distance * 2 +
          (q.root === target.root ? 0 : 3) +
          Math.random(),
      };
    })
    .sort((a, b) => a.cost - b.cost);
  const choices = [target];
  for (const { q } of candidates) {
    const set = sounding(q.v);
    if (used.has(set)) continue;
    used.add(set);
    choices.push(q);
    if (choices.length === 4) break;
  }
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices;
}
function contrast(target, other) {
  const lines = [];
  for (let i = 0; i < 6; i++) {
    if (target.v.f[i] === other.v.f[i]) continue;
    const note = (q) =>
      fretLabel(q.v.f[i]) +
      (q.v.notes[i] < 0
        ? ""
        : " " + tones(q.root, flats[q.root], q.type)[q.v.notes[i]]);
    lines.push(6 - i + " 弦 " + note(target) + " ↔ " + note(other));
  }
  return (
    chordName(target) + " ↔ " + chordName(other) + " · " + lines.join("，")
  );
}
export function memory(diagram, buttons) {
  const $ = (s) => document.querySelector(s);
  const board = $("#board"),
    answer = $("#guess");
  const key = $("#noteKey"),
    toggle = $("#showDegrees");
  key.innerHTML = keyOptions;
  let shown = false,
    assisted = false,
    first = true,
    firstMs = 0,
    timer,
    number = 1,
    hit;
  const limit = 6;
  const rounds = [false, false, false];
  const roundMode = $("#memory .roundMode");
  roundMode.onclick = () => {
    rounds[mode] = !rounds[mode];
    number = 1;
    next();
    focusQuestion();
  };
  const pad = $("#pad");
  function showPad(i) {
    const numeric = !!i;
    buttons("#answerMode", ["音名", "相对级数"], i, showPad);
    pad.replaceChildren();
    for (const accidental of ["♯", "", "♭"]) {
      for (const base of numeric ? "1234567" : "CDEFGAB") {
        const label = numeric ? accidental + base : base + accidental;
        const b = document.createElement("button");
        b.textContent = label;
        b.disabled = number > limit;
        b.onclick = () => finish(false, b);
        pad.append(b);
      }
    }
  }
  showPad(0);
  const cells = [];
  const states = [0, 1, 2].map(() => ({
    wrong: new Map(),
    total: 0,
    correct: 0,
    ms: 0,
  }));
  let mode = 0,
    current,
    locked,
    start,
    active = false,
    elapsed = 0;
  const stringNames = ["六弦", "五弦", "四弦", "三弦", "二弦", "一弦"];
  // Keep the cell references in pitch order while reversing whole DOM rows.
  const flip = $("#flipStrings");
  const preference = "anychord-low-string-first";
  const scroller = board.parentElement;
  function revealFocus(control) {
    queueMicrotask(() => {
      if (control.matches(":focus-visible"))
        control.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  }
  board.addEventListener("focusin", ({ target }) => {
    revealFocus(target);
  });
  function orient(reversed) {
    const left = scroller.scrollLeft;
    flip.setAttribute("aria-pressed", String(reversed));
    board.classList.toggle("reversed", reversed);
    for (const row of reversed ? [...rows].reverse() : rows)
      board.append(...row);
    scroller.scrollLeft = left;
  }
  let rows, limitFret;
  const low = $("#low");
  function rebuild(value) {
    limitFret = value;
    const min = Math.min(value, Math.max(0, low.selectedIndex));
    low.innerHTML = Array.from({ length: value + 1 }, (_, f) => "<option>" + fretLabel(f) + "</option>").join("");
    low.selectedIndex = min;
    $("#noteRange").replaceChildren();
    rangeControl($("#noteRange"), value, (n) => {
      rebuild(n);
      changeNote();
    }, (zh) => zh, "high");
    board.dataset.short = value === 5;
    board.style.gridTemplateColumns = "var(--string-width) 44px repeat(" + value + ", minmax(44px, 1fr))";
    cells.length = 0;
    board.innerHTML =
      "<b>弦序</b>" +
      Array.from({ length: limitFret + 1 }, (_, f) => "<b>" + fretLabel(f) + "</b>").join(
        "",
      );
    for (let s = 5; s >= 0; s--) {
      board.insertAdjacentHTML(
        "beforeend",
        "<strong>" + stringNames[s] + "</strong>",
      );
      for (let f = 0; f <= limitFret; f++) {
        const b = document.createElement("button");
        b.setAttribute("aria-label", stringNames[s] + fretLabel(f));
        b.onclick = () => {
          if (current?.string !== s || current.fret !== f)
            changeNote(() => ask({ key: key.selectedIndex, string: s, fret: f }));
        };
        if (
          (s === 3 && [3, 5, 7, 9, 15, 17, 19].includes(f)) ||
          ([4, 2].includes(s) && f === 12)
        )
          b.className = "inlay";
        if (!f) b.classList.add("nut");
        b.style.setProperty("--gauge", [5, 4, 3, 2, 1.5, 1][s] + "px");
        if (s <= 2) b.classList.add("wound");
        b.append(document.createElement("span"));
        cells.push({ b, s, f });
        board.append(b);
      }
    }
    rows = Array.from(board.querySelectorAll("strong"), (label, i) => [
      label,
      ...cells.slice(i * (limitFret + 1), (i + 1) * (limitFret + 1)).map((cell) => cell.b),
    ]);
    orient(storage.getItem(preference, ["true", "false"]) === "true");
  }
  rebuild(fretLimit());
  flip.onclick = () => {
    const reversed = !board.classList.contains("reversed");
    orient(reversed);
    storage.setItem(preference, String(reversed));
  };
  function paint() {
    const k = key.selectedIndex;
    $("#prompt").textContent = number > limit ? "已完成" :
      stringNames[current.string] +
      " · " +
      fretLabel(current.fret) +
      " 是几级？";
    $("#rules").textContent =
      keyLabels[k] +
      "，1 是主音 " +
      keyTonics[k] +
      "。按所选音阶从 1 数到 7，每品升一个半音。♯ 升半音，♭ 降半音，例如 ♯1 和 ♭2 等音。随机起品只限制随机出题的最低品。";
    for (const { b, s, f } of cells) {
      const degree = shown ? degrees(pitchAt(s, f), k)[0] : "";
      b.firstChild.textContent = degree;
      b.setAttribute(
        "aria-label",
        stringNames[s] + fretLabel(f) + (shown ? " " + degree : ""),
      );
    }
    toggle.textContent = shown ? "隐藏全部音阶" : "显示全部音阶";
    toggle.setAttribute("aria-pressed", shown);
    $("#hintStatus").textContent = assisted
      ? "本题已显示全部音阶，不计分。隐藏全部音阶后从下一题恢复计分。"
      : !first && shown
        ? "首答已计分，显示全部音阶不会改变记录。"
        : "点击任意弦品可选题，左右滑动查看高把位。";
  }
  toggle.onclick = () => {
    shown = !shown;
    assisted ||= first && shown;
    paint();
  };
  key.onchange = () => {
    changeNote(() => ask({ ...current, key: key.selectedIndex }, false, assisted));
  };
  function availableMisses() {
    return [...states[mode].wrong.values()].filter(q => mode || q.fret <= limitFret);
  }
  function stats() {
    const a = states[mode];
    $("#results").textContent =
      "正确 " +
      a.correct +
      " / " +
      a.total +
      " · 正确率 " +
      (a.total ? Math.round((100 * a.correct) / a.total) + "%" : "—") +
      " · 平均 " +
      (a.total ? (a.ms / a.total / 1000).toFixed(1) + " 秒" : "—");
    const count = availableMisses().length;
    $("#review").disabled = !count;
    $("#review").textContent = "错题复练 (" + count + ")";
  }
  function ask(q, center = true, usedHint = false) {
    clearTimeout(timer);
    roundMode.textContent = rounds[mode] ? "自由练习" : "六题挑战";
    $("#memory .actions strong").textContent = rounds[mode] ? number + " / " + limit : "自由练习 · 不限题数";
    $("#another").textContent = "下一题";
    first = true;
    for (const b of pad.children) {
      b.className = "";
      b.disabled = false;
    }
    current = q;
    locked = false;
    elapsed = 0;
    start = performance.now();
    $("#feedback").textContent = "";
    answer.value = "";
    answer.disabled = false;
    $("#submitGuess").disabled = $("#reveal").disabled = false;
    if (mode === 0) {
      key.selectedIndex = q.key;
      assisted = shown || usedHint;
      paint();
      const target = cells[(5 - q.string) * (limitFret + 1) + q.fret].b;
      board.querySelector("[aria-current]")?.removeAttribute("aria-current");
      target.setAttribute("aria-current", "true");
      const focused = board.querySelector("button:focus-visible");
      if (focused) revealFocus(focused);
      else if (center)
        scroller.scrollLeft = target.offsetLeft - scroller.clientWidth / 2;
    } else if (mode === 2) {
      const options = alternatives(q);
      const area = $("#reverse");
      area.replaceChildren();
      $("#prompt").textContent = "选择指法 · " + chordName(q);
      for (const option of options) {
        const b = document.createElement("button");
        b.innerHTML = diagram(
          option.v,
          option.root,
          flats[option.root],
          option.type,
          "quiz",
        );
        b.setAttribute("aria-describedby", "prompt");
        b.onclick = () => finish(false, b, option);
        area.append(b);
      }
      area.explanation = () => {
        for (const [i, b] of [...area.children].entries()) {
          b.disabled = true;
          if (options[i] === q) b.className = "correct";
          b.insertAdjacentHTML(
            "beforeend",
            "<b>" + chordName(options[i]) + "</b>",
          );
        }
        return (
          "　" +
          options
            .filter((x) => x !== q)
            .map((x) => contrast(q, x))
            .join("。")
        );
      };
    } else {
      $("#prompt").textContent = "这个指型是什么和弦？";
      $("#anonymous").innerHTML = diagram(
        q.v,
        q.root,
        pitches[q.root],
        q.type,
        "quiz",
        "guessDiagram",
      );
    }
    stats();
  }
  function next() {
    const prev = current && id(current);
    if (mode === 2)
      return ask(
        sample(
          reversePool.filter(
            (q) =>
              id(q) !== prev &&
              (!current?.v || sounding(q.v) !== sounding(current.v)),
          ),
        ),
      );
    if (mode) return ask(sample(pool.filter((q) => id(q) !== prev)));
    const min = $("#low").selectedIndex,
      max = limitFret;
    const choices = [];
    for (let string = 0; string < 6; string++)
      for (let fret = min; fret <= max; fret++)
        if (id({ key: key.selectedIndex, string, fret }) !== prev)
          choices.push({ key: key.selectedIndex, string, fret });
    ask(sample(choices));
  }
  function change(i) {
    number = 1;
    mode = i;
    $("#boardArea").hidden = !!mode;
    $("#guessForm").hidden = mode !== 1;
    $("#anonymous").hidden = mode !== 1;
    $("#reverse").hidden = mode !== 2;
    if (mode === 1) {
      answer.placeholder = "如 C、F#m、Bbmaj7";
      $("#rules").textContent =
        "接受等音与同音集的其他和弦名。大小写有区别，m 表示小三，M 表示大三。指定低音题请写斜线，如 G/B。级数答案以 C 大调为准。";
    } else if (mode === 2) {
      $("#rules").textContent =
        "四张图中只有一张符合目标和弦。点错可重选，只记首答。";
    }
    next();
  }
  function finish(reveal, button, option) {
    if (locked) return;
    if (mode === 1 && !reveal && !answer.value.trim()) {
      answer.focus();
      return;
    }
    const a = states[mode],
      q = current;
    const ok =
      !reveal &&
      (mode === 2
        ? sounding(q.v) === sounding(option.v)
        : matches(mode ? answer.value : button.textContent, q));
    const ms = elapsed + performance.now() - start;
    const practice = !mode && assisted;
    const retry = !first;
    if (first) firstMs = ms;
    if (first && !practice) {
      a.ms += ms;
      a.total++;
      record(activities[mode], ok, ms);
      if (ok) {
        a.correct++;
        a.wrong.delete(id(q));
      } else a.wrong.set(id(q), q);
    }
    first = false;
    stats();
    hit = ok;
    schedule();
    if (mode !== 1 && !ok && !reveal) {
      button.className = "incorrect";
      $("#feedback").textContent = "× 这个位置不对，直接选另一个。";
      return;
    }
    locked = true;
    if (button && mode === 0) button.className = "correct";
    let why;
    if (mode === 2) {
      why =
        chordName(q) +
        " · 和弦音 " +
        types[q.type]
          .slice(2)
          .map((x) => tones(q.root, flats[q.root], q.type)[(q.root + x) % 12])
          .join(" · ") +
        "。" +
        $("#reverse").explanation();
    } else if (mode) {
      const n = [1, 3, 8, 10].includes(q.root)
          ? flats[q.root]
          : pitches[q.root],
        map = gripMap(q.v,q.root,n,q.type);
      why =
        gripLabel(q.v,q.root,n,q.type) +
        " · " +
        types[q.type][0] +
        "。从低到高 " +
        q.v.f.flatMap((x,i)=>x<0?[]:[x+strings[i]]).sort((a,b)=>a-b)
          .map((x) => voiceName(x, map, q.v))
          .join("、") +
        "。去掉重复音，以 " +
        n +
        " 为根，按 " +
        types[q.type].slice(2).join("、") +
        " 个半音得到 " +
        types[q.type]
          .slice(2)
          .map((x) => map[(x + q.root) % 12])
          .join("、") +
        "。同音集可有其他解释。";
      if(q.v.bassName)why=gripLabel(q.v,q.root,n,q.type)+" · "+bassKind(q.root,q.type,minimum(q.v.f)%12)+" · "+q.v.bassName;
      $("#anonymous").innerHTML = diagram(q.v, q.root, n, q.type, "normal", "guessDiagram");
    } else {
      const base = pitchAt(q.string, 0),
        pc = pitchAt(q.string, q.fret);
      why =
        (pitches[pc] === flats[pc]
          ? pitches[pc]
          : pitches[pc] + " / " + flats[pc]) +
        " = " +
        degrees(pc, q.key).join(" / ") +
        "。从空弦 " +
        degrees(base, q.key)[0] +
        " 升 " +
        q.fret +
        " 个半音，即 " +
        Math.floor(q.fret / 12) +
        " 个八度加 " +
        (q.fret % 12) +
        " 个半音。";
      const octave = q.fret >= 12 ? q.fret - 12 : q.fret + 12;
      if (octave <= limitFret) why += "与同弦" + fretLabel(octave) + "相差一个八度。";
    }
    $("#feedback").textContent =
      (practice
        ? reveal
          ? "提示练习揭晓，不计分"
          : "✓ 提示练习答对，不计分"
        : ok
          ? retry
            ? "✓ 改对了，保留首答记录"
            : "✓ 正确"
          : reveal
            ? "已揭晓，计入错题"
            : "回答错误，请到「错题复练」中复习") +
      " · " +
      (firstMs / 1000).toFixed(1) +
      " 秒　" +
      why;
    answer.disabled = $("#submitGuess").disabled = $("#reveal").disabled = true;
  }
  $("#guessForm").onsubmit = (e) => {
    e.preventDefault();
    if (mode) finish(false);
  };
  $("#reveal").onclick = () => finish(true);
  function focusQuestion() {
    const control =
      mode === 0 ? pad.firstElementChild : mode === 1 ? answer : $("#reverse button");
    control.focus();
    revealFocus(control);
  }
  function schedule() {
    clearTimeout(timer);
    if (!rounds[mode] && (mode !== 0 || !hit)) return;
    // A free fretboard answer may advance while the learner is navigating
    // other frets. Keep their keyboard focus on that fret.
    timer = setTimeout(rounds[mode] ? advance : next, hit ? (mode ? 3600 : 1600) : 5200);
  }
  function step() {
    clearTimeout(timer);
    if (rounds[mode] && number === limit) {
      number++;
      if (!locked) $("#feedback").textContent = "已完成";
      locked = true;
      for (const b of pad.children) b.disabled = true;
      $("#memory .actions strong").textContent = "已完成";
      $("#another").textContent = "再练一次";
      answer.disabled = $("#submitGuess").disabled = $("#reveal").disabled = true;
      for (const b of $("#reverse").children) b.disabled = true;
      $("#another").focus();
      return;
    }
    number = !rounds[mode] || number > limit ? 1 : number + 1;
  }
  function advance() {
    step();
    if (number > limit) return;
    next();
    focusQuestion();
  }
  $("#another").onclick = advance;
  $("#review").onclick = () => {
    number = 1;
    if (!mode) shown = false;
    ask(sample(availableMisses()));
    focusQuestion();
  };
  function changeNote(select = next) {
    if (rounds[0] && !first && number <= limit) step();
    if (number <= limit) return select();
    board.querySelector("[aria-current]")?.removeAttribute("aria-current");
    $("#feedback").textContent = "";
    paint();
    stats();
  }
  low.onchange = () => changeNote();
  return (visible, selected) => {
    if (visible && selected === 0 && limitFret !== fretLimit()) {
      rebuild(fretLimit());
      if (!mode) changeNote();
    }
    if (visible && (!current || mode !== selected)) change(selected);
    if (visible && !active) {
      if (!first && number <= limit) schedule();
      start = performance.now();
    } else if (!visible && active) {
      clearTimeout(timer);
      elapsed += performance.now() - start;
    }
    active = visible;
  };
}
