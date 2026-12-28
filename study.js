import {listenButton} from "./listen-button.js";
import {bassGrips} from "./slash.js";
import { storage } from "./storage.js";
import { navigation, jump } from "./navigation.js";
import { memory } from "./memory.js";
import { course, stages, courseKey, readCourse } from "./course.js";
import { practice } from "./practice.js";
import { paths, resolve } from "./harmony.js";
import { selections } from "./shapes.js";
import { fretLabel, strings, types, tones, chordLabel, keyTonics } from "./music.js";

const $ = (s) => document.querySelector(s);
const moved = {
  f: [-1, 5, 4, 2, 3, 2],
  fingers: [0, 4, 3, 1, 2, 1],
  pos: 2,
  bar: { i: 3, j: 5, n: 1, fret: 2 },
};
moved.notes = moved.f.map((x, i) => (x < 0 ? -1 : (strings[i] + x) % 12));

export function study({ buttons, diagram, lookup, favorites, favorite }) {
  const activate = memory(diagram, buttons);
  practice(diagram,(k,c)=>{navigate("chords");lookup(k,c)},favorite);
  const figure = (v, r, n, t, caption) =>
    "<figure>" +
    diagram(v, r, n, t) +
    "<figcaption>" +
    caption +
    "</figcaption></figure>";
  const c = selections(0, "major");
  const exercise = (text) =>
    '<p class="drill"><b>自己试试　</b>' + text + "</p>";
  const wrap = (html) => '<div class="examples">' + html + "</div>";
  function demonstrate(index) {
    const body = $("#topic");
    if (index === 0) {
      body.innerHTML =
        '<h2>一品有多远？</h2><p>音程描述两个音的距离。同一根弦上，相邻两品差一个半音，两个半音是一个全音。八度相隔 12 个半音。看五弦，按下面的音比较它和 C 的距离。</p><div id="neck"></div><p id="distance"></p><h3>从音名数到音程</h3><p>先数音名字母，起点也算在内。C 到 E、C 到 E♭ 都跨 C、D、E 三个字母，都是三度。再数半音，4 个是大三度，3 个是小三度。C 到 G 跨五个字母、7 个半音，是纯五度。</p>' +
        exercise(
          "从五弦五品的 D 开始，向琴桥走四品。九品是 F♯，它是 D 的大三度。",
        );
      const distances = [
        "同度",
        "小二度",
        "大二度 · 全音",
        "小三度",
        "大三度",
        "纯四度",
        "增四度",
        "纯五度",
      ];
      function fret(i) {
        buttons(
          "#neck",
          ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G"].map(
            (n, j) => n + "<br>" + fretLabel(j + 3),
          ),
          i,
          fret,
        );
        $("#distance").textContent =
          "从 C 出发　" + i + " 个半音 · " + distances[i];
      }
      fret(2);
    } else if (index === 1) {
      const comparisons = [
        [
          "major",
          "1 · 3 · 5",
          "大三度配纯五度。在 C 大调里是稳定的主和弦，在 F 大调里却可以是属和弦。",
        ],
        [
          "m",
          "1 · ♭3 · 5",
          "只把 E 降为 E♭，三度缩小，根音和五音不变。小三和弦可以很安定，并不必然悲伤。",
        ],
        [
          "7",
          "1 · 3 · 5 · ♭7",
          "加上小七度 B♭。在 F 大调里，E 倾向上行到 F，B♭ 倾向下行到 A，这对三全音的解决带来方向感。",
        ],
        [
          "maj7",
          "1 · 3 · 5 · 7",
          "加上大七度 B。它离上方的 C 仅半音，在主和弦上也能留下轻微摩擦。",
        ],
        [
          "m7",
          "1 · ♭3 · 5 · ♭7",
          "小三和弦再加小七度。在 B♭ 大调中常作 2 级，能为属和弦 F7 作准备。",
        ],
      ];
      body.innerHTML =
        "<h2>固定根音 C，改变三音和七音</h2><p>大调音阶按全、全、半、全、全、全、半排列。C 大调的七个音是 C D E F G A B。从根音隔一个音取一个音，得到 1、3、5，再叠一层得到 7。♭ 表示把相应音级降低半音。</p>" +
        wrap(
          comparisons
            .map(([t, formula, why]) => {
              const map = tones(0, "C", t);
              const grip = selections(0, t).find(
                (v) =>
                  v.f[1] === 3 &&
                  v.f[0] === -1 &&
                  !v.omitted &&
                  !v.f.includes(0),
              );
              return figure(
                grip,
                0,
                "C",
                t,
                "<b>" +
                  chordLabel("C", t) +
                  " · " +
                  types[t][0] +
                  "</b><br>" +
                  formula +
                  "<br>" +
                  types[t]
                    .slice(2)
                    .map((x) => map[x])
                    .join("　") +
                  "<p>" +
                  why +
                  "</p>",
              );
            })
            .join(""),
        ) +
        "<h3>结构和功能分开看</h3><p>“属七”可以描述和弦结构。实际是否承担属功能，要看调性和前后文。主功能让人听到落点，下属或属前功能把音乐带离落点，属功能常引向主和弦。音区、配音和演奏方式也会改变听感。</p>" +
        exercise(
          "在图上比较 C7 与 Cmaj7。找出三弦的 B♭ 和 B，再解释为什么两者不能总是互换。",
        );
    } else if (index === 2) {
      body.innerHTML =
        '<h2>把 C 整体升高一个全音</h2><p>目标是 C、E、G 全部升两品，变成 D、F♯、A。逐步比较六弦到一弦的变化，× 始终不弹。</p><div id="shift"></div><div id="demo"></div>';
      const d = selections(2, "major");
      const steps = [
        [
          c[0],
          0,
          "C",
          "开放 C",
          "五弦三品是根音 C。三弦与一弦是空弦 G、E，也算这个指型的一部分。",
        ],
        [
          moved,
          2,
          "D",
          "C 型的 D",
          "三品移到五品，二品移到四品，一品移到三品，空弦也移到二品。用食指横按三至一弦二品，代替原来的琴枕。若空弦不动，G 和 E 便不会变成 A 和 F♯。",
        ],
        [
          d.find((v) => v.f[1] === 5),
          2,
          "D",
          "A 型的 D",
          "先在五弦找到同一个 D，再用 A 型横按。根音仍在五品，其他手指改在七品，最高音变成 A。",
        ],
        [
          d[0],
          2,
          "D",
          "开放 D",
          "四弦空弦本来就是 D。换用开放 D，仍然只有 D、F♯、A 三种音。换指型不一定换和弦。",
        ],
      ];
      function shift(i) {
        buttons("#shift", ["开放 C", "上移两品", "换横按", "开放 D"], i, shift);
        const [v, r, n, label, why] = steps[i];
        const changes =
          i === 1
            ? '<div class="changes">' +
              ["×", "C → D", "E → F♯", "G → A", "C → D", "E → F♯"]
                .map(
                  (pair, j) =>
                    "<span>" + (6 - j) + " 弦<br><b>" + pair + "</b></span>",
                )
                .join("") +
              "</div>"
            : "";
        $("#demo").innerHTML =
          wrap(
            figure(
              c[0],
              0,
              "C",
              "major",
              "<b>起点 · C</b><br>" + c[0].f.map(fretLabel).join(" · "),
            ) +
              figure(
                v,
                r,
                n,
                "major",
                "<b>" + label + "</b><br>" + v.f.map(fretLabel).join(" · "),
              ),
          ) +
          changes +
          "<p>" +
          why +
          "</p>" +
          exercise(
            "从三品的 A 型 C 出发。先移到五品，再移到七品，检查根音是否依次为 D 和 E。",
          );
      }
      shift(1);
    } else {
      const notes = [
        "低音 C3，最高 E4。弹唱接开放 Am 时，二弦一品和四弦二品可以原地保留。开放弦延音丰富，换和弦时留意止音。",
        "低音 C3，最高 G4。前后若是三品的 G 横按和五品的 D 横按，左手无需退到琴枕。想让高音 G 留住，可与三品 G 共用一弦。",
        "低音 C3，最高 C5。接八品 A 型 F 时可留在同一把位，突出上方主音。已有贝斯时可只取高三弦，给低音留空间。",
        "低音 C4，最高 E5。适合在高音区即兴时定位和弦音。移到十二品的 D 型 D 时，一弦 E 可上行两品到 F♯。",
      ];
      body.innerHTML =
        "<h2>同一个 C，怎样选把位？</h2><p>先看前后和弦能否共用手指，再看最高音是否适合旋律、最低音是否和低音乐器冲突。下面的音名数字表示八度，C4 是中央 C。</p>" +
        wrap(
          c
            .map((v, i) =>
              figure(
                v,
                0,
                "C",
                "major",
                "<b>" +
                  v.hint +
                  " · " +
                  fretLabel(v.pos) +
                  "</b><p>" +
                  notes[i] +
                  "</p>",
              ),
            )
            .join(""),
        ) +
        exercise(
          "分别用开放 C 和八品 C 接到 F。记录需要移动几品、能留住哪根弦，以及最高音是否抢过人声。即兴时先找离手最近的下一个和弦的三音。",
        );
    }
  }
  let refreshProgress;
  $("#lesson").addEventListener("toolEnter", () => refreshProgress());
  const entries = [];
  stages.forEach((name, i) => {
    const group = document.createElement("section");
    const heading = document.createElement("h3");
    heading.textContent = "阶段 " + (i + 1) + " · " + name;
    group.append(heading);
    for (const unit of course.filter((u) => u.stage === i)) {
      const entry = document.createElement("button");
      entry.innerHTML =
        "<span>" +
        String(unit.id + 1).padStart(2, "0") +
        "</span><span>" +
        unit.title +
        "</span><span class='mark'></span>";
      entry.onclick = () => lesson(unit.id);
      entries[unit.id] = entry;
      group.append(entry);
    }
    $("#chapters").append(group);
    const button = document.createElement("button");
    button.textContent = i + 1 + " · " + name;
    button.onclick = () => jump(heading);
    $("#stages").append(button);
  });
  function lesson(id, scroll = true) {
    const unit = course[id];
    const body = $("#topic");
    function saveLesson(completed) {
      const state = readCourse();
      const latest = new Set(state.done);
      if (completed === true) latest.add(id);
      if (completed === false) latest.delete(id);
      storage.setItem(courseKey, JSON.stringify({ ...state, id, done: [...latest] }));
      refreshProgress(latest);
    }
    $("#resume").onclick = () => {
      saveLesson();
      jump(body);
    };
    $('[data-jump="topic"]').onclick = () => saveLesson();
    refreshProgress = (done = new Set(readCourse().done)) => {
      $("#meter").textContent =
        "已完成 " + done.size + " / " + course.length + " 课";
      $("#bar").value = done.size;
      $("#resume").textContent =
        "继续阅读 · 第 " + (id + 1) + " 课 " + unit.title + " →";
      entries.forEach((entry, i) => {
        if (i === id) entry.setAttribute("aria-current", "step");
        else entry.removeAttribute("aria-current");
        entry.lastElementChild.textContent = done.has(i) ? "✓" : "";
        entry.setAttribute(
          "aria-label",
          "第 " +
            (i + 1) +
            " 课 " +
            course[i].title +
            (done.has(i) ? "，已完成" : ""),
        );
      });
      $("#complete").textContent = done.has(id)
        ? "已完成 ✓ · 撤销"
        : "标记完成";
      $("#complete").setAttribute("aria-pressed", done.has(id));
    };
    body.innerHTML = "";
    if (unit.demo != null) demonstrate(unit.demo);
    else {
      body.innerHTML = wrap(
        unit.chords
          .slice(0, 3)
          .map((chord) => {
            const {root,name,type,label}=chord;
            const v = chord.bassPc==null?selections(root,type)[0]:bassGrips(chord)[0];
            if(chord.bassPc!=null){
              const id="lesson-grip-"+label;
              return '<figure>'+diagram(v,root,name,type,"normal",id)+'<figcaption><b>'+label+'</b> · <span>'+v.hint+'</span></figcaption>'+listenButton(v,id)+'</figure>'
            }
            return figure(
              v,
              root,
              name,
              type,
              "<b>" + label + "</b> · " + fretLabel(v.pos) + "<br>" + v.hint,
            );
          })
          .join(""),
      );
    }
    body.insertAdjacentHTML(
      "afterbegin",
      '<button class="backDirectory">↑ 返回目录</button><div class="muted">' +
        stages[unit.stage] +
        " · 第 " +
        (id + 1) +
        " 课</div><h2>" +
        unit.title +
        "</h2><p>" +
        unit.principle +
        "</p><h3>怎么判断</h3><p>" +
        unit.example +
        "</p>",
    );
    body.insertAdjacentHTML(
      "beforeend",
      '<div class="drill"><b>自检</b><p>' +
        unit.question +
        "</p><details><summary>展开参考答案</summary><p>" +
        unit.answer +
        '</p></details></div><div class="courseLinks">' +
        unit.chords.map((c) => "<button>查 " + c.label + "</button>").join("") +
        '</div><div class="actions">' +
        (id ? '<button id="prev">上一课</button>' : "") +
        '<button id="complete"></button>' +
        (id < course.length - 1 ? '<button id="next">下一课 →</button>' : "") +
        '<button class="backDirectory">↑ 返回目录</button></div>',
    );
    body.querySelectorAll(".backDirectory").forEach(
      (b) =>
        (b.onclick = () => {
          entries[id].focus({ preventScroll: true });
          entries[id].parentElement.scrollIntoView({ block: "start" });
          entries[id].scrollIntoView({ block: "nearest" });
        }),
    );
    body.querySelectorAll(".courseLinks button").forEach(
      (b, j) =>
        (b.onclick = () => {
          navigate("chords");
          lookup(0, unit.chords[j]);
          jump($("#summary"));
        }),
    );
    if (unit.path != null) {
      const link = document.createElement("button");
      link.textContent = "走向 · " + paths[unit.path].title;
      link.onclick = () => {
        navigate("progress");
        const mode = Number(paths[unit.path].minor);
        keys[mode] = mode ? 9 : 0;
        detail(unit.path);
        jump($("#detail"));
      };
      body.querySelector(".courseLinks").append(link);
    }
    $("#complete").onclick = (event) =>
      saveLesson(event.currentTarget.getAttribute("aria-pressed") !== "true");
    if ($("#prev")) $("#prev").onclick = () => lesson(id - 1);
    if ($("#next")) $("#next").onclick = () => lesson(id + 1);
    if (scroll) {
      saveLesson();
      jump(body);
    }
  }
  $("#bar").max = course.length;
  lesson(course[readCourse().id]?.id ?? 0, false);
  let selected = 0;
  const keys = [0, 9];
  function detail(i) {
    selected = i;
    const path = paths[i],
      mode = Number(path.minor);
    const names = keyTonics.slice(mode * 12, mode * 12 + 12);
    const k = keys[mode];
    const chords = path.symbols.map((s) => resolve(k, names[k], s));
    $("#progressKey").innerHTML = names
      .map((n) => "<option>" + n + (mode ? " 小调" : " 大调") + "</option>")
      .join("");
    $("#progressKey").selectedIndex = k;
    $("#paths")
      .querySelectorAll("button")
      .forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    $("#analysis").innerHTML =
      "<h2>" +
      path.title +
      "</h2><p>" +
      path.use +
      '</p><div class="chain">' +
      chords
        .map(
          (x, j) =>
            '<button data-step="' +
            j +
            '"><b>' +
            x.chord +
            "</b>" +
            path.symbols[j] +
            "</button>",
        )
        .join("") +
      '</div><p class="muted">点和弦查指法。斜线后的音是指定低音，点开显示相应转位。级数中的 5/7 表示 5 级和弦用 7 级音作低音。</p><ol>' +
      chords
        .map(
          (x, j) =>
            "<li><b>" +
            path.symbols[j] +
            "　" +
            x.chord +
            "</b>　" +
            path.steps[j] +
            '<div class="muted">低音 ' +
            x.bass +
            "　和弦音 " +
            x.notes.join(" · ") +
            "</div></li>",
        )
        .join("") +
      "</ol><h3>换一种处理</h3><p>" +
      path.change +
      "</p>" +
      exercise(path.practice);
    $("#analysis")
      .querySelectorAll("button")
      .forEach(
        (b, j) =>
          (b.onclick = () => {
            navigate("chords");
            lookup(k + 12 * mode, chords[j]);
            jump($("#summary"));
          }),
      );
  }
  $("#paths").innerHTML = paths
    .map(
      (p) =>
        "<button><b>" + p.title + "</b>" + p.symbols.join("–") + "</button>",
    )
    .join("");
  $("#paths")
    .querySelectorAll("button")
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          detail(i);
          if (matchMedia("(max-width:760px)").matches) jump($("#detail"));
        }),
    );
  $("#progressKey").onchange = (e) => {
    keys[Number(paths[selected].minor)] = e.target.selectedIndex;
    detail(selected);
  };
  $("#backList").onclick = () => jump($("#paths"));
  detail(0);
  const navigate = navigation(activate, favorites, lesson);
}
