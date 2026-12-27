import { storage, isRecord, validDate } from "./storage.js";
import {
  unlock,
  exercise,
  silence,
  listeningVolume,
  setListeningVolume,
} from "./sound.js";

import "./quest-harmony.css";
import { mountHarmony, recommendLevel } from "./quest-harmony.js";
import { isBoardMode, lessons, modes, stages } from "./quest-lessons.js";
import { reviews } from "./quest-harmony-model.js";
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
  const state = storage.read(key, { history: [], best: {}, xp: 0 }, (data) => ({
    history: Array.isArray(data.history)
      ? data.history.filter(validEvent)
      : [],
    best: Object.fromEntries(
      Object.entries(data.best ?? {}).filter(
        ([id, n]) =>
          stages.some((m) => [1, 2, 3].some((l) => id === m + l)) &&
          between(n, 1, 3),
      ),
    ),
    xp: between(data.xp, 0, Number.MAX_SAFE_INTEGER) ? data.xp : 0,
    ...(Array.isArray(data.pending) && {
      pending: data.pending.filter((item) =>
        isRecord(item) && validEvent(item.event) &&
        between(item.stage, 0, 4) && validDate(item.due),
      ),
    }),
    ...(between(data.revision, 1, Number.MAX_SAFE_INTEGER) && {
      revision: data.revision,
    }),
  }));
  state.pending ??= reviews(state.history);
  state.history = state.history.slice(-2000);
  return state;
}
// Web Locks order submissions, but another renderer's localStorage cache
// can lag behind a released lock. Read the last commit in a transaction.
function transact(commit) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(key, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("progress");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("progress", "readwrite");
      db.close();
      const store = tx.objectStore("progress");
      const request = store.get(key);
      request.onsuccess = () => {
        const data = commit(request.result);
        if (data) store.put(data, key);
      };
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => resolve();
    };
  });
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
  let saved = Promise.resolve();
  async function persist(update) {
    let started = false;
    const commit = (latest) => {
      started = true;
      const local = read();
      const data = latest && latest.revision > (local.revision ?? 0) ? latest : local;
      update(data);
      data.revision = (data.revision ?? 0) + 1;
      // Keep quota failures and malformed saves confined to this tab.
      if (storage.setItem(key, JSON.stringify(data))) return data;
    };
    const write = async () => {
      try {
        await transact(commit);
      } catch {
        // IndexedDB may be blocked or abort after the local write.
        if (!started) commit();
      }
    };
    try {
      if (!navigator.locks) return write();
      await navigator.locks.request(key, write);
    } catch (error) {
      if (started) throw error;
      return write();
    }
  }
  function save(update) {
    saved = Promise.all([saved, persist(update)]).then(() => {});
  }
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
    await saved;
    if (token !== version) return;
    const data = read();
    root.innerHTML = `<div class="questBanner"><h1>${t("听力闯关", "Ear quests")}</h1><b>${data.xp} XP · ★ ${Object.values(data.best).reduce((a, b) => a + b, 0)} / 72</b></div>
 <p>${t("每关完成至少三次首答并独立答对至少一次即可点亮星星。通过第一级开启下一关，逐级挑战更高难度。", "Make at least three first attempts with at least one unassisted hit to earn a star. Clear level 1 to open the next stage. Clear each level to unlock the next difficulty.")}</p><div class="questGrid"></div><div class="questTools"></div>`;
    const grid = root.querySelector(".questGrid");
    stages.forEach((mode, i) => {
      const card = document.createElement("article");
      grid.append(card);
      const open = !i || data.best[stages[i - 1] + 1];
      const unlocked = !data.best[mode + 1] ? 1 : data.best[mode + 2] ? 3 : 2;
      const suggested = Math.min(unlocked, recommendLevel(data.history, mode));
      card.innerHTML = `<h2>0${i + 1} · ${title(mode)}</h2><p>${open ? t("推荐等级 ", "Suggested level ") + suggested : t("先通过上一关", "Clear the previous stage")}</p>`;
      for (let level = 1; level <= 3; level++) {
        const b = action(
          card,
          level + " " + stars(data.best[mode + level] || 0),
          () => intro(mode, level),
        );
        b.disabled = !open || level > unlocked;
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
    function record(e) {
      if (token !== version || !validEvent(e)) return;
      let gain = 0;
      count++;
      if (e.correct && !e.hinted) {
        hits++;
        streak++;
        gain = 10 + Math.min(5, streak - 1);
        earned += gain;
      } else streak = 0;
      save((data) => {
        data.history = [...data.history.slice(-1999), e];
        data.pending = reviews([e], data.pending);
        data.xp += gain;
      });
      stats.textContent = `${challenge ? counter() + " · " : ""}${t("独立答对", "Unaided hits")} ${hits} · ${t("连击", "Streak")} ×${streak} · +${earned} XP`;
    }
    async function finish() {
      if (token !== version) return;
      if (!challenge) return map();
      const score =
        count < 3 || !hits
          ? 0
          : hits === count
            ? 3
            : hits / count >= 0.6
              ? 2
              : 1;
      if (score)
        save((data) => {
          data.best[mode + level] = Math.max(score, data.best[mode + level] || 0);
        });
      header(mode, level);
      const resultVersion = version;
      await saved;
      if (version !== resultVersion) return;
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
      const render = isBoardMode(mode)
        ? (await import("./quest-board.js")).mountBoard
        : mountHarmony;
      if (token !== version) return;
      const { history, pending } = read();
      const dispose = render(mount, {
        lang: t("zh", "en"),
        mode,
        level,
        history,
        pending,
        record,
        finish,
        stop: silence,
        play: (notes, onPlayed) => {
          if (token !== version) return;
          unlock(
            (ctx) => {
              if (token !== version) return;
              exercise(ctx, [notes]);
              alert.textContent = "";
              onPlayed?.();
            },
            () => {
              if (token === version)
                alert.textContent = t("无法播放声音", "Audio unavailable");
            },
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
