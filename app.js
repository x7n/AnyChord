import { setupLanguage } from "./i18n.js";
import { study } from "./study.js";
import { selections } from "./shapes.js";
import {
  fretLabel,
  strings,
  types,
  pitches,
  flats,
  tones,
  spell,
  enumerate,
} from "./music.js";
const $ = (s) => document.querySelector(s);
const icon = (d) =>
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
  d +
  '"/></svg>';
const heart = icon("M12 21C-9 8 6 -2 12 6C18 -2 33 8 12 21Z");
$("#saved").insertAdjacentHTML("afterbegin", heart);
$("#help").insertAdjacentHTML(
  "afterbegin",
  icon("M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"),
);
const levels = ["全部", "入门", "进阶", "高级"];
const order =
  "major m 7 maj7 m7 sus2 sus4 dim aug 5 6 m6 dim7 m7b5 mMaj7 add9 madd9 7sus4 9 maj9 m9".split(
    " ",
  );
const label = (t) => (t === "major" ? "大三" : t === "m" ? "小三 m" : t);
const title = (n, t) => n + (t === "major" ? "" : t);
let root = 0,
  type = "major",
  name = "C",
  flat = false,
  level = 0,
  scale = [],
  expanded = false,
  all = false,
  inversion = "",
  picks = [],
  results = [];
const favorites = JSON.parse(localStorage.getItem("anychord-v1") || "{}");
const major = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const minor = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "G♯", "A", "B♭", "B"];
$("#key").innerHTML = [major, minor]
  .map((list, i) =>
    list
      .map((n) => "<option>" + n + (i ? " 自然小调" : " 大调") + "</option>")
      .join(""),
  )
  .join("");
function keyChange() {
  const k = $("#key").selectedIndex,
    r = k % 12,
    m = k >= 12,
    n = (m ? minor : major)[r];
  scale = (m ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((x, i) => [
    (r + x) % 12,
    spell(n, i + 1, r + x),
    ["major", "m", "m", "major", "major", "m", "dim"][(i + (m ? 5 : 0)) % 7],
  ]);
  flat = scale.some((a) => a[1].includes("♭"));
  choose(...scale[0]);
}
function buttons(id, items, active, fn) {
  const el = $(id);
  el.innerHTML = items
    .map(
      (s, i) =>
        '<button aria-pressed="' + (i === active) + '">' + s + "</button>",
    )
    .join("");
  Array.from(el.children).forEach((b, i) => (b.onclick = () => fn(i)));
}
function choose(r, n, t, bass = "") {
  inversion = bass;
  root = r;
  name = n;
  type = t;
  level = 0;
  picks = selections(r, t);
  const byShape = new Map(picks.map((v) => [v.f.join(), v]));
  results = enumerate(r, t).map((v) => {
    const pick = byShape.get(v.f.join());
    return pick ? { ...pick, score: v.score } : v;
  });
  results.push(...picks.filter((v) => v.omitted));
  results.sort((a, b) => a.level - b.level || (a.score ?? 0) - (b.score ?? 0));
  controls();
  render();
}
function controls() {
  buttons(
    "#degrees",
    scale.map(([, n, t]) => title(n, t)),
    scale.findIndex(([r, , t]) => r === root && type === t),
    (i) => choose(...scale[i]),
  );
  const names = flat ? flats : pitches;
  buttons("#roots", names, root, (i) => choose(i, names[i], type));
  $("#acc").innerHTML = flat ? "<em>♯</em> / ♭" : "♯ / <em>♭</em>";
  const list = expanded ? order : order.slice(0, 9);
  if (!list.includes(type)) list.push(type);
  buttons(
    "#types",
    [...list.map(label), expanded ? "收起 ⌃" : "更多 ⌄"],
    list.indexOf(type),
    (i) => {
      if (i === list.length) {
        expanded = !expanded;
        controls();
      } else choose(root, name, list[i]);
    },
  );
}
$("#acc").onclick = () => {
  flat = !flat;
  choose(root, (flat ? flats : pitches)[root], type);
};
$("#key").onchange = keyChange;
$("#sort").onchange = render;
function diagram(v, r, n, t, mode = "normal") {
  const compact = mode === "compact",
    quiz = mode === "quiz";
  const { f, notes, bar, fingers, pos } = v,
    map = tones(r, n, t);
  const start = Math.max(...f) <= 4 ? 1 : pos;
  const x = (i) => 36 + 30 * i,
    y = (a) => 44 + (a - start) * 32;
  let s =
    '<svg class="diagram" viewBox="' +
    (compact ? "20 0 182 162" : "0 0 222 190") +
    '" role="img" aria-label="' +
    (quiz ? "猜和弦" : title(n, t)) +
    " 六弦至一弦 " +
    f.map(fretLabel).join(" ") +
    '">';
  const txt = (x, y, str, color = "#45544e", size = 14) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    color +
    '" font-size="' +
    size +
    '" text-anchor="middle" font-weight="600">' +
    str +
    "</text>";
  if (!compact)
    s +=
      '<text class="position" x="11" y="28" writing-mode="vertical-rl" fill="#52615b" font-size="15" font-weight="600">' +
      fretLabel(start) +
      "</text>";
  for (let i = 0; i <= 4; i++)
    s +=
      '<path d="M36 ' +
      (28 + i * 32) +
      'h150" stroke="#77827d" stroke-width="' +
      (!i && start === 1 ? 4 : 1.1) +
      '"/>';
  f.forEach((a, i) => {
    s +=
      '<path d="M' +
      x(i) +
      ' 28v128" stroke="#61716b" stroke-width="' +
      (1.8 - i * 0.16) +
      '"/>';
    if (a <= 0) s += txt(x(i), 17, a ? "×" : "○", "#52615b", 17);
    if (a >= 0 && !compact && !quiz)
      s += txt(
        x(i),
        181,
        map[notes[i]],
        notes[i] === r ? "#d65924" : "#41534c",
        13,
      );
  });
  if (bar)
    s +=
      '<path d="M' +
      x(bar.i) +
      " " +
      y(bar.fret) +
      "H" +
      x(bar.j) +
      '" stroke="#245d50" stroke-width="24" stroke-linecap="round"/>';
  f.forEach((a, i) => {
    if (a > 0)
      s +=
        '<circle cx="' +
        x(i) +
        '" cy="' +
        y(a) +
        '" r="12" fill="' +
        (!quiz && notes[i] === r ? "#e76a35" : "#245d50") +
        '"/>' +
        txt(
          x(i),
          y(a) + (compact ? 7 : 5),
          fingers[i],
          "white",
          compact ? 21 : 14,
        );
  });
  return s + "</svg>";
}
function card(v, r, n, t, saved = false) {
  const key = [r, n, t, ...v.f].join("_");
  return (
    '<section class="card" data-pos="' +
    v.pos +
    '"><div><span class="tag l' +
    v.level +
    '">' +
    levels[v.level + 1] +
    "</span><span>" +
    (saved ? title(n, t) : fretLabel(v.pos)) +
    '</span><button aria-label="收藏指法" aria-pressed="' +
    !!favorites[key] +
    '" data-key="' +
    key +
    '">' +
    heart +
    '</button></div><button class="zoom" data-id="' +
    key +
    '">' +
    diagram(v, r, n, t) +
    "</button>" +
    (v.hint ? '<p class="hint">' + v.hint + "</p>" : "") +
    "</section>"
  );
}
function render() {
  $("h2").textContent = title(name, type) + (inversion ? "/" + inversion : "");
  const map = tones(root, name, type);
  $("#tones").textContent =
    types[type][0] +
    "　" +
    types[type]
      .slice(2)
      .map((a) => map[(root + a) % 12])
      .join(" · ");
  const views = [
    picks[0].hint.startsWith("备选") ? "备选" : "常用",
    "全部指法",
  ];
  if (inversion) views.push("转位");
  buttons("#views", views, inversion ? 2 : Number(all), (i) => {
    if (i === 2) return;
    inversion = "";
    all = Boolean(i);
    level = 0;
    render();
  });
  $("#levels").hidden = !all || !!inversion;
  buttons("#levels", levels, level, (i) => {
    level = i;
    render();
  });
  const list = inversion
    ? results.filter((v) => {
        const low = Math.min(
          ...v.f.map((x, i) => (x < 0 ? Infinity : strings[i] + x)),
        );
        return map[low % 12] === inversion && (!v.f.includes(0) || v.pos <= 4);
      })
    : (all ? results : picks).filter((v) => !level || v.level === level - 1);
  if (!$("#sort").selectedIndex && !all) list.sort((a, b) => a.level - b.level);
  if ($("#sort").selectedIndex)
    list.sort((a, b) => a.pos - b.pos || a.score - b.score);
  $("small").textContent = list.length + " 种指法";
  $("#grid").innerHTML =
    list.map((v) => card(v, root, name, type)).join("") ||
    "<p>该难度暂无指法，请切换到「全部」。</p>";
}
const dialog = $("dialog");
function show(html) {
  $("article").innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
const guide =
  "<p>从左到右为第 6 弦至第 1 弦，由粗到细。× 表示不弹，○ 表示空弦，左侧中文标记图中第一格的品位。</p><p>数字 1 至 4 分别代表食指、中指、无名指和小指。连线表示横按，橙色音名表示根音。点击指法图可放大。</p>";
$("#help").onclick = () =>
  show(
    "<h3>如何选指型</h3><p>常用页按开放指型、可移动横按和紧凑配音精选不同把位。备选为按音程构造的可移动指型，未核实常用程度。排序不代表使用频率。部分七、九和弦省略五音，图下标明实际发声的音。</p><h3>读图指南</h3>" +
      guide +
      "<h3>指法范围</h3><p>调性提供七个顺阶三和弦快捷键，根音和类型可自由选择。标准调弦，空弦至 十五品，按弦跨度最多四格，最多四指和一次横按。除标注省五音的精选指型外，保留全部和弦音，至少三弦发声（强力和弦可两弦），四弦及以上允许跳过一根内弦。</p><p>每种品位组合提供一种建议指法。难度按跨度、跳弦、把位与用指估算，实际可弹性因手型而异。</p>",
  );
function saved() {
  show(
    '<h3>我的收藏</h3><div class="collection">' +
      (Object.values(favorites)
        .map((args) => card(...args, true))
        .join("") || "<p>点击指法右上角的爱心即可收藏到此浏览器。</p>") +
      "</div>",
  );
}
$("#saved").onclick = saved;
$("#close").onclick = () => dialog.close();
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-key],[data-id]");
  if (!b) return;
  const key = b.dataset.key || b.dataset.id;
  const args = favorites[key] || [
    results.find((v) => [root, name, type, ...v.f].join("_") === key),
    root,
    name,
    type,
  ];
  if (b.dataset.id) {
    const [v, r, n, t] = args;
    show(
      "<h3>" +
        title(n, t) +
        " · " +
        types[t][0] +
        "</h3>" +
        diagram(v, r, n, t) +
        (v.hint ? '<p class="hint">' + v.hint + "</p>" : "") +
        guide,
    );
  } else {
    if (favorites[key]) delete favorites[key];
    else favorites[key] = args;
    localStorage.setItem("anychord-v1", JSON.stringify(favorites));
    document
      .querySelectorAll('[data-key="' + key + '"]')
      .forEach((el) => el.setAttribute("aria-pressed", !!favorites[key]));
    if (dialog.open) saved();
  }
});
keyChange();

study({
  buttons,
  diagram,
  major,
  minor,
  lookup(key, chord) {
    $("#key").selectedIndex = key;
    keyChange();
    all = false;
    choose(
      chord.root,
      chord.name,
      chord.type,
      chord.bass === chord.name ? "" : chord.bass,
    );
  },
});
setupLanguage();
