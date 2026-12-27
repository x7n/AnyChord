import { curriculum, studies } from "./color-lessons.js";
import {
  fixed,
  choices,
  grip,
  routes,
  sounding,
  written,
} from "./color-model.js";
import { chartTool } from "./color-chart.js";
import { contextFields, advice, recommend } from "./color-context.js";
import { t, describe } from "./color-view.js";
import { storage } from "./storage.js";
import { unlock, colorChord } from "./sound.js";
import { flats, types, fretLabel } from "./music.js";

const btn = (act, label, active = false) =>
  '<button data-act="' +
  act +
  '"' +
  (active ? ' aria-pressed="true"' : "") +
  ">" +
  label +
  "</button>";
const select = (field, label, options, index) =>
  "<label>" +
  label +
  '<select data-field="' +
  field +
  '">' +
  options
    .map(
      (x, i) =>
        "<option" + (index === i ? " selected" : "") + ">" + x + "</option>",
    )
    .join("") +
  "</select></label>";
const progressKey = "anychord-colors-course-v1",
  bookKey = "anychord-arrangements-v1";
const valid = (i, n) => Number.isInteger(i) && i >= 0 && i < n;
const validLesson = (i) => valid(i, 40);
const keys = Object.keys(types);
function validPick(x) {
  return (
    Array.isArray(x) &&
    x.length === 3 &&
    valid(x[0], 12) &&
    keys.includes(x[1]) &&
    valid(x[2], choices(x[0], x[1]).length)
  );
}
function validEntry(x) {
  return (
    Array.isArray(x?.pair) &&
    x.pair.length === 2 &&
    x.pair.every(validPick) &&
    Array.isArray(x.ctx) &&
    x.ctx.length === 6 &&
    x.ctx.every((item, i) => valid(item, [6, 8, 4, 3, 3, 3][i])) &&
    typeof x.note === "string" &&
    x.note.length <= 300
  );
}
function transpose(g, delta) {
  const root = (g.root + delta + 12) % 12;
  const target = g.notes[0] + delta;
  let best = Infinity, index = 0;
  choices(root, g.type).forEach((v, i) => {
    const notes = sounding(v.f);
    const sameInversion = (notes[0] - target) % 12 === 0;
    const distance = Math.abs(notes[0] - target) +
      Math.abs(notes.at(-1) - g.notes.at(-1) - delta);
    const score = (sameInversion ? 0 : 128) + distance;
    if (score < best) {
      best = score;
      index = i;
    }
  });
  return [root, g.type, index];
}
export function arrange(diagram, stop, lab) {
  const panel = document.querySelector("#arrange");
  const progress = () => storage.read(progressKey, { id: 0, done: [] }, (x) => ({
    id: validLesson(x?.id) ? x.id : 0,
    done: Array.isArray(x?.done) ? x.done.filter(validLesson) : [],
  }));
  const data = progress();
  const book = () =>
    storage.read(bookKey, [], (x) =>
      Array.isArray(x) ? x.filter(validEntry) : [],
    );
  let tab = 0,
    pair = [
      [0, "major", 0],
      [0, "major", 1],
    ],
    ctx = [0, 0, 0, 0, 0, 0],
    note = "";
  let timer,
    quiz,
    feedback = "",
    revealed = false,
    evaluated = false;
  const play = (notes, ready) => {
    stop();
    unlock(
      () => {
        colorChord(notes);
        ready?.();
      },
      () => {
        const node = panel.querySelector("[role=status]");
        if (node)
          node.textContent = t(
            "无法播放，请重试",
            "Playback failed. Try again.",
          );
      },
    );
  };
  const chart = chartTool({ t, play, diagram, select, btn });
  function reset() {
    clearTimeout(timer);
    stop();
    quiz = null;
    feedback = "";
    evaluated = false;
  }
  function storeProgress() {
    data.done = [...new Set([...progress().done, ...data.done])];
    storage.setItem(progressKey, JSON.stringify(data));
  }
  function lessonPair([a, b, , , , mode, r = 0, s = 0]) {
    if (mode === "shape") return [a, b].map((i) => [0, "major", i]);
    if (mode === "route")
      return [a, b].map((i) => {
        const { root, type, v } = routes[1][i];
        const index = choices(root, type).findIndex(
          (x) => x.f.join() === v.f.join(),
        );
        return [root, type, index];
      });
    return [
      [r, a, 0],
      [s, b, 0],
    ];
  }
  function render() {
    const tabs = t(
      "分级课程|色彩实验室|把位盲听|声部分析|编配选择器|实战挑战|我的编配收藏",
      "Course|Color lab|Blind comparison|Voice leading|Arrangement choices|Challenge|My arrangements",
    ).split("|");
    const groups = curriculum(t),
      lessons = groups.flatMap((g) => g[1]),
      current = lessons[data.id];
    panel.innerHTML =
      '<h1>和弦色彩与编配</h1><div class="workNav">' +
      tabs
        .map((name, i) =>
          i === 1
            ? '<button data-page="lab">' + name + "</button>"
            : btn("tab" + i, name, i === tab),
        )
        .join("") +
      '</div><section></section><p role="status"></p><p>' +
      t(
        "仅手动播放孤立和弦。合成三角波按音数与同度叠加补偿电平，主观响度仍受音区和设备影响。它能比较音高、排列和疏密，不能还原真实琴弦、触弦和延音。",
        "Play one chord at a time. Triangle tones compensate for voice count and unison doubling. Register and speakers still affect loudness. Compare pitches and spacing here, then check string tone, touch and sustain on guitar.",
      ) +
      '</p><div class="workActions"><button data-page="learn">乐理课堂</button><button data-page="chords">查和弦</button><button data-page="progress">和弦走向</button><button data-page="quality">和弦性质识别</button></div>';
    const host = panel.querySelector("section");
    if (tab === 3) return chart.render(host);
    const fields = contextFields(t);
    const list = book();
    const active = tab === 0 ? lessonPair(current) : pair;
    const models = active.map((p) => grip(p));
    const status = panel.querySelector("[role=status]");
    const basic = tab === 0 && data.id < 5;
    const notes = (i) => (basic ? fixed(models[i].type) : models[i].notes);
    const panelTitle = tabs[tab];
    const context = () =>
      '<div class="contextGrid">' +
      fields
        .map(([name, opts], i) => select("ctx" + i, name, opts, ctx[i]))
        .join("") +
      "</div>";
    function card(g, i) {
      const opts = choices(g.root, g.type);
      const label = "AB"[i];
      const controls =
        select("root" + i, t("根音", "Root"), flats, g.root) +
        select(
          "type" + i,
          t("性质", "Quality"),
          keys.map((k) => types[k][0]),
          keys.indexOf(g.type),
        ) +
        select(
          "pos" + i,
          t("指法", "Grip"),
          opts.map(
            (v, j) =>
              fretLabel(v.pos) +
              " · " +
              written(sounding(v.f)[0], g.map) +
              " · " +
              (j + 1),
          ),
          active[i][2],
        );
      const info = basic ? { ...g, notes: notes(i) } : g;
      return (
        "<article><h3>" +
        label +
        " · " +
        g.chord +
        "</h3>" +
        (tab === 0 ? "" : controls) +
        (basic ? "" : diagram(g.v, g.root, g.name, g.type)) +
        btn("play" + i, "▶ " + label + " · " + g.chord) +
        describe(info, notes(1 - i)) +
        (basic
          ? ""
          : (g.v.f.includes(0)
              ? t("含空弦", "Open strings")
              : t("封闭指法", "Fully fretted")) +
            " · " +
            g.v.f.map(fretLabel).join(" / ")) +
        "</article>"
      );
    }
    const cards = () =>
      '<div class="workPair">' + models.map(card).join("") + "</div>";
    let html = "<h2>" + panelTitle + "</h2>";
    if (tab === 0) {
      let start = 0;
      const directory = groups
        .map(
          ([title, rows], i) =>
            "<h3>" +
            (i + 1) +
            " · " +
            title +
            '</h3><div class="palette">' +
            rows
              .map((row) => {
                const n = start++;
                return btn(
                  "go" + n,
                  (data.done.includes(n) ? "✓ " : "") + (n + 1) + " " + row[2],
                  n === data.id,
                );
              })
              .join("") +
            "</div>",
        )
        .join("");
      html +=
        "<details><summary>" +
        t("十阶段目录", "Ten stages") +
        " · " +
        new Set(data.done).size +
        " / 40</summary>" +
        directory +
        "</details>" +
        select(
          "lesson",
          t("跳转", "Jump to"),
          lessons.map((x, i) => i + 1 + " · " + x[2]),
          data.id,
        ) +
        '<div class="colorTask"><b>' +
        current[2] +
        "</b><p>" +
        current[3] +
        "</p>" +
        t(
          "先听 A、B，再听 X，判断 X 与哪边相同。",
          "Hear A and B, then match X to one of them.",
        ) +
        "</div>";
      if (data.id < 5)
        html +=
          "<p>" +
          t(
            "固定 C3，按音程排列，不重复音。九音放在上方。",
            "Fixed C3 root, no doublings, ninths voiced above the octave.",
          ) +
          "</p>";
      const extras = { 1: [2], 3: [8], 4: [7] }[data.id];
      if (extras) {
        html +=
          "<details><summary>" +
          t("更多同根对照", "More comparisons on C") +
          "</summary>" +
          extras
            .map((i) => {
              const row = studies(t)[0][i];
              return (
                "<h3>" +
                row[2] +
                "</h3><p>" +
                row[3] +
                "</p>" +
                [0, 1]
                  .map((j) =>
                    btn(
                      "fixed" + i + j,
                      "▶ " + (row[j] === "major" ? "C" : "C" + row[j]),
                    ),
                  )
                  .join("") +
                "<p>" +
                row[4] +
                "</p>" +
                btn(
                  "extra" + i,
                  t("转入真实指法盲听", "Compare real grips blind"),
                )
              );
            })
            .join("") +
          "</details>";
      }
      if (current[5] === "route")
        html +=
          "<p>" +
          t(
            "路径 A 用原位，B 用高四弦。逐个点听，再对照下方 B 的选段。",
            "A uses root position. B uses the four upper strings. Tap individual grips and compare the excerpt from B below.",
          ) +
          "</p>" +
          routes
            .map(
              (route, i) =>
                '<div class="palette">' +
                "AB"[i] +
                route
                  .map((g, j) =>
                    btn("route" + i + j, g.degree + " · " + g.chord + " ▶"),
                  )
                  .join("") +
                "</div>",
            )
            .join("");
    }
    if (tab === 6) {
      html +=
        "<p>" +
        t(
          "在选择器或挑战中保存两种指法与理由。重开后仍可调整，也可用任一收藏的 B 与当前 A 比较。",
          "Save a pair and your reasoning in Choices or Challenge. Reopen to edit, or compare any saved B against your current A.",
        ) +
        "</p>" +
        list
          .map(
            ({ pair: [a, b], ctx }, i) =>
              "<article><b>" +
              grip(a).chord +
              " → " +
              grip(b).chord +
              " · " +
              fields[0][1][ctx[0]] +
              '</b><p class="savedNote" translate="no"></p>' +
              btn("open" + i, t("重开", "Reopen")) +
              btn("compare" + i, t("对比 B", "Compare B")) +
              btn("remove" + i, t("删除", "Delete")) +
              "</article>",
          )
          .join("");
    } else {
      if (tab === 2)
        html +=
          "<p>" +
          t(
            "调整 A，再复制到 B 换把位，听三题。也可从实验室带入两侧。",
            "Set A, copy to B and change the grip for three trials. Or import both sides from the lab.",
          ) +
          "</p>" +
          btn("copy", t("同和弦换把位", "Same chord, new grip")) +
          btn("import", t("导入实验室", "Import lab pair"));
      if (tab === 4 || tab === 5) {
        html +=
          context() +
          btn("suggest", t("按听感试选 B", "Suggest B for this intent")) +
          btn("style", t("载入曲风示范", "Load style example")) +
          btn("copy", t("保持性质换指法", "Revoice without changing quality"));
        if (tab === 5)
          html +=
            '<div class="colorTask">' +
            t(
              "以 A 为原版。先分别试听，再用 B 表达所选意图。可换低音、把位、密度或性质。写下你保留和舍弃了什么，再核对。",
              "Treat A as the original. Listen separately and shape B for your intent. Try a new bass, position, density or quality. Describe what you kept and gave up, then check your choices.",
            ) +
            "</div>";
      }
      if (tab !== 0)
        html +=
          "<p>" +
          t(
            "橙色为不同音，删除线为省略音，绿色为同八度共同音。移调时优先保留转位，再选接近的音区，指法可能改变。",
            "Orange marks different tones, strikeout means omitted and green marks shared pitches. Transposition favors the same inversion and a nearby register. Grips may change.",
          ) +
          '</p><div class="workActions">' +
          btn("down", t("两边降半音", "Both −1 semitone")) +
          btn("up", t("两边升半音", "Both +1 semitone")) +
          "</div>";
      html += cards();
      if (tab === 0 || tab === 2) {
        html +=
          '<div class="colorTask">' +
          btn("x", "▶ X") +
          " " +
          btn("answer0", "X = A") +
          btn("answer1", "X = B") +
          '<p class="result" aria-live="polite"></p></div>';
        if (tab === 0) {
          html +=
            "<details " +
            (revealed ? "open" : "") +
            "><summary>" +
            t("练习解析", "Debrief") +
            "</summary><p>" +
            current[4] +
            "</p></details>" +
            btn("edit", t("用示范继续实验", "Explore these grips")) +
            btn(
              "complete",
              data.id === 39
                ? t("完成并进入挑战", "Finish and enter challenge")
                : t("完成本课，下一课", "Mark complete and continue"),
            );
        }
      } else {
        html +=
          "<label>" +
          t("选择理由", "Your reasoning") +
          '<textarea maxlength="300"></textarea></label>';
        if (tab === 5) html += btn("evaluate", t("核对选择", "Check choices"));
        if (tab === 4 || evaluated)
          html +=
            '<div class="colorTask">' +
            advice(t, ctx, ...models, lessons) +
            "</div>";
        html += btn("save", t("保存到我的编配", "Save arrangement"));
      }
    }
    host.innerHTML = html;
    host
      .querySelectorAll(".savedNote")
      .forEach((node, i) => (node.textContent = list[i].note));
    const input = host.querySelector("textarea");
    if (input) {
      input.value = note;
      input.oninput = () => (note = input.value);
    }
    function lock(value) {
      host
        .querySelectorAll('[data-act^="answer"]')
        .forEach((b) => (b.disabled = value));
    }
    lock(!quiz?.ready);
    const result = host.querySelector(".result");
    if (result) result.textContent = feedback;
    function go(id) {
      reset();
      data.id = id;
      revealed = false;
      storeProgress();
      render();
    }
    function show(n) {
      reset();
      tab = n;
      render();
    }
    function loadPair(picks, destination) {
      pair = picks;
      note = "";
      show(destination);
    }
    function next() {
      if (!data.done.includes(data.id)) data.done.push(data.id);
      if (data.id === 39) {
        storeProgress();
        loadPair(active, 5);
      } else go(data.id + 1);
    }
    host.onchange = (e) => {
      const field = e.target.dataset.field;
      if (!field) return;
      const index = e.target.selectedIndex;
      if (field === "lesson") return go(index);
      const i = Number(field.at(-1));
      if (field.startsWith("ctx")) ctx[i] = index;
      else {
        const p = pair[i];
        if (field.startsWith("pos")) p[2] = index;
        else if (field.startsWith("root"))
          pair[i] = transpose(models[i], ((index - p[0] + 18) % 12) - 6);
        else pair[i] = [p[0], keys[index], 0];
      }
      reset();
      render();
    };
    host.onclick = (e) => {
      const act = e.target.dataset.act;
      if (!act) return;
      const i = Number(act.match(/\d+$/)?.[0]);
      if (act.startsWith("go")) return go(i);
      if (act.startsWith("play")) return play(notes(i));
      if (act.startsWith("fixed"))
        return play(fixed(studies(t)[0][+act.at(-2)][+act.at(-1)]));
      if (act.startsWith("route"))
        return play(sounding(routes[+act.at(-2)][+act.at(-1)].v.f));
      if (act === "x") {
        if (quiz?.locked) return;
        if (!quiz) result.textContent = t("判断 X", "Match X");
        if (notes(0).join() === notes(1).join()) {
          result.textContent = t(
            "两边音高相同，请换指法。",
            "Identical pitches. Choose another grip.",
          );
          return;
        }
        quiz ??= { target: Math.floor(Math.random() * 2), score: 0, count: 0 };
        play(notes(quiz.target), () => {
          quiz.ready = true;
          lock(false);
        });
        return;
      }
      if (act.startsWith("answer")) {
        if (!quiz?.ready || quiz.locked) return;
        quiz.locked = true;
        lock(true);
        const hit = i === quiz.target;
        quiz.score += Number(hit);
        quiz.count++;
        feedback =
          (hit ? t("答对了", "Correct") : t("再比较一下", "Listen again")) +
          " · X = " +
          "AB"[quiz.target] +
          " · " +
          models[quiz.target].chord +
          " · " +
          notes(quiz.target)
            .map((m) => written(m, models[quiz.target].map))
            .join(" ");
        result.textContent = feedback;
        if (tab === 0) {
          revealed = true;
          host.querySelector("details:last-of-type").open = true;
          quiz = null;
          return;
        }
        if (quiz.count === 3) {
          feedback += " · " + t("完成", "Finished") + " " + quiz.score + " / 3";
          result.textContent = feedback;
          quiz = null;
          return;
        }
        timer = setTimeout(
          () => {
            quiz.target = Math.floor(Math.random() * 2);
            quiz.ready = false;
            quiz.locked = false;
            result.textContent =
              feedback +
              " · " +
              t("下一题", "Next") +
              " " +
              (quiz.count + 1) +
              " / 3";
            play(notes(quiz.target), () => {
              quiz.ready = true;
              lock(false);
            });
          },
          hit ? 800 : 1600,
        );
        return;
      }
      if (act === "complete") return next();
      if (act === "edit") return loadPair(active, 4);
      if (act.startsWith("extra")) {
        const row = studies(t)[0][i];
        return loadPair(lessonPair(row), 2);
      }
      if (act === "save") {
        storage.setItem(
          bookKey,
          JSON.stringify([{ pair, ctx, note }, ...book()]),
        );
        return show(6);
      }
      if (act.startsWith("remove")) {
        if (confirm(t("删除这一组编配？", "Delete this arrangement?"))) {
          const latest = book();
          const index = latest.findIndex(
            (entry) => JSON.stringify(entry) === JSON.stringify(list[i]),
          );
          if (index >= 0) {
            latest.splice(index, 1);
            storage.setItem(bookKey, JSON.stringify(latest));
          }
          render();
        }
        return;
      }
      if (act.startsWith("open")) {
        ({ pair, ctx, note } = list[i]);
        return show(4);
      }
      if (act.startsWith("compare")) {
        loadPair([pair[0], list[i].pair[1]], 4);
        panel.querySelector("[role=status]").textContent =
          t("已导入收藏的 B，沿用当前情境：", "Imported saved B into the current context · ") +
          grip(pair[1]).chord;
        return;
      }
      if (act === "evaluate") {
        if (!note.trim()) {
          status.textContent = t(
            "先写下你的选择理由。",
            "Write your reasoning first.",
          );
          return;
        }
        if (notes(0).join() === notes(1).join()) {
          status.textContent = t(
            "试着改变一项发声音。",
            "Change at least one sounding pitch.",
          );
          return;
        }
        evaluated = true;
        render();
        return;
      }
      if (act === "copy") {
        const [r, type, index] = pair[0];
        pair[1] = [r, type, (index + 1) % choices(r, type).length];
      }
      if (act === "import") return loadPair(lab(), tab);
      if (act === "style") return loadPair(lessonPair(lessons[23 + ctx[1]]), tab);
      if (act === "suggest") {
        const quality = ["6", "add9", "maj7", "major", "5", "sus4"][ctx[0]];
        const r = pair[0][0];
        pair[1] = [
          r,
          quality,
          recommend(
            ctx,
            models[0],
            choices(r, quality).map((_, i) => grip([r, quality, i])),
          ),
        ];
      }
      if (act === "up" || act === "down")
        pair = models.map((g) => transpose(g, act === "up" ? 1 : -1));
      reset();
      render();
    };
  }
  panel.onclick = (e) => {
    if (!e.target.dataset.act?.startsWith("tab")) return;
    reset();
    tab = Number(e.target.dataset.act.slice(3));
    render();
  };
  document.addEventListener("analyzeChart", (e) => {
    chart.importChart(e.detail);
    tab = 3;
  });
  document.addEventListener("toolExit", () => {
    clearTimeout(timer);
    quiz = null;
    feedback = "";
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !panel.hidden) {
      reset();
      render();
    }
  });
  panel.addEventListener("toolEnter", render);
  document.addEventListener("languageChange", () => {
    if (!panel.hidden) {
      reset();
      render();
    }
  });
}
