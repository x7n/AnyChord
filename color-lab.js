import "./colors.css";
import { sounding } from "./color-model.js";
import { studies } from "./color-lessons.js";
import { arrange } from "./arrange.js";
import { t, describe } from "./color-view.js";

export function colorLab(panel, diagram, sides, stop) {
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
      const r = sides[0].r;
      sides.forEach((s, i) => s.set(r, row[i], 0));
      controls.querySelector("#colorCue").textContent =
        row[3] + " " + row[4] + t("（以 C 为例）", " (C example)");
      update();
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
            { notes: sounding(v.f), map, root: r, type },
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
  arrange(diagram, stop, () => sides.map((s) => [s.r, s.t, s.index]));
}
