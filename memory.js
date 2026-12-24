import { strings, pitches, flats, types, fretLabel, tones } from "./music.js";
import { selections } from "./shapes.js";

export function pitchAt(string, fret) {
  return (strings[string] + fret) % 12;
}
const steps = (key) =>
  key >= 12 ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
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
  if (!m) return null;
  const root =
    (pitches.indexOf(m[1].toUpperCase()) +
      [...m[2]].reduce((n, x) => n + (x === "#" ? 1 : -1), 0) +
      1200) %
    12;
  return { root, suffix: m[3] };
}
const aliases = {
  "": "major",
  M: "major",
  maj: "major",
  Maj: "major",
  Maj7: "maj7",
  Min: "m",
  Min7: "m7",
  大: "major",
  大三: "major",
  小: "m",
  小三: "m",
  min: "m",
  minor: "m",
  "-": "m",
  M7: "maj7",
  Δ7: "maj7",
  大七: "maj7",
  min7: "m7",
  "-7": "m7",
  小七: "m7",
  属七: "7",
  减: "dim",
  "°": "dim",
  "°7": "dim7",
  减七: "dim7",
  增: "aug",
  "+": "aug",
  ø7: "m7b5",
  ø: "m7b5",
  半减七: "m7b5",
  sus: "sus4",
};
const setKey = (a) => [...new Set(a)].sort((a, b) => a - b).join(",");
export function matches(input, q) {
  if (!q.v) {
    const note = readName(input);
    return (
      (note && !note.suffix ? note.root : degreePitch(input, q.key)) ===
      pitchAt(q.string, q.fret)
    );
  }
  const [word, bass, ...extra] = input.split("/");
  const parsed = readName(word);
  if (!parsed || extra.length) return false;
  if (bass !== undefined) {
    const low = readName(bass);
    if (!low || low.suffix || low.root !== q.root) return false;
  }
  const { root, suffix } = parsed;
  const type = Object.hasOwn(aliases, suffix) ? aliases[suffix] : suffix;
  return (
    Object.hasOwn(types, type) &&
    setKey(types[type].slice(2).map((x) => (root + x) % 12)) ===
      setKey(q.v.notes.filter((x) => x >= 0))
  );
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
const sounding = (v) => setKey(v.notes.filter((x) => x >= 0));
const interpretations = new Map();
for (let r = 0; r < 12; r++)
  for (const t of Object.values(types)) {
    const key = setKey(t.slice(2).map((x) => (r + x) % 12));
    interpretations.set(key, (interpretations.get(key) || 0) + 1);
  }
const chordName = (q) => flats[q.root] + (q.type === "major" ? "" : q.type);
export const reversePool = pool.filter(
  (q) => interpretations.get(sounding(q.v)) === 1,
);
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
  if (choices.length !== 4) return null;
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
export function memory(diagram, buttons, major, minor) {
  const $ = (s) => document.querySelector(s);
  const board = $("#board"),
    answer = $("#guess");
  const key = $("#noteKey"),
    toggle = $("#showDegrees");
  key.innerHTML = [major, minor]
    .flatMap((names, i) =>
      names.map(
        (n) => "<option>" + n + (i ? " 自然小调" : " 大调") + "</option>",
      ),
    )
    .join("");
  let shown = false,
    assisted = false,
    first = true,
    firstMs = 0,
    timer,
    pending = false;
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
  for (const el of [$("#low"), $("#high")])
    el.innerHTML = Array.from(
      { length: 25 },
      (_, f) => "<option>" + fretLabel(f) + "</option>",
    ).join("");
  $("#high").selectedIndex = 24;
  const stringNames = ["六弦", "五弦", "四弦", "三弦", "二弦", "一弦"];
  board.innerHTML =
    "<b>弦序</b>" +
    Array.from({ length: 25 }, (_, f) => "<b>" + fretLabel(f) + "</b>").join(
      "",
    );
  for (let s = 5; s >= 0; s--) {
    board.insertAdjacentHTML(
      "beforeend",
      "<strong>" + stringNames[s] + "</strong>",
    );
    for (let f = 0; f <= 24; f++) {
      const b = document.createElement("button");
      b.setAttribute("aria-label", stringNames[s] + fretLabel(f));
      b.onclick = () => {
        if (current?.string !== s || current.fret !== f)
          ask({ key: key.selectedIndex, string: s, fret: f });
      };
      if (
        (s === 3 && [3, 5, 7, 9, 15, 17, 19, 21].includes(f)) ||
        ([4, 2].includes(s) && [12, 24].includes(f))
      )
        b.className = "inlay";
      b.style.setProperty("--gauge", [5, 4, 3, 2, 1.5, 1][s] + "px");
      if (s <= 2) b.classList.add("wound");
      b.append(document.createElement("span"));
      cells.push({ b, s, f });
      board.append(b);
    }
  }
  // Keep the cell references in pitch order while reversing whole DOM rows.
  const flip = $("#flipStrings");
  const preference = "anychord-low-string-first";
  const rows = Array.from(board.querySelectorAll("strong"), (label, i) => [
    label,
    ...cells.slice(i * 25, i * 25 + 25).map((cell) => cell.b),
  ]);
  function orient(reversed) {
    const left = board.parentElement.scrollLeft;
    flip.setAttribute("aria-pressed", String(reversed));
    board.classList.toggle("reversed", reversed);
    for (const row of reversed ? [...rows].reverse() : rows)
      board.append(...row);
    board.parentElement.scrollLeft = left;
  }
  orient(localStorage.getItem(preference) === "true");
  flip.onclick = () => {
    const reversed = !board.classList.contains("reversed");
    orient(reversed);
    localStorage.setItem(preference, String(reversed));
  };
  function paint() {
    const k = key.selectedIndex;
    const name = k < 12 ? major[k] + " 大调" : minor[k - 12] + " 自然小调";
    $("#prompt").textContent =
      stringNames[current.string] +
      " · " +
      fretLabel(current.fret) +
      " 是几级？";
    $("#rules").textContent =
      name +
      "，1 是主音 " +
      name.split(" ")[0] +
      "。按所选音阶从 1 数到 7，每品升一个半音。♯ 升半音，♭ 降半音，例如 ♯1 和 ♭2 等音。范围仅限制随机出题。";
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
      : "点击任意弦品可选题，左右滑动查看高把位。";
  }
  toggle.onclick = () => {
    shown = !shown;
    assisted ||= shown;
    paint();
  };
  key.onchange = () => {
    ask({ ...current, key: key.selectedIndex }, false, assisted);
  };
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
    $("#review").disabled = !a.wrong.size;
    $("#review").textContent = "错题复练 (" + a.wrong.size + ")";
  }
  function ask(q, center = true, usedHint = false) {
    clearTimeout(timer);
    pending = false;
    first = true;
    for (const b of pad.children) b.className = "";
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
      const target = cells[(5 - q.string) * 25 + q.fret].b;
      board.querySelector("[aria-current]")?.removeAttribute("aria-current");
      target.setAttribute("aria-current", "true");
      if (center)
        board.parentElement.scrollLeft =
          target.offsetLeft - board.parentElement.clientWidth / 2;
    } else if (mode === 2) {
      const options = alternatives(q);
      if (!options) return next();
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
      max = $("#high").selectedIndex;
    const choices = [];
    for (let string = 0; string < 6; string++)
      for (let fret = min; fret <= max; fret++)
        if (id({ key: key.selectedIndex, string, fret }) !== prev)
          choices.push({ key: key.selectedIndex, string, fret });
    ask(sample(choices));
  }
  function change(i) {
    mode = i;
    buttons(
      "#modes",
      ["指板认音", "看图猜和弦", "看和弦名选指法"],
      mode,
      change,
    );
    $("#boardArea").hidden = !!mode;
    $("#guessForm").hidden = mode !== 1;
    $("#anonymous").hidden = mode !== 1;
    $("#reverse").hidden = mode !== 2;
    answer.placeholder = "如 C、F#m、Bbmaj7";
    if (mode)
      $("#rules").textContent =
        "接受等音与同音集的其他和弦名。大小写有区别，m 表示小三，M 表示大三。";
    if (mode === 2)
      $("#rules").textContent =
        "四张图中只有一张符合目标和弦。点错可重选，只记首答。";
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
    const practice = !mode && assisted && !reveal;
    const retry = !first;
    if (first) firstMs = ms;
    if (reveal && retry) a.wrong.set(id(q), q);
    if (first && !practice) {
      a.ms += ms;
      a.total++;
      if (ok) {
        a.correct++;
        a.wrong.delete(id(q));
      } else a.wrong.set(id(q), q);
    }
    first = false;
    stats();
    if (mode !== 1 && !ok && !reveal) {
      button.className = "incorrect";
      $("#feedback").textContent = "× 这个位置不对，直接选另一个。";
      return;
    }
    locked = true;
    if (button && mode === 0) {
      button.className = "correct";
      pending = true;
      timer = setTimeout(() => {
        if (active) next();
      }, 1600);
    }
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
        map = tones(q.root, n, q.type);
      why =
        n +
        (q.type === "major" ? "" : q.type) +
        " · " +
        types[q.type][0] +
        "。从低到高 " +
        q.v.notes
          .filter((x) => x >= 0)
          .map((x) => map[x])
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
      $("#anonymous").innerHTML = diagram(q.v, q.root, n, q.type);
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
        " 个半音。与同弦" +
        fretLabel(q.fret >= 12 ? q.fret - 12 : q.fret + 12) +
        "相差一个八度。";
    }
    $("#feedback").textContent =
      (practice
        ? "✓ 提示练习答对，不计分"
        : ok
          ? retry
            ? "✓ 改对了，保留首答记录"
            : "✓ 正确"
          : reveal
            ? "已揭晓，计入错题"
            : "再试一次") +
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
  $("#another").onclick = next;
  $("#review").onclick = () => {
    if (!mode) shown = false;
    ask(sample([...states[mode].wrong.values()]));
  };
  for (const el of [$("#low"), $("#high")])
    el.onchange = () => {
      if ($("#low").selectedIndex > $("#high").selectedIndex)
        (el === $("#low") ? $("#high") : $("#low")).selectedIndex =
          el.selectedIndex;
      next();
    };
  return (visible) => {
    if (visible && !active) {
      if (!current) change(0);
      else if (pending) next();
      start = performance.now();
    } else if (!visible && active) elapsed += performance.now() - start;
    active = visible;
  };
}
