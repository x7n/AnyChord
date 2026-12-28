import { fretLimit, rangeControl } from "./fret-range.js";
import { question } from "./quest-positions.js";
import { neckHTML, pluck } from "./quest-neck.js";
import { english } from "./i18n.js";
import { isBoardMode, lessons, stages } from "./quest-lessons.js";
import { strings, pitches, pitchName, types, chordLabel } from "./music.js";
import {
  questions,
  voicing,
  qualities,
  degrees,
  rootMidi,
  stats,
  recommendLevel,
} from "./quest-harmony-model.js";
export { recommendLevel };

const percent = (x) => Math.round(100 * x) + "%";
const formula = (q) =>
  types[q]
    .slice(2)
    .map((i) => degrees[i])
    .join(" · ");
const button = (key, label, cls = "", extra = "") =>
  `<button type="button" data-qh="${key}" class="${cls}" ${extra}>${label}</button>`;
const row = (html) => `<div class="qh-row">${html}</div>`;
function grid(count, t, cell, flipped = false) {
  return (
    '<div class="qh-scroll"><div class="qh-grid">' +
    neckHTML(0, count - 1, flipped, (s, f) =>
      cell(s, f, t(`${s} 弦 ${f} 品`, `String ${s}, fret ${f}`)),
    ) +
    "</div></div>"
  );
}
function drill(el, ctx, t) {
  const { mode, level, retry } = ctx;
  const pool = questions(mode, level);
  const qualityName = (q) => t(types[q][0], english(types[q][0]));
  let limit = ctx.limit ?? fretLimit();
  let flipped = false,
    skipped,
    assembly = [],
    q,
    hint,
    answer,
    start,
    heard;
  const color = mode === "color",
    build = mode === "build";
  function next() {
    if (retry) q = pool.find((item) => item.target === retry.target);
    else if (!assembly.length) {
      const choices = pool.filter((item) => item.target !== q?.target);
      q = choices[Math.floor(Math.random() * choices.length)];
      if (build && q)
        assembly = pool
          .filter((item) => item.root === q.root && item.quality === q.quality)
          .slice(-3);
    }
    if (assembly.length) q = assembly.shift();
    if (!q) {
      el.innerHTML =
        t("此题版本已失效。", "Question version unavailable.") +
        row(button("finish", t("结束复习", "End review")));
      el.querySelector("button").onclick = ctx.finish;
      return;
    }
    skipped = hint = false;
    answer = null;
    heard = false;
    start = color ? null : performance.now();
    render();
    el.scrollIntoView({ block: "center" });
    playTarget();
  }
  function playTarget() {
    const current = q;
    ctx.play(color ? chord(q.quality) : q.notes.map((n) => n.midi), () => {
      if (q !== current || heard || !el.onclick || skipped || answer !== null)
        return;
      heard = true;
      if (color) start = performance.now();
      render();
    });
  }
  const chord = (quality) =>
    types[quality].slice(2).map((step) => rootMidi(q.root) + step);
  function render() {
    const { root, quality, source, notes, index } = q;
    const goal = notes[index],
      name = chordLabel(root, quality);
    const key = color ? quality : goal.string + "-" + goal.fret;
    const done = skipped || answer !== null;
    const state = (value) =>
      (done || hint) && value === key
        ? "qh-right"
        : answer === value
          ? "qh-wrong"
          : "";
    const before = color || build ? [] : voicing(root, source);
    const title = color
      ? t(`听辨 ${root} 和弦的色彩`, `Identify the ${root} chord quality`)
      : build
        ? t(
            `${name} · 在 ${goal.string} 弦找到 ${goal.degree} 级音`,
            `${name} · Find degree ${goal.degree} on string ${goal.string}`,
          )
        : t(
            `${chordLabel(root, source)} → ${name} · 改变第 ${goal.string} 弦`,
            `${chordLabel(root, source)} → ${name} · Change string ${goal.string}`,
          );
    const instruction = color
      ? t(
          "听完自动播放的目标后选择和弦类型。可用同根音和弦作对比。",
          "Listen to the automatic playback, then choose a quality. Compare chords on the same root.",
        )
      : build
        ? t(
            "补齐开放指型中空缺的和弦音。第 0 品表示空弦，× 表示不弹。",
            "Fill the missing tone in the open shape. Fret 0 is open. × means muted.",
          )
        : t(
            "点击指定弦上的新位置，变成目标和弦的开放指型。0 表示空弦，× 表示不弹。",
            "Tap the new fret on that string to form the target open shape. 0 is open and × is muted.",
          );
    const options = qualities(level);
    const controls =
      button(
        "play",
        heard ? t("再听一次", "Replay") : t("听目标", "Play target"),
        "qh-primary",
      ) +
      (!color && !build
        ? button("before", t("听原按法", "Play original"))
        : "") +
      button("stop", t("停止", "Stop")) +
      (!done && !hint ? button("hint", t("提示", "Hint")) : "") +
      (!color ? button("flip", t("翻转弦序", "Flip strings")) : "") +
      (!done ? button("skip", t("揭晓并跳过", "Reveal & skip")) : "");
    const visibleNotes = color
      ? []
      : build
        ? notes.filter((n, i) => (n === goal ? done : retry || i < index))
        : done
          ? notes
          : before;
    const choices = color
      ? row(
          options
            .map((o) =>
              button(
                "answer-" + o,
                qualityName(o),
                state(o),
                !heard || done ? "disabled" : "",
              ),
            )
            .join(""),
        )
      : grid(
          limit + 1,
          t,
          (s, f, label) => {
            const current = visibleNotes.find(
              (n) => n.string === s && n.fret === f,
            );
            const muted = !notes.some((n) => n.string === s);
            const value = s + "-" + f;
            const mark =
              muted && !f ? "×" : current ? (done ? current.degree : "●") : "";
            return button(
              "answer-" + value,
              `<span class="${state(value) || (current ? "qh-dot" : "")}">${mark || (state(value) ? (value === key ? "?" : "×") : "")}</span>`,
              "",
              `aria-label="${label} ${mark}" ${done || s !== goal.string ? "disabled" : ""}`,
            );
          },
          flipped,
        );
    const clue = color
      ? t("目标音级 ", "Target degrees ") + formula(quality)
      : build
        ? t(
            `${goal.note} · 从空弦逐品升半音。`,
            `${goal.note} · Each fret raises the open note by one semitone.`,
          )
        : t(
            `看第 ${goal.string} 弦，${before[index].degree} → ${goal.degree}。`,
            `Look at string ${goal.string}, ${before[index].degree} → ${goal.degree}.`,
          );
    const change =
      source === "-"
        ? ""
        : ` · ${before[index].note} (${before[index].degree}) → ${goal.note} (${goal.degree})`;
    const detail = color
      ? answer && answer !== key
        ? ` · ${t("你的选择", "You chose")} ${qualityName(answer)} (${formula(answer)})`
        : ""
      : t(
          ` · ${goal.string} 弦 ${goal.fret} 品 · ${goal.degree} = ${goal.note}`,
          ` · String ${goal.string}, fret ${goal.fret} · ${goal.degree} = ${goal.note}`,
        );
    const feedback = done
      ? `<p class="qh-feedback">${answer === key ? t("正确", "Correct") : t("答案", "Answer")} · ${name} ${qualityName(quality)} (${formula(quality)})${detail}${change}</p>` +
        row(
          visibleNotes
            .map((n) =>
              button("note-" + n.midi, `${n.string} · ${n.note} (${n.degree})`),
            )
            .join(""),
        )
      : "";
    const scroll = el.querySelector(".qh-scroll")?.scrollLeft || 0;
    el.innerHTML = `<h3>${title}</h3><p>${instruction}</p>${row(controls)}<div role="status">${hint && !done ? `<p>${clue}</p>` : ""}${feedback}</div>${choices}${color ? `<h4>${t("对比试听", "Compare by ear")}</h4>` + row(options.map((o) => button("compare-" + o, "▶ " + chordLabel(root, o) + " · " + qualityName(o) + (done || hint ? " · " + formula(o) : ""))).join("")) : ""}`;
    if (scroll) el.querySelector(".qh-scroll").scrollLeft = scroll;
    if (!color && !retry) {
      const group = rangeControl(el, limit, value => {
        limit = value;
        render();
      }, t);
      if (done) for (const control of group.querySelectorAll("select, button")) control.disabled = true;
    }
    el.onclick = (e) => {
      const action = e.target.closest("button")?.dataset.qh;
      if (!action) return;
      const value = action.slice(action.indexOf("-") + 1);
      if (action === "flip") {
        flipped = !flipped;
        render();
        return;
      }
      if (action === "stop") ctx.stop();
      if (action === "finish") {
        ctx.stop();
        ctx.finish();
      }
      if (action === "play") playTarget();
      if (action === "before") ctx.play(before.map((n) => n.midi));
      if (action.startsWith("compare-")) ctx.play(chord(value));
      if (action.startsWith("note-")) ctx.play([Number(value)]);
      if (ctx.locked()) return;
      if (action === "hint") {
        hint = true;
        render();
      }
      if (
        !done &&
        (action === "skip" ||
          (action.startsWith("answer-") && (!color || heard)))
      ) {
        skipped = action === "skip";
        const [string, fret] =
          color || skipped ? [null, null] : value.split("-").map(Number);
        if (!skipped) answer = value;
        const correct = answer === key;
        ctx.record({
          mode,
          level,
          target: q.target,
          string,
          fret,
          correct,
          hinted: hint || skipped,
          ms: start === null ? 0 : Math.round(performance.now() - start),
          at: Date.now(),
        });
        ctx.resolve(
          color
            ? name
            : name + " · " + goal.string + "/" + goal.fret + " · " + goal.note,
          correct && !hint,
          skipped,
          correct,
          next,
        );
        render();
        if (string) {
          pluck(el, string);
          ctx.play([strings[6 - string] + fret]);
        } else if (skipped)
          ctx.play(color ? chord(quality) : notes.map((n) => n.midi));
        if (!correct && !color)
          el.querySelector(".qh-right")?.scrollIntoView({
            block: "nearest",
            inline: "center",
          });
      }
    };
  }
  next();
}

function heatmap(el, ctx, t, flipped = false, limit = fretLimit()) {
  const cells = new Map();
  for (const e of ctx.history) {
    if (e.string == null || e.fret == null || e.fret > limit) continue;
    const key = e.string + "-" + e.fret;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(e);
  }
  const metrics = (s) =>
    s
      ? t(
          `${s.n} 次 · 正确 ${percent(s.accuracy)} · 平均 ${(s.ms / 1000).toFixed(1)} 秒 · 提示 ${percent(s.hints)}`,
          `${s.n} attempts · ${percent(s.accuracy)} correct · ${(s.ms / 1000).toFixed(1)} s average · ${percent(s.hints)} hinted`,
        )
      : t("暂无记录", "No attempts yet");
  const board = grid(
    limit + 1,
    t,
    (s, f, label) => {
      const key = s + "-" + f,
        data = stats(cells.get(key) || []);
      const band = !data
        ? "empty"
        : data.n < 5
          ? "new"
          : data.score < 0.5
            ? "low"
            : data.score < 0.8
              ? "mid"
              : "high";
      return button(
        key,
        `<span class="qh-${band}">${data ? percent(data.accuracy) : "–"}</span>`,
        "",
        `aria-label="${label} · ${metrics(data)}" aria-pressed="false"`,
      );
    },
    flipped,
  );
  el.innerHTML = `<h3>${t("全部练习", "All practice")}</h3><p>${metrics(stats(ctx.history))}</p>
 <p>${t("每格显示选择该弦和品位时的正确率。点格试听并查看记录。", "Each cell shows accuracy for taps on that string and fret. Tap to hear a note and inspect its history.")}</p>
 ${row(["empty", "new", "low", "mid", "high"].map((band, i) => `<span class="qh-${band}">${t(["未练", "不足 5 次", "需巩固", "进步中", "熟练"][i], ["Unseen", "Under 5", "Practice", "Improving", "Fluent"][i])}</span>`).join(""))}
 <p class="qh-feedback" role="status">${t("熟练度综合正确率、用时、提示率和次数。", "Fluency weighs accuracy, time, hints and sample size.")}</p>${row(button("flip", t("翻转弦序", "Flip strings")))}${board}`;
  rangeControl(el, limit, value => heatmap(el, ctx, t, flipped, value), t);
  el.onclick = (e) => {
    const cell = e.target.closest("[data-qh]");
    if (!cell) return;
    if (cell.dataset.qh === "flip") return heatmap(el, ctx, t, !flipped, limit);
    el.querySelector('.qh-grid [aria-pressed="true"]')?.setAttribute(
      "aria-pressed",
      "false",
    );
    cell.setAttribute("aria-pressed", "true");
    const [s, f] = cell.dataset.qh.split("-").map(Number),
      midi = strings[6 - s] + f;
    el.querySelector('[role="status"]').textContent =
      pitchName(midi) + " · " + cell.getAttribute("aria-label");
    pluck(el, s);
    ctx.play([midi]);
  };
}
function review(el, ctx, t) {
  let active = true,
    cleanup;
  const pending = ctx.pending.filter(({ event }) => stages.includes(event.mode));
  function render(limit) {
    const queue = pending.filter(({event}) => !isBoardMode(event.mode) ||
      question(event.mode, event.level, null, 0, limit, event));
    const hidden = pending.length - queue.length;
    const now = Date.now();
    el.innerHTML =
      `<h3>${t("到期复习", "Due now")} · ${queue.filter((item) => item.due <= now).length}</h3><p>${t("错题和提示题立即复习。独立答对后依次间隔 10 分钟、1 天、3 天、7 天。", "Review missed or hinted questions immediately. Unaided successes space reviews by 10 minutes, then 1, 3 and 7 days.")}</p>` +
      (queue.length
        ? row(
            queue
              .map(({ event: e, due }, i) =>
                button(
                  i,
                  `${i + 1} · ${t(...lessons[e.mode])} L${e.level} ${e.string ? t(`${e.string} 弦`, `S${e.string}`) : ""} · ${due <= now ? t("现在练习", "Practice now") : new Date(due).toLocaleString(t("zh-CN", "en-US"))}`,
                  due <= now ? "qh-primary" : "",
                ),
              )
              .join(""),
          )
        : `<p>${t("还没有错题或提示题。", "No missed or hinted questions yet.")}</p>`);
    if (hidden) {
      const message = t(`已保留 ${hidden} 道当前范围无法练习的旧题。可扩大范围查看可用题目。`,
        `${hidden} saved targets are unavailable here. A wider range may make them playable.`);
      if (!queue.length) el.lastElementChild.remove();
      el.insertAdjacentHTML("beforeend", "<p>" + message + "</p>");
    }
    rangeControl(el, limit, render, t);
    el.onclick = async (e) => {
      const selected = e.target.closest("[data-qh]");
      if (!selected) return;
      el.onclick = null;
      const retry = queue[Number(selected.dataset.qh)].event;
      const { mode, level } = retry;
      const child = document.createElement("div");
      el.replaceChildren(child);
      ctx.beginReview?.(retry);
      const childCtx = { ...ctx, mode, level, retry, limit };
      if (!isBoardMode(mode)) cleanup = mountHarmony(child, childCtx);
      else {
        try {
          const { mountBoard } = await import("./quest-board.js");
          if (active) cleanup = mountBoard(child, childCtx);
        } catch {
          if (active)
            child.textContent = t(
              "无法加载指板练习。",
              "Could not load board practice.",
            );
        }
      }
    };
  }
  render(fretLimit());
  return () => {
    active = false;
    cleanup?.();
  };
}

export function mountHarmony(root, ctx) {
  const t = (zh, en) => (ctx.lang === "zh" ? zh : en);
  const el = document.createElement("div");
  el.className = "quest-harmony";
  root.replaceChildren(el);
  let cleanup;
  if (ctx.mode === "heatmap") heatmap(el, ctx, t);
  else if (ctx.mode === "review") cleanup = review(el, ctx, t);
  else drill(el, ctx, t);
  return () => {
    cleanup?.();
    el.onclick = null;
    el.remove();
    ctx.stop();
  };
}
