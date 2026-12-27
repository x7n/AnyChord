import { strings, pitches, steps } from "./music.js";
import "./quest-board.css";

const note = midi => pitches[midi % 12] + (Math.floor(midi / 12) - 1);
const degrees = ["1","♯1","2","♯2","3","4","♯4","5","♯5","6","♯6","7"];
const degree = midi => degrees[midi % 12];
const pick = list => list[Math.floor(Math.random() * list.length)];
const neck = strings.flatMap((open, i) =>
  Array.from({length: 25}, (_, fret) => ({string: 6-i, fret, midi: open+fret})));
const intervals = [
  ["小二度","minor second"], ["大二度","major second"], ["小三度","minor third"],
  ["大三度","major third"], ["纯四度","perfect fourth"], ["三全音","tritone"],
  ["纯五度","perfect fifth"], ["小六度","minor sixth"], ["大六度","major sixth"],
  ["小七度","minor seventh"], ["大七度","major seventh"], ["纯八度","octave"],
];

function question(mode, level, rule, lo, hi, retry) {
  const range = neck.filter(p => p.fret >= lo && p.fret <= hi);
  const jump = mode === "interval" || mode === "octave";
  const distances = mode === "octave" ? [12] :
    [[4,5,7], [2,3,4,5,7,9], intervals.map((_,i) => i+1)][level-1];
  const available = new Set(range.map(p => p.midi));
  let anchor, midi;
  if (retry) {
    const [version, savedRule, first, last, target, s, f] = retry.split("|");
    anchor = range.find(p => p.string === +s && p.fret === +f);
    if (version !== "board1" || savedRule !== rule || +first !== lo || +last !== hi ||
        !available.has(+target) || (jump ? !anchor || !distances.includes(Math.abs(target-anchor.midi)) : +s !== 0))
      return null;
    midi = +target;
  } else if (jump) {
    const delta = pick(distances) * (level > 1 && Math.random() < .5 ? -1 : 1);
    anchor = pick(range.filter(p => available.has(p.midi + delta)));
    midi = anchor.midi + delta;
  } else {
    const scale = level === 1 ? [0,4,7] : steps(0);
    midi = pick([...available].filter(n => scale.includes(n % 12) &&
      (mode !== "all" || rule === "degree" || range.filter(p => p.midi === n).length > 1)));
  }
  const answers = range.filter(p => rule === "degree" ? p.midi % 12 === midi % 12 : p.midi === midi);
  const target = ["board1",rule,lo,hi,midi,anchor?.string ?? 0,anchor?.fret ?? 0].join("|");
  return {range, answers, anchor, midi, target};
}

export function mountBoard(root, ctx) {
  const {mode, level} = ctx;
  const t = (zh,en) => ctx.lang === "zh" ? zh : en;
  const free = mode === "explore", all = mode === "all", zone = mode === "zone";
  const jump = mode === "interval" || mode === "octave";
  const place = p => t(`${p.string} 弦 ${p.fret} 品`, `String ${p.string}, fret ${p.fret}`);
  const button = (action,label) => `<button type="button" data-action="${action}">${label}</button>`;
  const host = document.createElement("div");
  host.className = "qb";
  root.replaceChildren(host);
  let rule = jump || level === 3 ? "exact" : "degree";
  let lo = zone ? [0,5,9][level-1] : 0;
  let hi = zone ? lo+4 : free ? 24 : [5,12,24][level-1];
  let q, flipped = false, hinted, last, complete, started, round = 0;
  const tried = new Set(), found = new Set();
  const get = selector => host.querySelector(selector);
  const play = midi => { ctx.stop(); ctx.play([midi]); };
  const describe = midi => `${note(midi)} · ${t("级数","Degree")} ${degree(midi)}`;
  const targetName = () => rule === "degree" ? t("级数 ","Degree ") + degree(q.midi) + " · " + pitches[q.midi%12] : note(q.midi);

  function start(retry) {
    let restored;
    if (!free && typeof retry === "string") {
      const [,r,a,b] = retry.split("|");
      if ((r === "exact" || (!jump && r === "degree")) &&
          (zone ? Number.isInteger(+a) && +a >= 0 && +a <= 20 && +b === +a+4 : +a === lo && +b === hi))
        restored = question(mode,level,r,+a,+b,retry);
      if (restored) { rule = r; lo = +a; hi = +b; }
    }
    q = restored || question(mode,level,rule,lo,hi);
    tried.clear();
    found.clear();
    last = null;
    hinted = complete = false;
    round++;
    host.innerHTML = `
      <div class="qb-tools">
        <b>C ${t("大调","major")} · ${free ? t("自由试听","Explore") : t("第 "+round+" 题","Round "+round)}</b>
        ${free || jump ? "" : `<select aria-label="${t("匹配规则","Pitch rule")}" data-rule>
          <option value="degree">${t("级数 · 跨八度","Degree · any octave")}</option>
          <option value="exact">${t("精确音高","Exact pitch")}</option></select>`}
        ${zone ? `<select data-zone aria-label="${t("限定把位","Fret range")}">${Array.from({length:21},(_,i) =>
          `<option value="${i}">${t(i+"–"+(i+4)+" 品","Frets "+i+"–"+(i+4))}</option>`).join("")}</select>` : ""}
        ${button("flip",t("翻转弦序","Flip strings"))}
      </div>
      <div class="qb-prompt"></div>
      <div class="qb-tools">
        ${free ? "" : button("play",t("▶ 听目标音","▶ Play target")) +
          button("ref",jump ? t("听起点","Play start") : t("听主音 C4","Play C4")) +
          button("hint",t("提示","Hint"))}
        ${button("stop",t("停止","Stop"))}
      </div>
      <div class="qb-scroll"><div class="qb-neck"></div></div>
      <div class="qb-readout" role="status"></div>
      <div class="qb-tools">
        ${free ? "" : button("compare",t("再听所选音","Hear selection")) + button("next",t("下一题 →","Next →"))}
        ${button("finish",t("结束练习","Finish"))}
      </div>
      <div class="qb-guide">${t("标准调弦 · 0 为空弦。每品升一个半音。低音弦到相邻高音弦通常升 5 个半音，3 弦到 2 弦只升 4 个，向高音弦跨过这里要多走一品。",
        "Standard tuning · 0 is an open string. Each fret adds one semitone. Moving to the next higher string adds five semitones except G to B (3 to 2), which adds four. Add one fret when crossing that pair upwards.")}</div>`;
    if (get("[data-rule]")) get("[data-rule]").value = rule;
    if (zone) get("[data-zone]").value = lo;
    draw();
    update();
    if (q.anchor) center("start");
    started = Date.now();
    if (!free) play(q.midi);
  }

  function center(state) {
    const cell = get(`[data-state="${state}"]`);
    if (!cell) return;
    const scroll = get(".qb-scroll");
    const box = cell.getBoundingClientRect();
    scroll.scrollLeft += box.left - scroll.getBoundingClientRect().left +
      (box.width - scroll.clientWidth - 48) / 2;
  }

  function draw() {
    const board = get(".qb-neck");
    const frets = Array.from({length:hi-lo+1},(_,i) => lo+i);
    board.style.setProperty("--count",frets.length);
    board.innerHTML = `<span>${t("弦","Str.")}</span>` + frets.map(f => `<span>${f}${[12,24].includes(f) ? " ••" : [3,5,7,9,15,17,19,21].includes(f) ? " •" : ""}</span>`).join("") +
      Array.from({length:6},(_,i) => {
        const s = flipped ? 6-i : i+1;
        return `<span>${s} · ${pitches[strings[6-s]%12]}</span>` + frets.map(f =>
          `<button type="button" data-string="${s}" data-fret="${f}" style="--wire:${1+s*.38}px"><span></span></button>`).join("");
      }).join("");
  }

  function update() {
    const {anchor,answers,midi} = q;
    let prompt = free ? t("点按任意位置，试听并查看同名音。","Tap any position to hear it and see its other octaves.") :
      all ? t(`找齐所有位置 · ${found.size} / ${answers.length}`,`Find every match · ${found.size} / ${answers.length}`) :
      t("点亮一个匹配的位置","Light up one matching position");
    if (anchor) {
      const d = midi-anchor.midi;
      prompt = `◆ ${place(anchor)} · ${note(anchor.midi)} ${d>0?"↑":"↓"} ${t(...intervals[Math.abs(d)-1])}`;
      if (level < 3 || hinted || complete) prompt += t(`（${Math.abs(d)} 个半音）`,` (${Math.abs(d)} semitones)`);
    }
    if (!free && (level === 1 || hinted || complete)) prompt += " · " + targetName();
    get(".qb-prompt").textContent = prompt;
    if (jump && level === 3 && !hinted && !complete) {
      get(".qb-prompt").textContent += t(" · 精确音高"," · Exact pitch");
    }
    for (const cell of host.querySelectorAll("[data-string]")) {
      const p = neck[(6-cell.dataset.string)*25 + +cell.dataset.fret];
      const match = free ? last && p.midi%12 === last.midi%12 : answers.includes(p);
      const state = p === anchor ? "start" : found.has(p) || (match && (complete || free)) ? "hit" :
        tried.has(p) ? "miss" : match && hinted ? "hint" : "";
      const label = state || free || level === 1 ? (rule === "degree" && !free ? degree(p.midi) : note(p.midi)) :
        level === 2 && p.fret === 0 ? note(p.midi) : "";
      const marker = {hit:"✓",miss:"×",start:"◆",hint:"?"}[state] || "";
      cell.dataset.state = state;
      cell.classList.toggle("qb-last",p === last);
      cell.firstChild.textContent = marker + label;
      cell.setAttribute("aria-label",place(p) + " " + marker + label);
    }
    const status = get(".qb-readout");
    if (!free) {
      get('[data-action="compare"]').hidden = !last;
      get('[data-action="next"]').hidden = !complete;
      get('[data-action="hint"]').hidden = complete || hinted;
    }
    if (!last) {
      status.textContent = free ? t("自由试听不计分。","Explore freely without scoring.") :
        hinted ? t("点按带问号的位置。","Tap a position marked with a question mark.") :
        t("点按即试听，首答计分。可横向滑动看更多品位。","Tap to hear a note. First attempts count. Scroll sideways for more frets.");
      return;
    }
    const selected = place(last) + " · " + describe(last.midi);
    if (free) { status.textContent = selected; return; }
    if (complete || found.has(last)) {
      status.textContent = (complete ? t("完成！","Complete! ") : t("找到了！","Found! ")) + selected;
    } else {
      const diff = last.midi-midi;
      const offset = rule === "degree" ? diff - 12*Math.round(diff/12) : diff;
      const n = Math.abs(offset);
      const why = diff%12 === 0 ? t("同名，八度不同。","Same note name, different octave. ") : "";
      status.textContent = selected + " · " + why + t(
        `比目标 ${targetName()} ${offset>0?"高":"低"} ${n} 个半音，再试一次。`,
        `${n} semitone${n===1?"":"s"} too ${offset>0?"high":"low"} for ${targetName()}. Try again.`);
    }
  }

  host.onchange = ({target}) => {
    if (target.hasAttribute("data-rule")) rule = target.value;
    else { lo = +target.value; hi = lo+4; }
    start();
  };
  host.onclick = event => {
    const btn = event.target.closest("button");
    if (!btn) return;
    switch (btn.dataset.action) {
      case "flip": flipped = !flipped; draw(); update(); return;
      case "play": return play(q.midi);
      case "ref": return play(q.anchor?.midi ?? 60);
      case "compare": return play(last.midi);
      case "stop": return ctx.stop();
      case "finish": ctx.stop(); return ctx.finish();
      case "next": return start();
      case "hint":
        hinted = true;
        update();
        center("hint");
        return;
    }
    const p = neck[(6-btn.dataset.string)*25 + +btn.dataset.fret];
    play(p.midi);
    if (complete) return;
    last = p;
    if (!free) {
      const correct = q.answers.includes(p);
      const record = all ? !tried.has(p) : !tried.size;
      tried.add(p);
      if (correct) found.add(p);
      complete = all ? found.size === q.answers.length : correct;
      if (record) {
        const at = Date.now();
        ctx.record({mode,level,target:q.target,string:p.string,fret:p.fret,correct,hinted,ms:at-started,at});
      }
    }
    update();
  };
  start(ctx.retry?.target);
  return () => { ctx.stop(); host.remove(); };
}
