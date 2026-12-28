import { bassGrips, convert, parseChord, bassKind } from "./slash.js";
import { keyLabels } from "./music.js";
import { listenButton } from "./listen-button.js";

// No timed playback. Each prompt describes one independent harmony.
const prompts = [
  [0, "5/7", ["G/B", "B/G", "G7"]],
  [2, "5/7", ["A7", "A/C♯", "A/C"]],
  [7, "5/7", ["D/F", "F♯/D", "D/F♯"]],
  [0, "5(7)/7", ["G/B", "G7/B", "G7/F"]],
  [0, "1/2", ["C/D", "C/E", "D/C"]],
  [21, "5/7", ["E/G♯", "Em/B", "Em/G"]],
];
export function bassDrill(host, diagram) {
  let index = 0,
    score = 0,
    timer;
  const clear = () => clearTimeout(timer);
  function render() {
    clear();
    if (index === prompts.length) {
      host.innerHTML =
        "<p><b>已完成</b> " +
        score +
        " / " +
        index +
        "</p><button>再练一次</button>";
      host.querySelector("button").onclick = () => {
        score = index = 0;
        render();
      };
      return;
    }
    const [key, raw, answers] = prompts[index];
    const c = convert(parseChord(raw), key),
      v = bassGrips(c)[0];
    host.innerHTML =
      "<p>" +
      (index + 1) +
      " / " +
      prompts.length +
      " · <b>" +
      keyLabels[key] +
      "</b> · " +
      raw +
      '</p><p>哪一个和弦同时符合根音、性质与低音？</p><div class="palette">' +
      answers.map((a) => "<button>" + a + "</button>").join("") +
      '</div><div role="status"></div>';
    const buttons = host.querySelectorAll("button");
    buttons.forEach(
      (button, i) =>
        (button.onclick = () => {
          if (button.disabled) return;
          buttons.forEach((b) => (b.disabled = true));
          const hit = answers[i] === c.label;
          host.querySelector("[role=status]").innerHTML =
            "<b>" +
            (hit ? "正确" : "再听一遍") +
            "</b> · " +
            c.label +
            " · <span>根音</span> " +
            c.name +
            " · <span>低音</span> " +
            c.bass +
            " · <span>" +
            bassKind(c.root, c.type, c.bassPc) +
            '</span><div class="example">' +
            diagram(v, c.root, c.name, c.type, "normal", "drill-grip") +
            listenButton(v, "drill-grip") +
            "</div><p>" +
            v.hint +
            '</p><button class="advance">下一题</button>';
          const advance = () => {
            score += Number(hit);
            index++;
            render();
          };
          const schedule = () => {
            clear();
            timer = setTimeout(advance, hit ? 3600 : 5200);
          };
          host.querySelector(".advance").onclick = advance;
          host.querySelector(".hear").addEventListener("listen", schedule);
          schedule();
        }),
    );
  }
  document.addEventListener("toolExit", clear);
  document.querySelector("#practice").addEventListener("toolEnter", render);
  host.closest("details").ontoggle = (e) => {
    if (e.target.open) render();
    else {
      clear();
      host.replaceChildren();
    }
  };
}
