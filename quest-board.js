import {neckHTML,link,pluck} from "./quest-neck.js";
import { degrees } from "./memory.js";
import { intervals } from "./ear.js";
import { english } from "./i18n.js";
import { strings, pitches, pitchName, steps } from "./music.js";
import "./quest-board.css";

const degree = midi => degrees(midi)[0];
const pick = list => list[Math.floor(Math.random() * list.length)];
const neck = strings.flatMap((open, i) =>
  Array.from({length: 25}, (_, fret) => ({string: 6-i, fret, midi: open+fret})));

function question(mode, level, rule, lo, hi, retry) {
  const jump = mode === "interval" || mode === "octave";
  let savedMidi, string, fret;
  if (retry) {
    if (mode === "explore" || typeof retry.target !== "string") return null;
    const [,r,a,,m,s,f] = retry.target.split("|");
    if (r !== "exact" && (jump || r !== "degree")) return null;
    if (mode === "zone") {
      if (!Number.isInteger(+a) || +a < 0 || +a > 20) return null;
      lo = +a;
      hi = lo + 4;
    }
    rule = r;
    savedMidi = +m;
    string = +s;
    fret = +f;
  }
  const range = neck.filter(p => p.fret >= lo && p.fret <= hi);
  const distances = mode === "octave" ? [12] :
    [[4,5,7], [2,3,4,5,7,9], intervals.slice(1).map((_,i) => i+1)][level-1];
  const available = new Set(range.map(p => p.midi));
  let anchor, midi;
  if (jump) {
    if (retry) {
      anchor = range.find(p => p.string === string && p.fret === fret);
      midi = savedMidi;
      if (!anchor || !available.has(midi)) return null;
      const delta = midi - anchor.midi;
      if ((level === 1 && delta < 0) || !distances.includes(Math.abs(delta))) return null;
    } else {
      const delta = pick(distances) * (level > 1 && Math.random() < .5 ? -1 : 1);
      anchor = pick(range.filter(p => available.has(p.midi + delta)));
      midi = anchor.midi + delta;
    }
  } else {
    const scale = level === 1 ? [0,4,7] : steps(0);
    const candidates = [...available].filter(n => scale.includes(n % 12) &&
      (mode !== "all" || rule === "degree" || range.filter(p => p.midi === n).length > 1));
    midi = retry ? savedMidi : pick(candidates);
    if (!candidates.includes(midi)) return null;
  }
  const answers = range.filter(p => rule === "degree" ? p.midi % 12 === midi % 12 : p.midi === midi);
  const target = ["board1",rule,lo,hi,midi,anchor?.string ?? 0,anchor?.fret ?? 0].join("|");
  if (retry && retry.target !== target) return null;
  return {answers, anchor, midi, target, rule, lo, hi};
}

export function mountBoard(root, ctx) {
  const {mode, level, retry} = ctx;
  const t = (zh,en) => ctx.lang === "zh" ? zh : en;
  const free = mode === "explore", all = mode === "all", zone = mode === "zone";
  const jump = mode === "interval" || mode === "octave";
  const place = p => t(`${p.string} 弦 ${p.fret} 品`, `String ${p.string}, fret ${p.fret}`);
  const button = (action,label) => `<button type="button" data-action="${action}">${label}</button>`;
  const ruleNames = {
    degree: t("级数 · 跨八度","Degree · any octave"),
    exact: t("精确音高","Exact pitch"),
  };
  const host = document.createElement("div");
  host.className = "qb";
  root.replaceChildren(host);
  let rule = jump || level === 3 ? "exact" : "degree";
  let lo = zone ? [0,5,9][level-1] : 0;
  let hi = zone ? lo+4 : free ? 24 : [5,12,24][level-1];
  let q, missed, skipped, flipped = false, hinted, last, complete, started, round = 0;
  const tried = new Set(), found = new Set();
  const get = selector => host.querySelector(selector);
  const play = midi => { ctx.stop(); ctx.play([midi]); };
  const describe = midi => `${pitchName(midi)} · ${t("级数","Degree")} ${degree(midi)}`;
  const targetName = () => rule === "degree" ? t("级数 ","Degree ") + degree(q.midi) + " · " + pitches[q.midi%12] : pitchName(q.midi);

  function start() {
    q = question(mode,level,rule,lo,hi,retry);
    if (!q) {
      host.innerHTML = t("此题版本已失效。","Question version unavailable.") +
        button("finish",t("结束复习","End review"));
      return;
    }
    ({rule,lo,hi} = q);
    tried.clear();
    found.clear();
    last = null;
    missed = skipped = hinted = complete = false;
    round++;
    host.innerHTML = `
      <div class="qb-tools">
        <b>C ${t("大调","major")} · ${free ? t("自由试听","Explore") : t("第 "+round+" 题","Round "+round)}</b>
        ${retry && !jump ? ruleNames[rule] : ""}
        ${free || jump || retry ? "" : `<select aria-label="${t("匹配规则","Pitch rule")}" data-rule>
          <option value="degree">${ruleNames.degree}</option>
          <option value="exact">${ruleNames.exact}</option></select>`}
        ${zone && !retry ? `<select data-zone aria-label="${t("限定把位","Fret range")}">${Array.from({length:21},(_,i) =>
          `<option value="${i}">${t(i+"–"+(i+4)+" 品","Frets "+i+"–"+(i+4))}</option>`).join("")}</select>` : ""}
        ${button("flip",t("翻转弦序","Flip strings"))}
      </div>
      <div class="qb-prompt"></div>
      <div class="qb-tools">
        ${free ? "" : button("play",t("▶ 听目标音","▶ Play target")) +
          button("ref",jump ? t("听起点","Play start") : t("听主音 C4","Play C4")) +
          button("hint",t("提示","Hint")) + button("skip",t("揭晓并跳过","Reveal & skip"))}
        ${button("stop",t("停止","Stop"))}
      </div>
      <div class="qb-scroll"><div class="qb-neck"></div></div>
      <div class="qb-readout" role="status"></div>
      <div class="qb-tools">
        ${free ? "" : button("compare",t("再听所选音","Hear selection"))}
        ${free ? button("finish",t("退出探索","Exit explore")) : ""}
      </div>
      <div class="qb-guide">${t("标准调弦 · 0 为空弦。每品升一个半音。低音弦到相邻高音弦通常升 5 个半音，3 弦到 2 弦只升 4 个，向高音弦跨过这里要多走一品。",
        "Standard tuning · 0 is an open string. Each fret adds one semitone. Moving to the next higher string adds five semitones except G to B (3 to 2), which adds four. Add one fret when crossing that pair upwards.")}</div>`;
    if (get("[data-rule]")) get("[data-rule]").value = rule;
    if (zone && !retry) get("[data-zone]").value = lo;
    draw();
    update();
    if (q.anchor) center(get("[data-state=start]"));
    if(round>1)host.scrollIntoView({block:"center"});
    started = Date.now();
    if (!free) play(q.midi);
  }

  function center(cell) {
    if (!cell) return;
    const scroll = get(".qb-scroll");
    const box = cell.getBoundingClientRect();
    scroll.scrollLeft += box.left - scroll.getBoundingClientRect().left +
      (box.width - scroll.clientWidth - 48) / 2;
  }

  function draw() {
    const board = get(".qb-neck");
    board.innerHTML = neckHTML(lo,hi,flipped,(s,f)=>`<button type="button" data-string="${s}" data-fret="${f}"><span></span></button>`);
  }
  const remaining = () => q.answers.filter(p => !found.has(p));
  function connect(){
    if (!last && !skipped) return;
    const from = q.anchor || found.values().next().value;
    const to = skipped || missed ? remaining()[0] : last;
    link(host, from, to);
  }
  const resize = new ResizeObserver(connect);
  resize.observe(host);
  function resolve(){
    const matched = [...found].map(p=>pitchName(p.midi)).join(" · ");
    const label = (q.anchor ? pitchName(q.anchor.midi)+" → " : "") + (skipped || missed ? targetName() : matched);
    ctx.resolve(label, !skipped && !missed && !hinted, skipped, !skipped && !missed, start);
  }
  function update() {
    const {anchor,answers,midi} = q;
    let prompt = free ? t("点按任意位置，试听并查看同名音。","Tap any position to hear it and see its other octaves.") :
      all ? t(`找齐所有位置 · ${found.size} / ${answers.length}`,`Find every match · ${found.size} / ${answers.length}`) :
      t("点亮一个匹配的位置","Light up one matching position");
    if (anchor) {
      const d = midi-anchor.midi;
      const interval = intervals[Math.abs(d)];
      prompt = `◆ ${place(anchor)} · ${pitchName(anchor.midi)} ${d>0?"↑":"↓"} ${t(interval,english(interval).toLowerCase())}`;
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
      const label = state || free || level === 1 ? (rule === "degree" && !free ? degree(p.midi) : pitchName(p.midi)) :
        level === 2 && p.fret === 0 ? pitchName(p.midi) : "";
      const marker = {hit:"✓",miss:"×",start:"◆",hint:"?"}[state] || "";
      cell.dataset.state = state;
      cell.classList.toggle("qb-last",p === last);
      cell.firstChild.textContent = marker + label;
      cell.setAttribute("aria-label",place(p) + " " + marker + label);
    }
    connect();
    for(const field of host.querySelectorAll("select"))field.disabled=!!tried.size||hinted||complete;
    const status = get(".qb-readout");
    if (!free) {
      get('[data-action="compare"]').hidden = !last;
      get('[data-action="skip"]').hidden=complete;

      get('[data-action="hint"]').hidden = complete || hinted;
    }
    if (skipped || missed) {
      const positions = remaining();
      const first = positions[0];
      center(get(`[data-string="${first.string}"][data-fret="${first.fret}"]`));
      status.textContent = (all ? t("剩余位置 · ","Remaining positions · ") : t("答案 · ","Answer · ")) +
        (skipped ? targetName()+" · " : "") + positions.map(place).join(" / ");
      if (skipped) return;
    }
    if (!last) {
      status.textContent = free ? t("自由试听不计分。","Explore freely without scoring.") :
        hinted ? t("点按带问号的位置。","Tap a position marked with a question mark.") :
        t("点按即试听，首答计分。可横向滑动看更多品位。","Tap to hear a note. First attempts count. Scroll sideways for more frets.");
      return;
    }
    const selected = place(last) + " · " + describe(last.midi);
    const twins = neck.filter(p=>p.midi===last.midi+12 || p.midi===last.midi-12);
    const twin=twins.find(p=>p.string===last.string)||twins[0];
    const memory = (free || complete || hinted) && twin ? " · "+t("相邻八度 ","Octave ")+pitchName(twin.midi)+" · "+place(twin) : "";
    if (free) { status.textContent = selected+memory; return; }
    if (!missed) {
      status.textContent = (complete ? t("完成！","Complete! ") : t("找到了！","Found! ")) + selected + memory;
    } else {
      const diff = last.midi-midi;
      const offset = rule === "degree" ? diff - 12*Math.round(diff/12) : diff;
      const n = Math.abs(offset);
      const why = diff%12 === 0 ? t("同名，八度不同。","Same note name, different octave. ") : "";
      status.textContent += " · "+selected + " · " + why + t(
        `比目标 ${targetName()} ${offset>0?"高":"低"} ${n} 个半音。正确位置已点亮。`,
        `${n} semitone${n===1?"":"s"} too ${offset>0?"high":"low"} for ${targetName()}. Correct positions are lit.`);
    }
  }

  if (!retry) host.onchange = ({target}) => {
    if (complete) return;
    if (target.hasAttribute("data-rule")) rule = target.value;
    else { lo = +target.value; hi = lo+4; }
    round--; start();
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
    }
    if (ctx.locked()) return;
    switch (btn.dataset.action) {
      case "skip":
        if(complete)return;
        skipped=complete=true;
        if(!tried.size||all)ctx.record({mode,level,target:q.target,string:null,fret:null,correct:false,hinted:true,ms:Date.now()-started,at:Date.now()});
        resolve();update();play(q.midi);return;
      case "hint":
        hinted = true;
        update();
        center(get("[data-state=hint]"));
        return;
    }
    const p = neck[(6-btn.dataset.string)*25 + +btn.dataset.fret];
    if (!free && !complete && tried.has(p))return;
    play(p.midi);pluck(host,p.string);
    if (complete) return;
    last = p;
    if (!free) {
      const correct = q.answers.includes(p);
      tried.add(p);
      if (correct) found.add(p);
      missed=!correct;
      complete=missed || !all || found.size===q.answers.length;
      const at = Date.now();
      const event = {mode,level,target:q.target,string:p.string,fret:p.fret,correct,hinted,ms:at-started,at};
      if (all && complete && correct && !hinted) event.cleanCompletion = true;
      ctx.record(event);
    }
    if(complete)resolve();
    update();
  };
  start();
  return () => { resize.disconnect();ctx.stop(); host.remove(); };
}
