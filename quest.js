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
    history: Array.isArray(data.history) ? data.history.filter(validEvent) : [],
    best: Object.fromEntries(
      Object.entries(data.best ?? {}).filter(
        ([id, n]) =>
          stages.some((m) => [1, 2, 3].some((l) => id === m + l)) &&
          between(n, 1, 3),
      ),
    ),
    xp: between(data.xp, 0, Number.MAX_SAFE_INTEGER) ? data.xp : 0,
    ...(Array.isArray(data.pending) && {
      pending: data.pending.filter(
        (item) =>
          isRecord(item) &&
          validEvent(item.event) &&
          between(item.stage, 0, 4) &&
          validDate(item.due),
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
const unlockedLevel = (best, mode) =>
  !best[mode + 1] ? 1 : best[mode + 2] ? 3 : 2;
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
      const data =
        latest && latest.revision > (local.revision ?? 0) ? latest : local;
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
    feedbackTimer,
    version = 0;
  function reset() {
    version++;
    clearTimeout(feedbackTimer);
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
 <p>${t("每关三个目标，找齐同名音只需两组。独立完成一个目标即可得星。通过第一级开启下一关。", "Three targets per stage, or two sets for Find every match. Earn a star with one unassisted target. Clear level 1 to unlock the next stage.")}</p><div class="questGrid"></div><div class="questTools"></div>`;
    const grid = root.querySelector(".questGrid");
    stages.forEach((mode, i) => {
      const card = document.createElement("article");
      grid.append(card);
      const open = !i || data.best[stages[i - 1] + 1];
      const unlocked = unlockedLevel(data.best, mode);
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
  const size = (mode) => (mode === "all" ? 2 : mode === "review" ? 1 : 3);
  function intro(mode, level) {
    header(mode, level);
    root.insertAdjacentHTML(
      "beforeend",
      `<h2>${size(mode)} ${t("个目标", "targets")}</h2><p>${t(...lessons[mode].slice(2))}</p><p>${t("独立首答得 10 XP，连击有奖励。作答后自动继续并播放下一题。答错显示答案并加入复习，末题后停在结算页。", "Earn 10 XP per unaided first hit plus streak bonuses. Answers advance automatically with audio. Misses reveal the answer and enter Review. The last target ends the round.")}</p>`,
    );
    action(root, t("开始挑战", "Start"), () => run(mode, level)).focus();
  }
  async function run(mode, level) {
    header(mode, level);
    root.scrollIntoView({ block: "start" });
    const token = version;
    let streak = 0,
      earned = 0;
    root.insertAdjacentHTML(
      "beforeend",
      '<p role="status"></p><div role="alert"></div><div class="questMount"></div>',
    );
    const stats = root.querySelector("[role=status]");
    const alert = root.querySelector("[role=alert]");
    const mount = root.lastChild;
    const challenge = stages.includes(mode);
    const total = size(mode),
      results = [];
    let settled = false;
    function progress() {
      const n = results.length;
      stats.className = "questMeter";
      stats.innerHTML = `<b>${n} / ${total} · ${t("剩余 " + (total - n), total - n + " left")}</b> · ${t("连击", "Streak")} ×${streak} · +${earned} XP<progress value="${n}" max="${total}"></progress>`;
    }
    if (challenge) progress();
    if (mode === "review")
      stats.textContent = t(
        "每轮任选一道错题。",
        "Choose one target per review round.",
      );
    function record(e) {
      if (settled || token !== version || !validEvent(e)) return;
      let gain = 0;

      if (e.correct && !e.hinted) {
        streak++;
        gain = 10 + Math.min(5, streak - 1);
        earned += gain;
      } else streak = 0;
      save((data) => {
        data.history = [...data.history.slice(-1999), e];
        data.pending = reviews([e], data.pending);
        data.xp += gain;
      });
      progress();
    }
    let restartFeedback;
    function feedback(ms, callback) {
      mount.dataset.feedback = "true";
      const advance = () => {
        restartFeedback = undefined;
        if (token !== version) return;
        silence();
        delete mount.dataset.feedback;
        if (!settled) progress();
        callback();
      };
      restartFeedback = () => {
        clearTimeout(feedbackTimer);
        feedbackTimer = setTimeout(advance, ms);
      };
      restartFeedback();
    }
    function resolve(label, clean, skipped, correct, next) {
      if (settled || token !== version) return;
      const delay = correct ? 600 : 1350;
      results.push({ label, clean, skipped });
      progress();
      const outcome = correct
        ? t("正确", "Correct")
        : skipped
          ? t("已揭晓", "Revealed")
          : t("已加入复习", "Added to review");
      const upcoming =
        results.length < total
          ? t("自动继续", "Continuing")
          : t("本轮结束", "Round complete");
      stats.append(outcome + " · " + upcoming);
      if (results.length < total) {
        let collection = root.querySelector(".questLoot");
        if (!collection) {
          collection = document.createElement("div");
          collection.className = "questLoot";
          stats.after(collection);
        }
        const chip = document.createElement("span");
        chip.textContent = (skipped ? "↷ " : "◆ ") + label;
        if (!clean) chip.className = "weak";
        collection.append(chip);
        feedback(delay, next);
        return;
      }
      root.querySelector(".questLoot")?.remove();
      settled = true;
      const hits = results.filter((r) => r.clean).length;
      const score = !hits
        ? 0
        : hits === total
          ? 3
          : hits / total >= 0.6
            ? 2
            : 1;
      if (challenge && score)
        save((data) => {
          data.best[mode + level] = Math.max(
            score,
            data.best[mode + level] || 0,
          );
        });
      feedback(delay, () => showResults(score, hits));
    }
    async function showResults(score, hits) {
      const summary = document.createElement("h2");
      summary.textContent =
        (challenge ? stars(score) : t("复习完成", "Review complete")) +
        " · " +
        t("独立完成 ", "Unaided ") +
        hits +
        "/" +
        total +
        " · +" +
        earned +
        " XP";
      const loot = document.createElement("div");
      loot.className = "questLoot";
      for (const result of results) {
        const chip = document.createElement("span");
        if (!result.clean) chip.className = "weak";
        chip.textContent =
          (result.skipped
            ? t("跳过 · ", "Skipped · ")
            : result.clean
              ? t("点亮 · ", "Lit · ")
              : t("再练 · ", "Practice · ")) + result.label;
        loot.append(chip);
      }
      stats.replaceWith(summary, loot);
      summary.tabIndex = -1;
      summary.focus({ preventScroll: true });
      root.scrollIntoView({ block: "start" });
      await saved;
      if (token !== version) return;
      summary.dataset.saved = "true";
      const actions = document.createElement("div");
      actions.className = "questTools";
      loot.after(actions);
      if (challenge) {
        const { best } = read();
        const unlocked = unlockedLevel(best, mode);
        const next = stages[stages.indexOf(mode) + 1];
        if (next && best[mode + 1] && (level === 1 || level >= unlocked))
          action(actions, t("下一关 · ", "Next stage · ") + title(next), () =>
            intro(next, 1),
          );
        else if (level < unlocked)
          action(actions, t("下一等级", "Next level"), () =>
            intro(mode, level + 1),
          );
      }
      action(
        actions,
        challenge ? t("重练", "Replay") : t("选择复习题", "Choose review"),
        () => run(mode, level),
      );
      action(actions, t("休息 · 回地图", "Rest · Map"), map);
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
        finish: map,
        resolve,
        locked: () => token !== version || !!mount.dataset.feedback,
        beginReview: progress,
        stop: silence,
        play: (notes, onPlayed) => {
          if (token !== version) return;
          restartFeedback?.();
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
      if (token === version) {
        cleanup = dispose;
        root.scrollIntoView({ block: "start" });
      } else dispose?.();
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
