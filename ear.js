import {
  steps,
  qualityAt,
  keyTonics,
  keyOptions,
  spell,
  types,
  chordLabel,
} from "./music.js";
import { storage, validDate, isRecord } from "./storage.js";
import { unlock, silence, exercise } from "./sound.js";

const degrees = [
  [1, 3, 5],
  [1, 2, 3, 4, 5, 6],
  [1, 2, 3, 4, 5, 6, 7],
];
const qualities = ["major", "m", "dim", "aug", "7", "maj7", "m7"];
export const intervals = [
  "",
  "小二度",
  "大二度",
  "小三度",
  "大三度",
  "纯四度",
  "三全音",
  "纯五度",
  "小六度",
  "大六度",
  "小七度",
  "大七度",
  "纯八度",
];
const modes = {
  ear: ["听音猜级数", "先听主音，再听目标音。它是几级？", degrees],
  interval: [
    "音程识别",
    "两个音依次上行，相距什么音程？",
    [[3, 4, 7], [2, 3, 4, 5, 7, 12], intervals.slice(1).map((_, i) => i + 1)],
  ],
  quality: [
    "和弦性质识别",
    "听一个原位和弦，判断它的性质。",
    [qualities.slice(0, 2), qualities.slice(0, 4), qualities],
  ],
  triad: ["顺阶和弦级数", "先听主音，再听原位三和弦。根音是几级？", degrees],
};
export const earModes = Object.keys(modes);
export const earTitle = (id) => modes[id][0];
const tonal = (id) => modes[id][2] === degrees;
const label = (id, a) =>
  id === "quality" ? types[a][0] : id === "interval" ? intervals[a] : a;

// Each inner array is one simultaneous attack. Root position fixes the bass.
export function stimulus(id, { key, answer }) {
  const tonic = 48 + (key % 12);
  const offset = tonal(id) ? steps(key)[answer - 1] : 0;
  const root = tonic + offset;
  const name = spell(keyTonics[key], tonal(id) ? answer : 1, root % 12);
  const type =
    id === "triad"
      ? qualityAt(key, answer - 1)
      : id === "quality"
        ? answer
        : null;
  const offsets = type ? types[type].slice(2) : [0];
  const notes = offsets.map((n) => root + n);
  const sound =
    id === "interval"
      ? [[root], [root + answer]]
      : tonal(id)
        ? [[tonic], notes]
        : [notes];
  const detail = id === "interval" ? [answer] : type ? offsets : [offset];
  return { sound, detail, name: type ? chordLabel(name, type) : name };
}

const storeKey = (id) => "anychord-ear-v1-" + id;
function read(id) {
  const empty = { total: 0, correct: 0, at: 0, misses: [] };
  return storage.read(storeKey(id), empty, (data) => {
    if (
      !isRecord(data) ||
      !Number.isSafeInteger(data.total) ||
      !Number.isSafeInteger(data.correct) ||
      data.correct < 0 ||
      data.correct > data.total ||
      !validDate(data.at) ||
      !Array.isArray(data.misses)
    )
      return empty;
    const misses = data.misses.filter(
      (q) =>
        isRecord(q) &&
        Number.isInteger(q.key) &&
        q.key >= 0 &&
        q.key < (tonal(id) ? 24 : 12) &&
        Number.isInteger(q.level) &&
        modes[id][2][q.level]?.includes(q.answer),
    );
    return { ...data, misses };
  });
}
export function earHistory() {
  return earModes.map((id) => ({ ...read(id), id })).filter((row) => row.total);
}
const same = (a, b) =>
  a.key === b.key && a.answer === b.answer && a.level === b.level;
function score(id, q, ok) {
  const row = read(id);
  row.at = Date.now();
  row.total++;
  if (ok) row.correct++;
  row.misses = row.misses.filter((other) => !same(q, other));
  if (!ok) row.misses.push(q);
  storage.setItem(storeKey(id), JSON.stringify(row));
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];
export function earTraining() {
  const panel = document.querySelector("#listening");
  const $ = (selector) => panel.querySelector(selector);
  const level = $("#earLevel"),
    key = $("#earKey"),
    review = $("#earReview");
  key.innerHTML = keyOptions;
  const reference = $("#earNeck");
  let generation = 0, dispose;
  let boardPlaying = false;
  function stopPlayback() {
    boardPlaying = false;
    silence();
  }
  function closeBoard() {
    generation++;
    dispose?.();
    dispose = null;
  }
  async function showBoard() {
    closeBoard();
    if (!reference.open || panel.hidden) return;
    const token = generation;
    const root = reference.querySelector("div");
    const en = document.documentElement.lang === "en";
    try {
      const { mountBoard } = await import("./quest-board.js");
      if (token !== generation) return;
      dispose = mountBoard(root, {
        lang: en ? "en" : "zh",
        mode: "explore",
        level: 1,
        locked: () => token !== generation,
        play: notes => {
          $("#earError").textContent = "";
          boardPlaying = true;
          unlock(ctx => exercise(ctx, [notes]), () => {
            boardPlaying = false;
            $("#earError").textContent = "无法播放，请重试";
          });
        },
        stop: () => {
          if (boardPlaying) stopPlayback();
        },
        finish: () => { reference.open = false; },
      });
    } catch {
      if (token === generation)
        root.textContent = en
          ? "Could not load the fretboard. Close and reopen to retry."
          : "无法加载指板，请收起后重新打开。";
    }
  }
  reference.ontoggle = showBoard;
  document.addEventListener("languageChange", showBoard);
  document.addEventListener("toolExit", closeBoard);
  const sessions = new Map();
  let id, state, timer;
  const limit = 6;
  function schedule() {
    clearTimeout(timer);
    if (state.round && state.number <= limit && (state.solved || state.wrong.length))
      timer = setTimeout(advance, state.solved ? 3600 : 5200);
  }
  document.addEventListener("toolExit", () => clearTimeout(timer));
  function fresh() {
    const options = modes[id][2][state.level];
    return {
      key: tonal(id) ? state.key : Math.floor(Math.random() * 12),
      level: state.level,
      answer: pick(options),
    };
  }
  function stats() {
    const row = read(id);
    $("#earScore").textContent = row.correct + " / " + row.total;
    $("#earCount").textContent = row.misses.length;
    review.disabled = !state.review && !row.misses.length;
  }
  function draw() {
    const { q, solved, wrong } = state;
    const done = state.round && state.number > limit;
    $(".roundMode").textContent = state.round ? "自由练习" : "六题挑战";
    $(".actions strong").textContent = !state.round ? "自由练习 · 不限题数" : done ? "已完成" : state.number + " / " + limit;
    $("#earNext").textContent = done ? "再练一次" : "下一题";
    $("#earPlay").disabled = $("#tonic").disabled = done;
    $("h1").textContent = earTitle(id);
    $("#earPrompt").textContent = modes[id][1];
    key.parentElement.hidden = $("#tonic").hidden = !tonal(id);
    key.selectedIndex = q.key;
    level.selectedIndex = q.level;
    key.disabled = level.disabled = state.review;
    review.setAttribute("aria-pressed", state.review);
    $("#earToggle").textContent = state.review ? "退出复练" : "错题复练";
    $("#earError").textContent = "";
    $("#earAnswers").innerHTML = modes[id][2][q.level]
      .map((a) => "<button>" + label(id, a) + "</button>")
      .join("");
    for (const [i, b] of [...$("#earAnswers").children].entries()) {
      const a = modes[id][2][q.level][i];
      b.disabled = done || !state.heard || solved;
      if (wrong.includes(a)) b.className = "miss";
      if (solved && a === q.answer) b.className = "hit";
      b.onclick = () => {
        if (done || state.solved || state.q !== q || !state.heard) return;
        const ok = a === q.answer;
        if (!wrong.length) score(id, q, ok);
        if (ok) state.solved = true;
        else if (!wrong.includes(a)) wrong.push(a);
        draw();
        schedule();
        (ok ? $("#earNext") : $("#earAnswers").children[i]).focus();
      };
    }
    const feedback = $("#earFeedback");
    if (solved || done) {
      const { name, detail } = stimulus(id, q);
      feedback.innerHTML =
        "<b>" +
        (!solved ? "已完成" : wrong.length ? "✓ 改对了，保留首答记录" : "✓ 正确") +
        "</b> · <span>" +
        label(id, q.answer) +
        "</span> · " +
        name +
        (id === "interval" ? " ↑ " : " · ") +
        "<span>" +
        (id === "ear"
          ? "距主音的半音数"
          : id === "interval"
            ? "音程半音数"
            : "相对根音的半音数") +
        "</span> " +
        detail.join(" / ");
    } else
      feedback.textContent = wrong.length
        ? "再选一次，首答已记录。"
        : state.heard
          ? "请选择答案，只记首答。"
          : "先播放题目，再点选答案。";
    $("#earNext").disabled = !done && !solved;
    stats();
  }
  function start(reviewing = false, number = 1) {
    clearTimeout(timer);
    stopPlayback();
    const missed = reviewing && read(id).misses[0];
    Object.assign(state, {
      number,
      review: !!missed,
      q: missed || fresh(),
      wrong: [],
      solved: false,
      heard: false,
    });
    draw();
  }
  function play(reference) {
    boardPlaying = false;
    schedule();
    $("#earError").textContent = "";
    unlock(
      (ctx) => {
        const { sound } = stimulus(id, state.q);
        exercise(ctx, reference ? sound.slice(0, 1) : sound);
        if (!reference && !state.heard) {
          state.heard = true;
          draw();
        }
      },
      () => {
        $("#earError").textContent = "无法播放，请重试";
      },
    );
  }
  $("#earPlay").onclick = () => play(false);
  $("#tonic").onclick = () => play(true);
  $("#earStop").onclick = stopPlayback;
  level.onchange = () => {
    state.level = level.selectedIndex;
    start();
  };
  key.onchange = () => {
    state.key = key.selectedIndex;
    start();
  };
  review.onclick = () => {
    start(!state.review);
    $("#earPlay").focus();
  };
  function advance() {
    clearTimeout(timer);
    if (state.round && state.number === limit) {
      stopPlayback();
      state.number++;
      draw();
      $("#earNext").focus();
      return;
    }
    if (state.number > limit) start();
    else start(state.review, state.round ? state.number + 1 : 1);
    $("#earPlay").focus();
    play(false);
  }
  $("#earNext").onclick = advance;
  $(".roundMode").onclick = () => {
    state.round = !state.round;
    start();
    $("#earPlay").focus();
  };
  panel.addEventListener("toolEnter", (event) => {
    showBoard();
    id = event.detail;
    state = sessions.get(id);
    if (state) {
      draw();
      schedule();
    } else {
      state = { key: 0, level: 0 };
      sessions.set(id, state);
      start();
    }
  });
  window.addEventListener("storage", (e) => {
    if (!panel.hidden && (!e.key || e.key === storeKey(id))) stats();
  });
}
