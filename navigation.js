import { setupQuest } from "./quest.js";
import { course, readCourse } from "./course.js";
import { activities, historyRows } from "./activity.js";

import { earModes, earHistory, earTitle, earTraining } from "./ear.js";

const $ = (s) => document.querySelector(s);
const pages = {
  arrange: ["和弦色彩与编配", "M4 18V6m5 15V3m5 15V6m5 10V8"],
  quest: ["听力闯关", "M5 21V3l14 4-14 5"],
  reading: ["识谱课堂", "M3 6h18M3 10h18M3 14h18M3 18h18"],
  rhythm: ["节奏训练", "M2 13h5l3-9 4 16 3-7h5"],
  strum: ["扫弦训练", "M7 3v18l-4-4m14 4V3l4 4"],
  picking: ["分解和弦", "M4 18h3m2-5h3m2-5h3m2-4h3"],

  lab: [
    "色彩实验室",
    "M12 3a9 9 0 1 0 0 18c4 0-1-6 4-6s7-12-4-12M7 10h1m3-3h1m4 3h1",
  ],
  changes: ["和弦转换", "M3 7h18l-4-4M21 17H3l4 4"],
  metro: ["节拍器", "M9 3h6l5 18H4ZM12 16l8-11"],
  home: ["首页", "M3 10 12 3l9 7v11h-6v-7H9v7H3Z"],
  learn: ["学习", "M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"],
  chords: ["和弦", "M4 3v18m5-18v18m6-18v18m5-18v18M4 6h16M4 12h16M4 18h16"],
  notes: ["练习", "M5 18l4-4 3 3 7-8M4 3h16v18H4z"],
  play: [
    "弹唱",
    "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0m11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  ],
  profile: [
    "个人中心",
    "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 6 0 0 1 16 0v2Z",
  ],
  progress: ["和弦走向", "M4 5h15l-3-3m3 3-3 3M20 18H5l3 3m-3-3 3-3"],
  name: ["看图猜和弦", "M8 9a4 4 0 1 1 6 3.5l-2 1V16m0 3v.5"],
  shape: [
    "看和弦名选指法",
    "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  ],
};
for (const id of earModes)
  pages[id] = [
    earTitle(id),
    "M3 15v-4a9 9 0 0 1 18 0v4M3 12h4v8H5a2 2 0 0 1-2-2zM21 12h-4v8h2a2 2 0 0 0 2-2z",
  ];
const panels = {
  arrange: "arrange",
  quest: "quest",
  ...Object.fromEntries(earModes.map((id) => [id, "listening"])),
  reading: "reading",
  rhythm: "rhythm",
  strum: "strum",
  picking: "picking",
  lab: "lab",
  changes: "changes",
  metro: "metro",
  home: "home",
  learn: "lesson",
  chords: "lookup",
  progress: "progress",
  notes: "memory",
  name: "memory",
  shape: "memory",
  play: "practice",
  profile: "profile",
};
const labels = {
  learn: "乐理课堂",
  chords: "查和弦",
  notes: "指板认音",
  play: "级数谱练习",
};
const group = (id) =>
  id === "quest" || earModes.includes(id)
    ? "ear"
    : ["reading","arrange"].includes(id)
      ? "learn"
      : ["lab", "progress"].includes(id)
        ? "chords"
        : [
              "shape",
              "name",
              "changes",
              "metro",
              "rhythm",
              "strum",
              "picking",
            ].includes(id)
          ? "notes"
          : id;
const icon = (id) =>
  '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  pages[id][1] +
  '"/></svg>';
function button(id, primary = false) {
  return (
    '<button data-page="' +
    id +
    '">' +
    icon(id) +
    "<span>" +
    (primary && id === "ear"
      ? "听力"
      : primary
        ? pages[id][0]
        : labels[id] || pages[id][0]) +
    "</span></button>"
  );
}
function dashboard(id, favorites) {
  const state = readCourse();
  const unit = course[state.id],
    count = state.done?.length || 0;
  const current = $("#" + id);
  const resume = current.querySelector(".continue");
  resume.innerHTML =
    "<span>" +
    (unit ? "继续学习" : "开始学习") +
    "</span><b>" +
    (unit ? unit.title : course[0].title) +
    "</b><span>" +
    count +
    " / " +
    course.length +
    " →</span>";
  const rows = historyRows()
    .concat(earHistory())
    .sort((a, b) => b.at - a.at);
  const list = current.querySelector(".activity");
  list.replaceChildren();
  if (!rows.length)
    list.innerHTML =
      '<p class="empty">完成一次答题或预览级数谱后，记录会出现在这里。</p>';
  for (const row of rows) {
    const b = document.createElement("button");
    b.dataset.page = row.id;
    const d = new Date(row.at);
    const date = [d.getFullYear(), d.getMonth() + 1, d.getDate()]
      .map((t) => String(t).padStart(2, "0"))
      .join("-");
    b.innerHTML =
      icon(row.id) +
      "<span>" +
      (labels[row.id] || pages[row.id][0]) +
      "</span><small>" +
      date +
      "</small><b></b>";
    b.lastChild.textContent =
      row.id === "changes"
        ? Math.floor(row.ms / 1000) + " s"
        : row.id === "play"
          ? String(row.total)
          : row.correct + " / " + row.total;
    list.append(b);
  }
  if (id === "profile") $("#profileCards").innerHTML = favorites();
}
function focusTarget(target) {
  if (target.tabIndex < 0) target.tabIndex = -1;
  target.focus({ preventScroll: true });
}
export function jump(target) {
  focusTarget(target);
  target.scrollIntoView({ block: "start" });
}
export function navigation(activate, favorites, lesson) {
  earTraining();
  setupQuest();
  $("#earModes").innerHTML = ["quest", ...earModes].map((id) => button(id)).join("");
  $("#primary").innerHTML = ["home", "learn", "chords", "notes", "ear", "play"]
    .map((id) => button(id, true))
    .join("");
  $("#account").innerHTML = button("profile", true);
  $("#quick").innerHTML = [
    "chords",
    "progress",
    "notes",
    "name",
    "shape",
    "lab",
    "changes",
    "metro",
    "quest",
    "ear",
    "play",
  ]
    .map((id) => button(id, id === "ear"))
    .join("");
  $("#chordMenu").insertAdjacentHTML(
    "afterbegin",
    button("chords") + button("progress") + button("lab"),
  );
  $("#modes").innerHTML = [
    ...activities.slice(0, 3),
    "changes",
    "metro",
    "rhythm",
    "strum",
    "picking",
  ]
    .map((id) => button(id))
    .join("");
  $('[data-menu="learn"]').insertAdjacentHTML("beforeend", button("reading"));
  document.querySelector('[data-menu="learn"]').insertAdjacentHTML("beforeend",button("arrange"));
  let current;
  const route = () => location.hash.slice(2);
  function render(id) {
    document.dispatchEvent(new Event("toolExit"));
    document.querySelectorAll("dialog[open]").forEach((d) => d.close());
    current = id;
    for (const panel of new Set(Object.values(panels)))
      $("#" + panel).hidden = panel !== panels[id];
    for (const menu of document.querySelectorAll("[data-menu]"))
      menu.hidden = menu.dataset.menu !== group(id);
    if (id === "profile" || id === "home") dashboard(id, favorites);
    for (const b of document.querySelectorAll("[data-page]")) {
      const active = b.closest("#primary")
        ? group(id) === b.dataset.page
        : id === b.dataset.page;
      if (active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    }
    $("#returnPage").hidden = !history.state?.cross;
    activate(panels[id] === "memory", activities.indexOf(id));
    $("#" + panels[id]).dispatchEvent(
      new CustomEvent("toolEnter", { detail: id }),
    );
  }
  function positionPage(y) {
    queueMicrotask(() => {
      window.scrollTo(0, y);
      const target = document.activeElement;
      if (!target.matches(":focus-visible")) return;
      if (target.closest("aside")) {
        target.scrollIntoView({ block: "nearest" });
        return;
      }
      if (target.id !== panels[current]) return;
      const nav = $("#primary");
      const bottom =
        getComputedStyle(nav).position === "fixed"
          ? nav.getBoundingClientRect().top
          : innerHeight;
      const rect = target.getBoundingClientRect();
      if (rect.top >= bottom || rect.bottom <= 0)
        target.scrollIntoView({ block: "nearest" });
    });
  }
  function go(id, cross = false) {
    if (current !== id) {
      history.replaceState({ ...history.state, y: scrollY }, "");
      history.pushState({ cross }, "", "#/" + id);
      render(id);
    }
  }
  history.scrollRestoration = "manual";
  window.addEventListener("popstate", () => {
    render(Object.hasOwn(panels, route()) ? route() : "home");
    focusTarget($("#" + panels[current]));
    positionPage(history.state?.y || 0);
  });
  $("#returnPage").onclick = () => history.back();
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-page],[data-jump],.continue");
    if (!b) return;
    if (b.matches(".continue")) {
      go("learn", true);
      const latest = readCourse();
      lesson(course[latest?.id]?.id ?? 0);
      return;
    }
    if (b.dataset.jump) {
      if (["reading","arrange"].includes(current)) go("learn");
      jump($("#" + b.dataset.jump));
      return;
    }
    const id =
      ["notes", "ear"].includes(b.dataset.page) &&
      b.closest("#primary") &&
      group(current) === b.dataset.page
        ? current
        : b.dataset.page;
    const dashboardLink = !!b.closest("#home,#profile");
    go(id, dashboardLink);
    if (dashboardLink) focusTarget($("#" + panels[id]));
    positionPage(0);
  });
  render(Object.hasOwn(panels, route()) ? route() : "home");
  return (id) => go(id, true);
}
