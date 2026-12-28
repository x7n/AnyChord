import { bassGrips, bassKind } from "./slash.js";
import {
  choices,
  voicing,
  lanes,
  motion,
  written,
  routes,
  progression,
  gripIndex,
} from "./color-model.js";
import {
  parseInput,
  readGroups,
  editOffset,
  reconcile,
  convert,
} from "./practice.js";
import { gripOptions } from "./color-view.js";
import { keyLabels } from "./music.js";

export function chartTool({ t, play, diagram, select, btn }) {
  let key = 0,
    draft = progression,
    applied = progression,
    draftKey = 0,
    entries = [],
    chart = [],
    page = 0;
  const size = 8;
  function available(chord) {
    return chord.bassPc == null
      ? choices(chord.root, chord.type)
      : bassGrips(chord);
  }
  function model(i, p) {
    const chord = convert(chart[i].item, key);
    const list = available(chord);
    const v = list[chart[i].picks.get(key)[p]];
    return v
      ? { ...voicing(chord.root, chord.type, chord.name, v), list }
      : null;
  }
  function apply(parsed, imported) {
    entries = reconcile(entries, parsed);
    chart = entries;
    const sample =
      !imported &&
      draftKey === 0 &&
      parsed.map((x) => x.raw).join(" ") === progression;
    key = draftKey;
    chart.forEach((entry, i) => {
      const picks = (entry.picks ??= new Map());
      if (picks.has(key)) return;
      const list = available(convert(entry.item, key));
      picks.set(
        key,
        routes.map((route, p) => {
          const f = sample ? route[i].v.f : imported?.[i].f;
          if (!f) return list.length > 1 ? p : 0;
          const index = gripIndex(list, f);
          return p && !sample && list.length > 1
            ? Number(index !== 1)
            : Math.max(0, index);
        }),
      );
    });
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
      routes.forEach((_, p) => {
        const at = (i) => model(i, p);
        const cells = slice.map(({ item, picks }, j) => {
          const i = start + j,
            g = at(i),
            prev = i ? at(i - 1) : null;
          if (!g)
            return (
              "<article><b>" +
              item.raw +
              " · " +
              convert(item, key).label +
              "</b><p>此低音暂无可用指法</p></article>"
            );
          const before = prev ? lanes(prev) : [];
          const values = lanes(g);
          const contrary =
            prev &&
            (values[1] - before[1]) * (values.at(-1) - before.at(-1)) < 0;
          const lines = values
            .map(
              (m, k) =>
                "<div><small>" +
                labels[k] +
                "</small> <b>" +
                (m == null
                  ? "—"
                  : (before[k] == null ? "" : motion(before[k], m)) +
                    written(m, g.map, k === 0 ? undefined : g.v)) +
                "</b></div>",
            )
            .join("");
          return (
            "<article><b>" +
            (i + 1) +
            " · " +
            item.raw +
            " · " +
            g.chord +
            "</b><p>" +
            bassKind(g.root, g.type, g.bass) +
            "</p>" +
            select(
              "grip-" + p + "-" + i,
              t("指法", "Grip"),
              gripOptions(g),
              picks.get(key)[p],
            ) +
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
    let before;
    input.onbeforeinput = (event) => {
      before = editOffset(input, event);
    };
    function analyze() {
      draft = input.value;
      draftKey = host.querySelector("select").selectedIndex;
      try {
        apply(parseInput(draft, draftKey).flatMap((g) => g.items));
        host.querySelector("[role=status]").textContent = "";
        draw();
      } catch {
        maps.replaceChildren();
        host.querySelector("[role=status]").textContent = t(
          "检查和弦与低音，例如 1 5/7 G7/B 1maj7。斜线后只写一个音名或一至七级，最多 2048 项。",
          "Check the chord and bass. Try 1 5/7 G7/B 1maj7. Use one note or degree from 1 to 7 after the slash. Limit 2,048 entries.",
        );
      }
    }
    host.oninput = (e) => {
      if (e.target === input) {
        draft = input.value;
        const groups = readGroups(draft, draftKey, true);
        entries = reconcile(entries, groups.flatMap((g) => g.items), before);
        before = undefined;
        maps.replaceChildren();
      }
    };
    host.onchange = (e) => {
      if (e.target === input) return;
      if (e.target.dataset.field === "key") return analyze();
      const [, p, i] = e.target.dataset.field.split("-");
      chart[i].picks.get(key)[p] = e.target.selectedIndex;
      draw();
    };
    host.onclick = (e) => {
      const act = e.target.dataset.act;
      if (!act) return;
      if (act === "sample") {
        entries = [];
        input.value = progression;
        host.querySelector("select").selectedIndex = 0;
        analyze();
        return;
      }
      if (act === "apply") return analyze();
      if (act === "prev" || act === "next") {
        page += act === "prev" ? -1 : 1;
        draw();
        return;
      }
      const [, p, i] = act.split("-");
      play(model(+i, +p).notes);
    };
    if (draft === applied && draftKey === key) draw();
  }
  return {
    render,
    importChart(detail) {
      draftKey = detail.key;
      const parsed = detail.chart.map((x) => x.item);
      entries = [];
      draft = parsed.map((x) => x.raw).join(" ");
      apply(parsed, detail.chart);
    },
  };
}
