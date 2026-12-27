import {
  choices,
  grip,
  lanes,
  motion,
  written,
  routes,
  progression,
  sounding,
} from "./color-model.js";
import { parseInput, convert } from "./practice.js";
import { keyTonics, keyLabels, fretLabel } from "./music.js";

export function chartTool({ t, play, diagram, select, btn }) {
  let key = 0,
    draft = progression,
    applied = progression,
    draftKey = 0,
    chart = [],
    paths = [[], []],
    page = 0;
  const size = 8;
  function apply(parsed, entries, preserve = false) {
    const sample = !entries && draftKey === 0 &&
      parsed.map((x) => x.raw).join(" ") === progression;
    paths = paths.map((path, p) =>
      parsed.map((item, i) => {
        const { root, type } = convert(item, draftKey, keyTonics[draftKey]);
        if (preserve && chart[i]) {
          const prev = convert(chart[i], key, keyTonics[key]);
          if (prev.root === root && prev.type === type) return path[i];
        }
        const f = sample ? routes[p][i].v.f : entries?.[i].f;
        if (!f) return p;
        const index = choices(root, type).findIndex((v) => v.f.join() === f.join());
        return p && !sample ? Number(index !== 1) : index;
      }),
    );
    key = draftKey;
    chart = parsed;
    applied = draft;
    page = 0;
  }
  apply(parseInput(progression).flatMap((g) => g.items));
  function render(host) {
    const labels = [
      t("最低根音", "Lowest root"),
      t("低音", "Bass"),
      ...[1, 2, 3, 4].map((i) => t("内声部 ", "Inner ") + i),
      t("最高音", "Top"),
    ];
    host.innerHTML =
      "<p>" +
      t(
        "只分析音高，不设时值。根音取实际最低的根音。内声部按音高由低到高配对，缺位留空，不推断演奏时的声部交叉。箭头从前一个和弦读起。",
        "Untimed pitch analysis. Root means the lowest sounding root. Inner voices pair by ascending rank with gaps for missing parts. This does not infer voice crossings. Arrows refer to the previous grip.",
      ) +
      "</p>" +
      select("key", t("调性", "Key"), keyLabels, draftKey) +
      "<label>" +
      t("级数谱", "Degrees") +
      '<textarea maxlength="12000"></textarea></label>' +
      btn("apply", t("分析", "Analyze")) +
      btn("sample", progression) +
      '<button data-page="play">级数谱练习</button><p role="status"></p><div class="maps"></div>';
    const input = host.querySelector("textarea");
    input.value = draft;
    const maps = host.querySelector(".maps");
    function draw() {
      const start = page * size;
      const slice = chart.slice(start, start + size);
      maps.innerHTML =
        btn("prev", "←") +
        " " +
        (page + 1) +
        " / " +
        Math.ceil(chart.length / size) +
        " " +
        btn("next", "→");
      maps.querySelector("[data-act=prev]").disabled = !page;
      maps.querySelector("[data-act=next]").disabled =
        start + size >= chart.length;
      paths.forEach((path, p) => {
        const at = (i) => {
          const { root, name, type } = convert(chart[i], key, keyTonics[key]);
          return grip([root, type, path[i]], name);
        };
        const cells = slice.map((item, j) => {
          const i = start + j,
            g = at(i),
            prev = i ? at(i - 1) : null;
          const before = prev ? lanes(prev) : [];
          const values = lanes(g);
          const contrary =
            prev &&
            (values[1] - before[1]) * (values.at(-1) - before.at(-1)) < 0;
          const options = choices(g.root, g.type).map(
            (v, k) =>
              fretLabel(v.pos) +
              " · " +
              written(sounding(v.f)[0], g.map) +
              " · " +
              (k + 1),
          );
          const lines = values
            .map(
              (m, k) =>
                "<div><small>" +
                labels[k] +
                "</small> <b>" +
                (m == null
                  ? "—"
                  : (before[k] == null ? "" : motion(before[k], m)) +
                    written(m, g.map)) +
                "</b></div>",
            )
            .join("");
          return (
            "<article><b>" +
            (i + 1) +
            " · " +
            item.degree +
            " · " +
            g.chord +
            "</b>" +
            select("grip-" + p + "-" + i, t("指法", "Grip"), options, path[i]) +
            diagram(g.v, g.root, g.name, g.type, "compact") +
            btn("play-" + p + "-" + i, "▶ " + g.chord) +
            lines +
            "<strong>" +
            (contrary ? t("外声部反向", "Contrary outer voices") : "") +
            "</strong></article>"
          );
        });
        maps.insertAdjacentHTML(
          "beforeend",
          "<h3>" +
            t("路径 ", "Route ") +
            "AB"[p] +
            '</h3><div class="laneGrid">' +
            cells.join("") +
            "</div>",
        );
      });
    }
    function analyze(preserve = true) {
      draft = input.value;
      draftKey = host.querySelector("select").selectedIndex;
      try {
        apply(parseInput(draft).flatMap((g) => g.items), undefined, preserve);
        host.querySelector("[role=status]").textContent = "";
        draw();
      } catch {
        maps.replaceChildren();
        host.querySelector("[role=status]").textContent = t(
          "检查级数。例：1 2m7 5(7) 1maj7，最多 2048 项。",
          "Check the degrees. Try 1 2m7 5(7) 1maj7, up to 2,048 entries.",
        );
      }
    }
    host.oninput = (e) => {
      if (e.target === input) {
        draft = input.value;
        maps.replaceChildren();
      }
    };
    host.onchange = (e) => {
      if (e.target === input) return;
      if (e.target.dataset.field === "key") return analyze();
      const [, p, i] = e.target.dataset.field.split("-");
      paths[p][i] = e.target.selectedIndex;
      draw();
    };
    host.onclick = (e) => {
      const act = e.target.dataset.act;
      if (!act) return;
      if (act === "sample") {
        input.value = progression;
        host.querySelector("select").selectedIndex = 0;
        analyze(false);
        return;
      }
      if (act === "apply") return analyze();
      if (act === "prev" || act === "next") {
        page += act === "prev" ? -1 : 1;
        draw();
        return;
      }
      const [, p, i] = act.split("-");
      const { root, type } = convert(chart[i], key, keyTonics[key]);
      play(grip([root, type, paths[p][i]]).notes);
    };
    if (draft === applied && draftKey === key) draw();
  }
  return {
    render,
    importChart(detail) {
      draftKey = detail.key;
      const parsed = detail.chart.map((x) => x.item);
      draft = parsed.map((x) => x.raw).join(" ");
      apply(parsed, detail.chart);
    },
  };
}
