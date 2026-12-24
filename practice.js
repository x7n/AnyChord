import { types, spell, fretLabel } from "./music.js";
import { selections } from "./shapes.js";

const aliases = {
  "m7♭5": "m7b5",
  大: "major",
  大三: "major",
  M: "major",
  小: "m",
  小三: "m",
  减: "dim",
  增: "aug",
  属七: "7",
  大七: "maj7",
  小七: "m7",
  半减七: "m7b5",
  减七: "dim7",
  "(7)": "7",
};
export function parseInput(input) {
  const source = input.normalize("NFKC").replace(/[—–−]/g, "-").trim();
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
          const match = /^([1-7])(.*)$/.exec(raw);
          if (!match)
            throw Error("第 " + count + " 项「" + raw + "」请用 1 到 7 开头。");
          const suffix = match[2];
          const type = Object.hasOwn(aliases, suffix)
            ? aliases[suffix]
            : suffix;
          if (suffix && (!Object.hasOwn(types, type) || /^\d/.test(suffix)))
            throw Error(
              "第 " +
                count +
                " 项「" +
                raw +
                "」性质不清。请把和弦分开，属七写成 5属七 或 5(7)，纯数字只作连写。",
            );
          return { raw, degree: +match[1], type };
        });
      }),
    };
  });
}
export function convert(item, key, tonic) {
  const minor = key >= 12,
    i = item.degree - 1;
  const root =
    (key + (minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11])[i]) % 12;
  const type =
    item.type ||
    ["major", "m", "m", "major", "major", "m", "dim"][
      (i + (minor ? 5 : 0)) % 7
    ];
  const name = spell(tonic, i + 1, root);
  return { root, type, name, label: name + (type === "major" ? "" : type) };
}

export function practice(diagram, major, minor) {
  const form = document.querySelector("#practiceForm"),
    key = form.elements.tonality;
  const grid = document.querySelector("#practiceGrid"),
    status = document.querySelector("#practiceStatus");
  const reset = document.querySelector("#restore");
  key.innerHTML = [major, minor]
    .flatMap((names, i) =>
      names.map(
        (n) => "<option>" + n + (i ? " 自然小调" : " 大调") + "</option>",
      ),
    )
    .join("");
  let groups = [];
  const levels = ["入门", "进阶", "高级"];
  function render() {
    const k = key.selectedIndex,
      tonic = (k >= 12 ? minor : major)[k % 12];
    grid.replaceChildren();
    const modal = document.querySelector("#gripDialog");
    const select = modal.querySelector("select");
    const large = modal.querySelector("#largeShape");
    document.querySelector("#dismiss").onclick = () => modal.close();
    let part, lastLine;
    for (const { line, bar, items } of groups) {
      if (lastLine !== line) {
        part = document.createElement("div");
        part.className = "practicePart";
        grid.append(part);
        lastLine = line;
      }
      for (const [j, item] of items.entries()) {
        const { root, type, name, label } = convert(item, k, tonic);
        const choices = selections(root, type).sort(
          (a, b) => a.level - b.level || a.pos - b.pos,
        );
        const btn = document.createElement("button");
        if (bar && j === 0) btn.className = "barline";
        part.append(btn);
        let index = 0;
        function show() {
          const v = choices[index];
          btn.innerHTML =
            "<b>" +
            item.raw +
            " · " +
            label +
            "</b>" +
            diagram(v, root, name, type, "compact") +
            "<span>" +
            fretLabel(Math.max(...v.f) <= 4 ? 1 : v.pos) +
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
                v.hint +
                "</option>",
            )
            .join("");
          select.selectedIndex = index;
          select.onchange = () => {
            index = select.selectedIndex;
            large.innerHTML = diagram(choices[index], root, name, type);
            show();
          };
          select.onchange();
          modal.onclose = () => window.scrollTo(0, y);
          modal.showModal();
        };
        show();
      }
    }
    reset.disabled = !groups.length;
  }
  function invalidate() {
    groups = [];
    render();
    status.textContent = "输入已修改，请点「预览」核对。";
  }
  form.elements.numbers.oninput = invalidate;
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      groups = parseInput(form.elements.numbers.value);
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
