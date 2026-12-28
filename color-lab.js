import "./colors.css";
import { sounding } from "./color-model.js";
import { studies } from "./color-lessons.js";
import { arrange } from "./arrange.js";
import { t, describe } from "./color-view.js";

export function colorLab(panel, diagram, sides, stop, preset) {
  const intro = panel.querySelector("p");
  const controls = document.createElement("div");
  intro.replaceWith(controls);
  function redraw() {
    const rows = studies(t)[0];
    controls.innerHTML =
      '<button data-page="arrange">和弦色彩与编配</button><p>' +
      t(
        "想听什么？选一组，再分别试听。橙色是另一侧没有的音，删除线表示省略，绿色表示同八度共同音。",
        "Choose a sound, then play each side. Orange marks tones unique to one side, strikeout means omitted and green marks shared pitches in the same octave.",
      ) +
      '</p><div class="palette">' +
      rows
        .map((x, i) => '<button data-color="' + i + '">' + x[2] + "</button>")
        .join("") +
      '</div><p id="colorCue"></p>';
    controls.onclick = (e) => {
      const row = rows[e.target.dataset.color];
      if (!row) return;
      stop();
      preset(row);
      controls.querySelector("#colorCue").textContent = [
        t("比较大三音和小三音。", "Compare the major and minor thirds."),
        t("找小七音和大七音，听它们离根音有多近。", "Find the minor and major sevenths. How close is each to the root?"),
        t("听 B 加入的小七音。", "Listen for the minor seventh in B."),
        t("比较四音和大三音。", "Compare the fourth with the major third."),
        t("两边都有二音，听 B 的大三音。", "Both include the second. Find the major third in B."),
        t("比较六音和大七音。", "Compare the sixth with the major seventh."),
        t("比较减五音和纯五音。", "Compare the diminished and perfect fifths."),
        t("比较纯五音和增五音。", "Compare the perfect and augmented fifths."),
        t("两边都有九音，找 B 的小七音。", "Both include the ninth. Find the minor seventh in B."),
      ][e.target.dataset.color];
    };
    update();
  }
  function update() {
    sides.forEach(({ box, v, r, t: type, map }, i) => {
      const host = box.querySelector(".example");
      host.querySelector(".detail")?.remove();
      host.insertAdjacentHTML(
        "beforeend",
        '<div class="detail">' +
          describe(
            { notes: sounding(v.f), map, root: r, type, v },
            sounding(sides[1 - i].v.f),
          ) +
          (v.f.includes(0)
            ? t("含空弦", "Open strings")
            : t("封闭指法", "Fully fretted")) +
          "</div>",
      );
    });
  }
  redraw();
  document.addEventListener("languageChange", redraw);
  panel.addEventListener("compare", () => {
    controls.querySelector("#colorCue").textContent = "";
    update();
  });
  arrange(diagram, stop, () => sides.map((s) => s.pc==null?[s.r,s.t,s.index]:[s.r,s.t,s.index,s.pc]));
}
