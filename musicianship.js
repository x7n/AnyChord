import { unlock, silence, click } from "./sound.js";

import { strings as tuning, pitches } from "./music.js";
const strings = [...tuning].reverse().map((note) => pitches[note % 12]);
const tab = [
  [1, 0],
  [2, 3],
  [3, 2],
  [4, 0],
  [5, 2],
  [6, 3],
];
const row = (s, cells) => `<div><b>${s} · ${strings[s - 1]}</b>${cells}</div>`;
function reading(panel) {
  panel.innerHTML = `<h1>识谱课堂</h1><section><h2>六线谱与指板</h2>
<p>上方是最细的第 1 弦。数字是品位，0 为空弦。同列数字一起弹。点选谱上的数字，查看标准调弦下的位置。</p>
<h3>六线谱</h3><div class="tabSheet">${tab.map(([s, f], i) => row(s, `<button style="grid-column:${2 + i}" aria-label="TAB ${s} · ${strings[i]} / ${f}">${f}</button>`)).join("")}</div>
<h3>对应位置</h3><div class="miniBoard" aria-hidden="true">${strings.map((_, i) => row(i + 1, [0, 1, 2, 3].map((f) => `<span>${f}</span>`).join(""))).join("")}</div>
<p aria-live="polite"><span>弦号</span> <b></b> · <span>品位</span> <b></b></p></section>
<section><h2>简谱与级数谱</h2><p>以 C 大调为例，简谱 3 是单音 E，0 是休止。数字上、下的点分别升、降八度。级数谱 3 指第三级和弦 Em，5 指 G。</p><h2>节奏时值</h2><p>四四拍每小节四拍。全音符占四拍，二分占两拍，四分占一拍，八分占半拍，十六分占四分之一拍。附点增加原时值的一半。</p><h2>演奏符号</h2><p>数字间的 h 表示击弦，p 表示勾弦，/ 表示上滑。× 表示制音打击，↓ 和 ↑ 表示下扫和上扫。</p></section>
<section><h2>识谱自测</h2></section>`;
  const buttons = panel.querySelectorAll(".tabSheet button");
  const [string, fret] = panel.querySelectorAll("p b");
  buttons.forEach((button, i) => {
    button.onclick = () => {
      const [s, f] = tab[i];
      buttons.forEach((b) => b.setAttribute("aria-pressed", b === button));
      panel
        .querySelectorAll(".miniBoard span")
        .forEach((cell, j) =>
          cell.classList.toggle("marked", j === (s - 1) * 4 + f),
        );
      string.textContent = s + " · " + strings[i];
      fret.textContent = f;
    };
  });
  buttons[0].onclick();
  for (const [prompt, answers, key] of [
    ["六线谱的 0？", ["空弦音", "休止符"], 0],
    ["C 大调级数谱的 3？", ["E", "Em"], 1],
    ["附点四分音符占几拍（四四拍）？", ["1.5", "2"], 0],
    ["两品之间的 h？", ["勾弦", "击弦"], 1],
  ]) {
    const q = document.createElement("div");
    q.innerHTML = `<h3>${prompt}</h3>${answers.map((a) => `<button>${a}</button>`).join(" ")} <output></output>`;
    const options = q.querySelectorAll("button");
    options.forEach(
      (button, i) =>
        (button.onclick = () => {
          options.forEach((b) => b.setAttribute("aria-pressed", b === button));
          q.querySelector("output").textContent =
            i === key ? "答对了" : "再试一次";
        }),
    );
    panel.lastElementChild.append(q);
  }
}

const patterns = {
  rhythm: [
    [
      "强弱拍",
      "四四拍按强、弱、次强、弱点按。第一拍的点击音较高。",
      ["强拍", "—", "弱拍", "—", "次强拍", "—", "弱拍", "—"],
    ],
    [
      "切分",
      "第一拍前、后半拍各点一次，延续过第二拍的前半拍，在第二拍后半拍再点一次。第三、四拍重复。",
      ["拍击", "拍击", "—", "拍击", "拍击", "拍击", "—", "拍击"],
    ],
    [
      "附点",
      "附点四分接八分，长短比为三比一。横线表示延续，不再点按。",
      ["拍击", "—", "—", "拍击", "拍击", "—", "—", "拍击"],
    ],
  ],
  strum: [
    [
      "扫弦训练",
      "↓ 从粗弦扫向细弦，↑ 反向。括号为空扫，保持摆动但不触弦。×↓ 轻贴弦闷扫，■ 用掌缘切断余音。",
      ["↓", "↑", "×↓", "(↑)", "↓", "■", "(↓)", "↑"],
    ],
  ],
  picking: [
    [
      "分解和弦",
      "固定一个舒服的和弦。字母后是弦号。拇指 p 拨低音，食指 i、中指 m、无名指 a 分别拨 3、2、1 弦。每半拍一次。",
      ["p6", "i3", "m2", "a1", "p5", "a1", "m2", "i3"],
    ],
  ],
};
export function targets(actions, beat) {
  return Array.from({ length: 16 }, (_, i) => i)
    .filter((i) => !/^([—(])/.test(actions[i % 8]))
    .map((i) => (i * beat) / 2);
}
export function matchTap(times, time, window) {
  return times.findIndex((t) => Math.abs(t - time) <= window);
}
function trainer(panel, choices) {
  const title = { rhythm: "节奏训练", strum: "扫弦训练", picking: "分解和弦" }[
    panel.id
  ];
  panel.innerHTML = `<h1>${title}</h1><section>
<div class="variants">${choices.length > 1 ? choices.map(([name]) => `<button>${name}</button>`).join(" ") : ""}</div>
<p></p><div class="pattern"></div>
<p>预备四拍，再练两小节。点按橙色标记的动作（含切音），或跟随提示自行弹奏。只计点按时间，不检测弹奏。</p>
<label for="${panel.id}-tempo">BPM <output>80</output><input id="${panel.id}-tempo" type="range" min="40" max="160" value="80"></label>
<div class="runRow"><button>开始跟拍</button><button disabled>跟拍点按</button></div>
<div class="drill"><div><span class="count"></span><span class="terminal" aria-live="polite" aria-atomic="true"></span></div><div role="status"></div>
<span>点按命中</span> <b></b> · <span>多余点按</span> <b></b></div></section>`;
  const find = (s) => panel.querySelector(s);
  const variants = panel.querySelectorAll(".variants button");
  const grid = find(".pattern"),
    bpm = find("input"),
    count = find(".count"),
    terminal = find(".terminal"),
    feedback = find("[role=status]");
  const [score, extra] = panel.querySelectorAll(".drill b");
  const [toggle, pad] = panel.querySelectorAll(".runRow button");
  let lastFeedback,
    actions,
    frame,
    running = false,
    hit,
    extras,
    total,
    remaining,
    beat,
    start,
    ctx,
    tolerance;
  function update() {
    score.textContent = hit + " / " + total;
    extra.textContent = extras;
  }
  function reset() {
    pad.disabled = true;
    pad.removeAttribute("aria-disabled");
    hit = extras = 0;
    total = targets(actions, 1).length;
    feedback.textContent = count.textContent = terminal.textContent = "";
    update();
  }
  function choose(i) {
    variants.forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    const [, hint, steps] = choices[i];
    actions = steps;
    find("p").textContent = hint;
    grid.innerHTML = steps
      .map(
        (action, j) =>
          `<div class="${targets(steps, 2).includes(j) ? "attack" : ""}"><small>${j % 2 ? "&" : 1 + j / 2}</small><strong>${action}</strong></div>`,
      )
      .join("");
    reset();
  }
  variants.forEach((b, i) => (b.onclick = () => choose(i)));
  choose(0);
  bpm.oninput = () => {
    find("output").textContent = bpm.value;
    reset();
  };
  function state(active) {
    running = active;
    toggle.textContent = active ? "结束跟拍" : "开始跟拍";
    bpm.disabled = active;
    variants.forEach((b) => (b.disabled = active));
  }
  function stop(message = "", finished = false) {
    pad.disabled = !finished;
    pad.setAttribute("aria-disabled", "true");
    if (!running) return;
    cancelAnimationFrame(frame);
    silence();
    state(false);
    grid.querySelector(".now")?.classList.remove("now");
    count.textContent = "";
    terminal.textContent = message;
    if (!message) feedback.textContent = "";
  }
  function reportMisses(elapsed) {
    // Keep expired targets available for delayed input events.
    for (const target of remaining) {
      if (target >= elapsed - tolerance) break;
      if (target - tolerance <= lastFeedback) continue;
      lastFeedback = target - tolerance;
      feedback.textContent = "漏拍";
    }
  }
  function tick() {
    const elapsed = ctx.currentTime - start;
    reportMisses(elapsed);
    if (elapsed >= 8 * beat) {
      stop("练习结束", true);
      return;
    }
    const index = Math.floor((elapsed * 2) / beat);
    const bar = index < 0 ? "预备拍" : "练习小节";
    const n =
      index < 0
        ? Math.max(1, 5 + Math.floor(index / 2))
        : 1 + Math.floor(index / 8);
    if (count.dataset.step !== String(index)) {
      count.dataset.step = index;
      count.innerHTML = `<span>${bar}</span> ${n}`;
      Array.from(grid.children).forEach((c, i) =>
        c.classList.toggle("now", index >= 0 && i === index % 8),
      );
    }
    frame = requestAnimationFrame(tick);
  }
  toggle.onclick = () => {
    if (running) {
      stop();
      return;
    }
    reset();
    state(true);
    delete count.dataset.step;
    beat = 60 / Number(bpm.value);
    tolerance = Math.min(0.14, beat * 0.23);
    lastFeedback = -1;
    remaining = targets(actions, beat);
    unlock(
      (audio) => {
        ctx = audio;
        start = ctx.currentTime + 0.08 + 4 * beat;
        for (let i = -4; i < 8; i++)
          click(start + i * beat, i % 4 === 0, i % 2 === 0 ? 1 : 0.65);
        pad.disabled = false;
        tick();
      },
      () => stop("声音不可用"),
    );
  };
  function tap(event) {
    if (pad.disabled) return;
    const delay = Math.max(0, performance.now() - event.timeStamp);
    const elapsed = ctx.currentTime - start;
    const time = elapsed - delay / 1000;
    if (time < -tolerance || time >= beat * 8) return;
    reportMisses(elapsed);
    const i = matchTap(remaining, time, tolerance);
    const latest = time >= lastFeedback;
    if (latest) lastFeedback = time;
    if (i < 0) {
      extras++;
      if (latest) feedback.textContent = "多余点按";
    } else {
      const ms = Math.round((time - remaining.splice(i, 1)[0]) * 1000);
      hit++;
      if (latest) feedback.innerHTML = `<span>${Math.abs(ms) <= 35 ? "合拍" : ms < 0 ? "偏早" : "偏晚"}</span> ${ms} ms`;
    }
    update();
  }
  pad.onpointerdown = (e) => {
    if (e.button === 0) tap(e);
  };
  pad.onclick = (e) => {
    if (!e.detail) tap(e);
  };
  pad.onkeydown = (e) => {
    if ([" ", "Enter"].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) tap(e);
    }
  };
  document.addEventListener("toolExit", () => stop());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  window.addEventListener("pagehide", () => stop());
}
export function musicianship() {
  reading(document.querySelector("#reading"));
  for (const [id, choices] of Object.entries(patterns))
    trainer(document.getElementById(id), choices);
}
