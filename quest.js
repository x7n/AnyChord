import { storage, isRecord, validDate } from "./storage.js";
import {
  unlock,
  exercise,
  silence,
  listeningVolume,
  setListeningVolume,
} from "./sound.js";

const modules = import.meta.glob(["./quest-board.js", "./quest-harmony.js"]);
import.meta.glob(["./quest-board.css", "./quest-harmony.css"], { eager: true });
const lessons = {
  light: [
    "点亮音名",
    "Light up notes",
    "按音名找位置，先从空弦开始。",
    "Find the named note. Start with the open strings.",
  ],
  all: [
    "找齐同名音",
    "Find every match",
    "同一个音名可以出现在多根弦上。",
    "Look across strings for the same note name.",
  ],
  interval: [
    "音程距离",
    "Interval distance",
    "每移动一品，音高改变一个半音。",
    "One fret changes pitch by one semitone.",
  ],
  octave: [
    "八度定位",
    "Octaves",
    "相隔十二个半音的音具有相同音名。",
    "An octave spans twelve semitones and keeps the note name.",
  ],
  zone: [
    "把位挑战",
    "Position challenge",
    "在指定区域内找音，留意品号。",
    "Use the fret numbers to stay inside the requested area.",
  ],
  color: [
    "和弦色彩",
    "Chord colors",
    "听三音与根音的距离，分辨大小调色彩。",
    "Listen for the third above the root to distinguish major and minor.",
  ],
  build: [
    "构建和弦",
    "Build chords",
    "从根音开始，按音程加入和弦音。",
    "Start with the root and add chord tones by interval.",
  ],
  transform: [
    "和弦变形",
    "Transform chords",
    "比较新旧和弦，先找出不变的音。",
    "Compare both chords and identify their shared tones first.",
  ],
  explore: [
    "自由探索",
    "Explore",
    "点击指板，比较不同位置的音高。",
    "Tap the board to compare pitches.",
  ],
  heatmap: [
    "训练热图",
    "Heatmap",
    "查看各位置的首答表现。",
    "Inspect first attempts by position.",
  ],
  review: [
    "错题复习",
    "Review",
    "重做过去的错题。",
    "Try missed questions again.",
  ],
};
const boardModes = new Set([
  "light",
  "all",
  "interval",
  "octave",
  "zone",
  "explore",
]);
const modes = Object.keys(lessons);
const stages = modes.slice(0, 8);
const key = "anychord-quests-v1";
const between = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
export function validEvent(e) {
  return (
    isRecord(e) &&
    modes.includes(e.mode) &&
    between(e.level, 1, 3) &&
    typeof e.target === "string" &&
    (e.string === null || between(e.string, 1, 6)) &&
    (e.fret === null || between(e.fret, 0, 24)) &&
    typeof e.correct === "boolean" &&
    typeof e.hinted === "boolean" &&
    Number.isFinite(e.ms) &&
    e.ms >= 0 &&
    validDate(e.at)
  );
}
function read() {
  return storage.read(key, { history: [], best: {}, xp: 0 }, (data) => ({
    history: Array.isArray(data.history)
      ? data.history.filter(validEvent).slice(-2000)
      : [],
    best: Object.fromEntries(
      Object.entries(data.best ?? {}).filter(
        ([id, n]) =>
          stages.some((m) => [1, 2, 3].some((l) => id === m + l)) &&
          between(n, 1, 3),
      ),
    ),
    xp: between(data.xp, 0, Number.MAX_SAFE_INTEGER) ? data.xp : 0,
  }));
}
const t = (zh, en) => (document.documentElement.lang === "en" ? en : zh);
const title = (mode) => t(...lessons[mode]);
const stars = (n) => "★".repeat(n) + "☆".repeat(3 - n);

export function setupQuest() {
  const root = document.querySelector("#quest");
  const volume = document.querySelector("#listeningVolume");
  const slider = volume.querySelector("input");
  const output = volume.querySelector("output");
  slider.value = listeningVolume();
  output.value = slider.value + "%";
  slider.oninput = () => {
    setListeningVolume(slider.valueAsNumber);
    output.value = slider.value + "%";
  };
  document
    .querySelector("#listening")
    .addEventListener("toolEnter", () => (volume.hidden = false));
  let cleanup,
    version = 0;
  function reset() {
    version++;
    cleanup?.();
    cleanup = null;
    silence();
    root.replaceChildren();
  }
  document.addEventListener("toolExit", () => {
    volume.hidden = true;
    if (!root.hidden) reset();
  });
  document.addEventListener("languageChange", () => {
    if (!root.hidden) map();
  });
  root.addEventListener("toolEnter", map);
  function action(parent, label, click) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = click;
    parent.append(b);
    return b;
  }
  async function map() {
    reset();
    volume.hidden = false;
    const token = version;
    const data = read();
    root.innerHTML = `<div class="questBanner"><h1>${t("听力闯关", "Ear quests")}</h1><b>${data.xp} XP · ★ ${Object.values(data.best).reduce((a, b) => a + b, 0)} / 72</b></div>
 <p>${t("每关完成至少三次首答并独立答对至少一次即可点亮星星。通过第一级开启下一关，逐级挑战更高难度。", "Make at least three first attempts with at least one unassisted hit to earn a star. Clear level 1 to open the next stage. Clear each level to unlock the next difficulty.")}</p><div class="questGrid"></div><div class="questTools"></div>`;
    const grid = root.querySelector(".questGrid");
    let recommend;
    try {
      recommend = (await modules["./quest-harmony.js"]?.())?.recommendLevel;
    } catch {}
    if (token !== version) return;
    stages.forEach((mode, i) => {
      const card = document.createElement("article");
      grid.append(card);
      const open = !i || data.best[stages[i - 1] + 1];
      const suggested = recommend?.(data.history, mode) ?? 1;
      card.innerHTML = `<h2>0${i + 1} · ${title(mode)}</h2><p>${open ? t("推荐等级 ", "Suggested level ") + suggested : t("先通过上一关", "Clear the previous stage")}</p>`;
      for (let level = 1; level <= 3; level++) {
        const b = action(
          card,
          level + " " + stars(data.best[mode + level] || 0),
          () => intro(mode, level),
        );
        b.disabled = !open || (level > 1 && !data.best[mode + (level - 1)]);
        b.setAttribute(
          "aria-label",
          title(mode) + " " + level + " " + stars(data.best[mode + level] || 0),
        );
      }
    });
    const tools = root.querySelector(".questTools");
    for (const mode of modes.slice(8))
      action(tools, title(mode), () => run(mode, 1));
    action(tools, t("自由听辨", "Free practice")).dataset.page = "ear";
  }
  function header(mode, level) {
    reset();
    root.innerHTML = `<div class="earBar"><h1>${title(mode)} ${stages.includes(mode) ? level : ""}</h1></div>`;
    action(root.firstChild, t("返回地图", "Map"), map);
    window.scrollTo(0, 0);
  }
  function intro(mode, level) {
    header(mode, level);
    root.insertAdjacentHTML(
      "beforeend",
      `<p>${t(...lessons[mode].slice(2))}</p><p>${t("完成至少三次首答后结束练习。独立答对得 10 XP，连续答对增加奖励。独立正确率达到 60% 得两星，全部独立答对得三星。", "Finish after at least three first attempts. Each unassisted hit earns 10 XP plus a streak bonus. Earn two stars at 60% unassisted accuracy and three at 100%.")}</p>`,
    );
    action(root, t("开始挑战", "Start"), () => run(mode, level)).focus();
  }
  async function run(mode, level) {
    header(mode, level);
    const token = version;
    const data = read();
    const save = () => storage.setItem(key, JSON.stringify(data));
    let count = 0,
      hits = 0,
      streak = 0,
      earned = 0;
    root.insertAdjacentHTML(
      "beforeend",
      '<p role="status"></p><div role="alert"></div><div class="questMount"></div>',
    );
    const stats = root.querySelector("[role=status]");
    const alert = root.querySelector("[role=alert]");
    const mount = root.lastChild;
    const challenge = stages.includes(mode);
    const counter = () => t("首答", "Attempts") + " " + count + " / 3+";
    if (challenge) stats.textContent = counter();
    if (challenge && !boardModes.has(mode))
      action(root, t("结束练习", "Finish"), finish);
    function record(e) {
      if (token !== version || !validEvent(e)) return;
      data.history = [...data.history.slice(-1999), { ...e }];
      count++;
      if (e.correct && !e.hinted) {
        hits++;
        streak++;
        const gain = 10 + Math.min(5, streak - 1);
        earned += gain;
        data.xp += gain;
      } else streak = 0;
      save();
      stats.textContent = `${challenge ? counter() + " · " : ""}${t("独立答对", "Unaided hits")} ${hits} · ${t("连击", "Streak")} ×${streak} · +${earned} XP`;
    }
    function finish() {
      if (token !== version) return;
      if (!stages.includes(mode)) return map();
      const score =
        count < 3 || !hits
          ? 0
          : hits === count
            ? 3
            : hits / count >= 0.6
              ? 2
              : 1;
      if (score)
        data.best[mode + level] = Math.max(score, data.best[mode + level] || 0);
      save();
      header(mode, level);
      root.insertAdjacentHTML(
        "beforeend",
        `<h2>${stars(score)} · ${hits} / ${count} · +${earned} XP</h2>`,
      );
      if (!score)
        root.insertAdjacentHTML(
          "beforeend",
          `<p>${t("至少首答三次，独立答对一次即可过关。", "Make at least three attempts with one unaided hit to pass.")}</p>`,
        );
      action(root, t("再来一次", "Retry"), () => run(mode, level));
    }
    try {
      const board = boardModes.has(mode);
      const mod =
        await modules[board ? "./quest-board.js" : "./quest-harmony.js"]();
      if (token !== version) return;
      const dispose = (board ? mod.mountBoard : mod.mountHarmony)(mount, {
        lang: t("zh", "en"),
        mode,
        level,
        history: data.history.slice(),
        record,
        finish,
        stop: silence,
        play: (notes) => {
          if (token === version)
            unlock(
              (ctx) => exercise(ctx, [notes]),
              () =>
                (alert.textContent = t("无法播放声音", "Audio unavailable")),
            );
        },
      });
      if (token === version) cleanup = dispose;
      else dispose?.();
    } catch (error) {
      if (token === version)
        alert.textContent = t(
          "加载失败，请返回地图再试。",
          "Could not load. Return to the map and retry.",
        );
      console.error(error);
    }
  }
}
