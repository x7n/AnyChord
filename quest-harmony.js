import { strings, pitches, types, chordLabel } from "./music.js";
import {
  questions,
  voicing,
  qualities,
  degrees,
  rootMidi,
  stats,
  reviews,
  recommendLevel,
} from "./quest-harmony-model.js";
export { recommendLevel };

const english = {
  major: "Major",
  m: "Minor",
  sus2: "Suspended 2",
  sus4: "Suspended 4",
  7: "Dominant 7",
  maj7: "Major 7",
  m7: "Minor 7",
};
const percent = (x) => Math.round(100 * x) + "%";
const formula = (q) =>
  types[q]
    .slice(2)
    .map((i) => degrees[i])
    .join(" · ");
const button = (key, label, cls = "", extra = "") =>
  `<button type="button" data-qh="${key}" class="${cls}" ${extra}>${label}</button>`;
const row = (html) => `<div class="qh-row">${html}</div>`;
const sequence = (n) => Array.from({ length: n }, (_, i) => i);

function grid(count, t, cell) {
  return `<div class="qh-scroll"><div class="qh-grid" style="--count:${count}"><b>♯</b>${sequence(
    count,
  )
    .map((f) => `<span>${f}</span>`)
    .join("")}${sequence(6)
    .map(
      (i) =>
        `<b>${i + 1} ${pitches[strings[5 - i] % 12]}</b>` +
        sequence(count)
          .map((f) =>
            cell(
              i + 1,
              f,
              t(`${i + 1} 弦 ${f} 品`, `String ${i + 1}, fret ${f}`),
            ),
          )
          .join(""),
    )
    .join("")}</div></div>`;
}
function drill(el, ctx, t) {
  const { mode, level, retry } = ctx;
  const pool = questions(mode, level);
  const qualityName = (q) => t(types[q][0], english[q]);
  let q, hint, answer, start, heard;
  const color = mode === "color",
    build = mode === "build";
  function next() {
    const choices = pool.filter((item) => item.target !== q?.target);
    q = retry
      ? pool.find((item) => item.target === retry.target)
      : choices[Math.floor(Math.random() * choices.length)];
    if (!q) {
      el.textContent = t("此题版本已失效。", "Question version unavailable.");
      return;
    }
    hint = false;
    answer = null;
    heard = false;
    start = color ? null : performance.now();
    render();
  }
  const chord = (quality) =>
    types[quality].slice(2).map((step) => rootMidi(q.root) + step);
  function render() {
    const { root, quality, source, notes, index } = q;
    const goal = notes[index],
      name = chordLabel(root, quality);
    const key = color ? quality : goal.string + "-" + goal.fret;
    const done = answer !== null;
    const state = (value) =>
      done && value === key ? "qh-right" : answer === value ? "qh-wrong" : "";
    const before = color || build ? [] : voicing(root, source);
    const title = color
      ? t(`听辨 ${root} 和弦的色彩`, `Identify the ${root} chord quality`)
      : build
        ? t(
            `${name} · 在 ${goal.string} 弦找到 ${goal.degree} 级音`,
            `${name} · Find degree ${goal.degree} on string ${goal.string}`,
          )
        : `${chordLabel(root, source)} → ${name}`;
    const instruction = color
      ? t(
          "先听目标，再选择和弦类型。可用同根音和弦作对比。",
          "Listen first, then choose a quality. Compare chords on the same root.",
        )
      : build
        ? t(
            "补齐空缺的和弦音。第 0 品表示空弦，× 表示不弹。",
            "Fill the missing chord tone. Fret 0 is open. × means muted.",
          )
        : t(
            "移动一个音，点击新位置。第 0 品表示空弦，× 表示不弹。",
            "Move one note by tapping its new position. 0 is open and × is muted.",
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
      (retry
        ? done ? "" : button("finish", t("结束复习", "End review"))
        : button("finish", t("完成练习", "Finish")));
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
      : grid(5, t, (s, f, label) => {
          const current = (
            done ? notes : build ? notes.filter((n) => n !== goal) : before
          ).find((n) => n.string === s && n.fret === f);
          const muted = !notes.some((n) => n.string === s);
          const value = s + "-" + f;
          const mark =
            muted && !f ? "×" : current ? (done ? current.degree : "●") : "";
          return button(
            "answer-" + value,
            mark,
            `${current && !state(value) ? "qh-dot" : ""} ${state(value)}`,
            `aria-label="${label} ${mark}" ${done || muted ? "disabled" : ""}`,
          );
        });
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
      ? answer !== key
        ? ` · ${t("你的选择","You chose")} ${qualityName(answer || key)} (${formula(answer || key)})`
        : ""
      : t(
          ` · ${goal.string} 弦 ${goal.fret} 品 · ${goal.degree} = ${goal.note}`,
          ` · String ${goal.string}, fret ${goal.fret} · ${goal.degree} = ${goal.note}`,
        );
    const feedback = done
      ? `<p class="qh-feedback">${answer === key ? t("正确", "Correct") : t("答案", "Answer")} · ${name} ${qualityName(quality)} (${formula(quality)})${detail}${change}</p>` +
        row(
          (color ? [] : notes)
            .map((n) =>
              button("note-" + n.midi, `${n.string} · ${n.note} (${n.degree})`),
            )
            .join("") +
            button(
              "next",
              retry ? t("完成复习", "Finish review") : t("下一题", "Next"),
              "qh-primary",
            ),
        )
      : "";
    el.innerHTML = `<h3>${title}</h3><p>${instruction}</p>${row(controls)}<div role="status">${hint && !done ? `<p>${clue}</p>` : ""}${feedback}</div>${choices}${color ? `<h4>${t("对比试听", "Compare by ear")}</h4>` + row(options.map((o) => button("compare-" + o, "▶ " + chordLabel(root, o) + " · " + qualityName(o) + (done || hint ? " · " + formula(o) : ""))).join("")) : ""}`;
    el.onclick = (e) => {
      const action = e.target.closest("button")?.dataset.qh;
      if (!action) return;
      const value = action.slice(action.indexOf("-") + 1);
      if (action === "stop") ctx.stop();
      if (action === "finish") {
        ctx.stop();
        ctx.finish();
      }
      if (action === "play") {
        const current = q;
        ctx.play(color ? chord(quality) : notes.map((n) => n.midi), () => {
          if (q !== current || heard || !el.onclick) return;
          heard = true;
          if (color) start = performance.now();
          render();
        });
      }
      if (action === "before") ctx.play(before.map((n) => n.midi));
      if (action.startsWith("compare-")) ctx.play(chord(value));
      if (action.startsWith("note-")) ctx.play([Number(value)]);
      if (action === "hint") {
        hint = true;
        render();
      }
      if (action === "next") {
        ctx.stop();
        if (retry) ctx.finish();
        else next();
      }
      if (action.startsWith("answer-") && !done && (!color || heard)) {
        answer = value;
        render();
        ctx.record({
          mode,
          level,
          target: q.target,
          string: color ? null : goal.string,
          fret: color ? null : goal.fret,
          correct: value === key,
          hinted: hint,
          ms: Math.round(performance.now() - start),
          at: Date.now(),
        });
      }
    };
  }
  next();
}

function heatmap(el, ctx, t) {
  const cells = new Map();
  for (const e of ctx.history) {
    if (e.string == null || e.fret == null) continue;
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
  const board = grid(25, t, (s, f, label) => {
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
      data ? percent(data.accuracy) : "–",
      "qh-" + band,
      `aria-label="${label} · ${metrics(data)}" aria-pressed="false"`,
    );
  });
  el.innerHTML = `<h3>${t("全部练习", "All practice")}</h3><p>${metrics(stats(ctx.history))}</p>
 <p>${t("格内为正确率。仅有弦品的题目计入对应位置。点格试听并查看记录，左右滑动至 24 品。", "Cells show accuracy for questions with a string and fret. Tap to hear a note and inspect its history. Scroll across to fret 24.")}</p>
 ${row(["empty", "new", "low", "mid", "high"].map((band, i) => `<span class="qh-${band}">${t(["未练", "不足 5 次", "需巩固", "进步中", "熟练"][i], ["Unseen", "Under 5", "Practice", "Improving", "Fluent"][i])}</span>`).join(""))}
 <p class="qh-feedback" role="status">${t("熟练度综合正确率、用时、提示率和次数。", "Fluency weighs accuracy, time, hints and sample size.")}</p>${board}`;
  el.onclick = (e) => {
    const cell = e.target.closest("[data-qh]");
    if (!cell) return;
    el.querySelector('[aria-pressed="true"]')?.setAttribute(
      "aria-pressed",
      "false",
    );
    cell.setAttribute("aria-pressed", "true");
    const [s, f] = cell.dataset.qh.split("-").map(Number),
      midi = strings[6 - s] + f;
    el.querySelector('[role="status"]').textContent =
      pitches[midi % 12] +
      (Math.floor(midi / 12) - 1) +
      " · " +
      cell.getAttribute("aria-label");
    ctx.play([midi]);
  };
}
const labels = {
  light: ["点亮", "Light"],
  all: ["全部音位", "All positions"],
  explore: ["探索", "Explore"],
  interval: ["音程", "Intervals"],
  octave: ["八度", "Octaves"],
  zone: ["把位", "Zones"],
  color: ["和弦色彩", "Quality"],
  build: ["和弦拆解", "Chord tones"],
  transform: ["按法变身", "Transform"],
};
function review(el, ctx, t) {
  let active = true,
    cleanup;
  const queue = reviews(ctx.history).filter(({ event }) =>
    Object.hasOwn(labels, event.mode),
  );
  const now = Date.now();
  el.innerHTML =
    `<h3>${t("到期复习", "Due now")} · ${queue.filter((item) => item.due <= now).length}</h3><p>${t("错题和提示题立即复习。独立答对后依次间隔 10 分钟、1 天、3 天、7 天。", "Review missed or hinted questions immediately. Unaided successes space reviews by 10 minutes, then 1, 3 and 7 days.")}</p>` +
    (queue.length
      ? row(
          queue
            .map(({ event: e, due }, i) =>
              button(
                i,
                `${i + 1} · ${t(...labels[e.mode])} L${e.level} ${e.string ? t(`${e.string} 弦`, `S${e.string}`) : ""} · ${due <= now ? t("现在练习", "Practice now") : new Date(due).toLocaleString(t("zh-CN", "en-US"))}`,
                due <= now ? "qh-primary" : "",
              ),
            )
            .join(""),
        )
      : `<p>${t("还没有错题或提示题。", "No missed or hinted questions yet.")}</p>`);
  el.onclick = async (e) => {
    const selected = e.target.closest("[data-qh]");
    if (!selected) return;
    el.onclick = null;
    const retry = queue[Number(selected.dataset.qh)].event;
    const { mode, level } = retry;
    const child = document.createElement("div");
    el.replaceChildren(child);
    const childCtx = { ...ctx, mode, level, retry };
    if (["color", "build", "transform"].includes(mode))
      cleanup = mountHarmony(child, childCtx);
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
