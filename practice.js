import { bassDrill } from "./bass-drill.js";
import { record } from "./activity.js";
import { fretLabel, keyOptions, keyTonics } from "./music.js";
import { selections, levels, diagramStart } from "./shapes.js";
import { parseChord, convert, bassGrips, bassKind } from "./slash.js";
import { listenButton } from "./listen-button.js";
export { convert };
export function parseInput(input, sourceKey = 0) {
  const source = input
    .normalize("NFKC")
    .replace(/[—–−]/g, "-")
    .replace(/[ \t]*\/[ \t]*/g, "/")
    .trim();
  if (!source) throw Error("请先输入级数。");
  const groups = source
    .split(/\r?\n/)
    .flatMap((line, i) =>
      line.trim()
        ? line.split("|").map((value, j) => ({ value, line: i, bar: j > 0 }))
        : [],
    );
  let count = 0;
  return groups.map((g, i) => {
    const parts = g.value.trim().split(/\s*-\s*|\s+/);
    if (parts.includes(""))
      throw Error("第 " + (i + 1) + " 组缺少级数，请检查分隔符。");
    return {
      line: g.line,
      bar: g.bar,
      items: parts.flatMap((token) => {
        const items = /^[1-7]+$/.test(token) ? [...token] : [token];
        return items.map((raw) => {
          if (++count > 2048)
            throw Error("一次最多查看 2048 个和弦，请分段输入。");
          return parseChord(raw, sourceKey, count);
        });
      }),
    };
  });
}
export function practice(diagram, lookup, favorite) {
  bassDrill(document.querySelector("#bassDrill"), diagram);
  const form = document.querySelector("#practiceForm"),
    key = form.elements.tonality;
  const grid = document.querySelector("#practiceGrid"),
    status = document.querySelector("#practiceStatus");
  const reset = document.querySelector("#restore");
  key.innerHTML = keyOptions;
  let groups = [],
    sourceKey = 0;
  const analyze = document.createElement("button");
  analyze.textContent = "分析声部";
  analyze.dataset.page = "arrange";
  status.after(analyze);
  function render() {
    const k = key.selectedIndex,
      tonic = keyTonics[k];
    grid.replaceChildren();
    const modal = document.querySelector("#gripDialog");
    const select = modal.querySelector("select");
    const large = modal.querySelector("#largeShape");
    document.querySelector("#dismiss").onclick = () => modal.close();
    const chart = [];
    analyze.hidden = !groups.length;
    analyze.onclick = () =>
      document.dispatchEvent(
        new CustomEvent("analyzeChart", { detail: { chart, key: k } }),
      );
    let part, lastLine;
    for (const { line, bar, items } of groups) {
      if (lastLine !== line) {
        part = document.createElement("div");
        part.className = "practicePart";
        grid.append(part);
        lastLine = line;
      }
      for (const [j, item] of items.entries()) {
        const chord = convert(item, k, tonic);
        const { root, type, name, label, bassPc } = chord;
        const choices =
          bassPc != null
            ? bassGrips(chord)
            : selections(root, type).sort(
                (a, b) => a.level - b.level || a.pos - b.pos,
              );
        const btn = document.createElement("button");
        if (bar && j === 0) btn.className = "barline";
        part.append(btn);
        let index = 0;
        const entry = { item };
        chart.push(entry);
        if (!choices.length) {
          btn.disabled = true;
          btn.innerHTML =
            "<b>" +
            item.raw +
            " · " +
            label +
            "</b><br><span>此低音暂无可用指法</span>";
          continue;
        }
        function show() {
          entry.f = choices[index].f;
          const v = choices[index];
          btn.innerHTML =
            "<b>" +
            item.raw +
            " · " +
            label +
            "</b>" +
            (bassPc != null
              ? "<span>" + bassKind(root, type, bassPc) + "</span>"
              : "") +
            diagram(v, root, name, type, "compact") +
            "<span>" +
            fretLabel(diagramStart(v)) +
            "起 · " +
            levels[v.level] +
            "</span>";
        }
        btn.onclick = () => {
          const y = window.scrollY;
          modal.querySelector("h3").textContent = item.raw + " · " + label;
          select.innerHTML = choices
            .map(
              (v) =>
                "<option>" +
                fretLabel(v.pos) +
                " · " +
                levels[v.level] +
                " · " +
                (bassPc == null ? v.hint : bassKind(root, type, bassPc)) +
                "</option>",
            )
            .join("");
          select.selectedIndex = index;
          select.onchange = () => {
            index = select.selectedIndex;
            const v = choices[index];
            large.innerHTML =
              diagram(v, root, name, type, "normal", "practice-grip") +
              listenButton(v, "practice-grip") +
              (bassPc != null ? "<p>" + v.hint + "</p>" : "") +
              '<button class="findGrip">查和弦</button>';
            large.append(favorite(v, root, name, type));
            large.querySelector(".findGrip").onclick = () => {
              modal.close();
              lookup(k, chord);
            };
            show();
          };
          select.onchange();
          modal.onclose = () => {
            if (!document.querySelector("#practice").hidden)
              window.scrollTo(0, y);
          };
          modal.showModal();
        };
        show();
      }
    }
    reset.disabled = !groups.length;
  }
  render();
  function invalidate() {
    groups = [];
    render();
    status.textContent = "输入已修改，请点「预览」核对。";
  }
  form.elements.numbers.oninput = invalidate;
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      if (!groups.length) sourceKey = key.selectedIndex;
      groups = parseInput(form.elements.numbers.value, sourceKey);
      record("play");
      status.textContent =
        groups.length +
        " 组 · " +
        groups.flatMap((g) => g.items).length +
        " 个和弦。可逐个切换把位。";
    } catch (error) {
      groups = [];
      status.textContent = error.message;
    }
    render();
  };
  key.onchange = () => {
    if (groups.length) {
      render();
      status.textContent = "已保留级数和分组，各处按新调重新选取推荐指型。";
    }
  };
  reset.onclick = () => {
    render();
    status.textContent = "已还原所有推荐指型。";
  };
}
