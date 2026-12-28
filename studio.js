import {listenButton} from "./listen-button.js";
import { colorLab } from "./color-lab.js";
import {bassKind,gripMap,gripLabel} from "./slash.js";
import { choices,sounding } from "./color-model.js";
import { colorChord } from "./sound.js";
import { storage, validDate } from "./storage.js";
import { flats, types, fretLabel } from "./music.js";
import { selections } from "./shapes.js";
import { unlock, silence, chord, click } from "./sound.js";
import { record } from "./activity.js";
const $ = (s) => document.querySelector(s);
const moods = {
  "6/9":"六音与九音并存，没有七音。",
  major: "大三度让落点清晰，放在属功能位置仍可有张力。",
  m: "小三度收暗色彩，在大调内也能形成柔和的过渡。",
  7: "三音与小七音形成三全音，常期待根音下行五度解决。",
  maj7: "大七音靠近根音，适合柔和停留。注意旋律根音与七音的摩擦。",
  m7: "小七音让小三和弦更舒展，可用作通往属和弦的准备。",
  sus2: "二音替代三音，大小调色彩暂时模糊。",
  sus4: "四音替代三音，向下回到三音时有放松感。",
  dim: "减五度让支撑不稳定，可用作经过色彩。",
  aug: "升五音带来悬浮感，可听它向上半音的倾向。",
  5: "省略三音，适合留出大小调空间。",
  6: "大六音增添暖意，适合不想突出导音的落点。",
  m6: "小三音与大六音形成三全音，平静中带张力。",
  dim7: "连续小三度构成对称结构，解决方向取决于低音。",
  m7b5: "减五音配小七音，常在小调中准备属和弦。",
  mMaj7: "小三音与大七音并置，适合保留悬念。",
  add9: "保留大三音并加入九音，清亮而没有七音的牵引。",
  madd9: "小三音与九音相邻，音区靠近时更显紧张。",
  "7sus4": "小七音保留属色彩，四音延迟三音出现。",
  9: "九音拓宽属七色彩，三音与七音仍推动解决。",
  maj9: "九音和大七音增添层次，低音区密集排列容易混浊。",
  m9: "九音为小七和弦增加细腻摩擦，适合疏朗配音。",
};
let playing, timeout, finish;
function stop() {
  clearTimeout(timeout);
  silence();
  if (playing) {
    playing.textContent = "▶ 试听";
    playing.setAttribute("aria-pressed", "false");
    playing = null;
  }
  finish?.();
}
function failed() {
  if (playing) playing.textContent = "无法播放，请重试";
  playing?.setAttribute("aria-pressed", "false");
  playing = null;
}
const options = (a) =>
  a
    .map(
      ([value, label]) =>
        '<option value="' + value + '">' + label + "</option>",
    )
    .join("");
function pair(panel, diagram, training) {
  const side = [...panel.querySelectorAll(".side")].map((box, i) => {
    box.innerHTML =
      "<h2></h2><label>根音<select>" +
      options(flats.map((n, j) => [j, n])) +
      "</select></label><label>类型<select>" +
      options(Object.keys(moods).map((t) => [t, types[t][0]])) +
      '</select></label><label>指型<select></select></label><label>指定低音<select><option value="">不限</option>'+options(flats.map((n,j)=>[j,n]))+'</select></label><div role="status"></div><div class="example"></div>';
    const [root, type, shape,bass] = box.querySelectorAll("select");
    type.value = i ? (training ? "m" : "maj7") : "major";
    root.value = training && i ? 9 : 0;
    const id = panel.id + "-grip-" + i;
    const data = { box };
    function update(reset) {
      const r = +root.value,
        n = flats[r],
        t = type.value;
      const pc=bass.value===""?undefined:+bass.value;
      const list=pc==null?selections(r,t):choices(r,t,pc);
      box.querySelector('[role=status]').textContent=list.length?"":"此低音暂无可用指法";
      if(!list.length){root.value=data.r;type.value=data.t;bass.value=data.pc??"";return}
      if (reset)
        shape.innerHTML = options(list.map((v, k) => [k, fretLabel(v.pos)]));
      const v = list[+shape.value],
        map = gripMap(v,r,n,t);
      const name = gripLabel(v,r,n,t);
      Object.assign(data, { pc,v, map, name, r, t, index: +shape.value });
      box.querySelector("h2").textContent = (i ? "B" : "A") + " · " + name;
      const notes = [...new Set(v.notes.filter((x) => x >= 0))].map(
        (x) => map[x],
      );
      box.querySelector(".example").innerHTML =
        diagram(v, r, n, t, "normal", id) +
        listenButton(v, id) +
        "<p>" +
        notes.join(" · ") +
        "</p>" +
        (training ? "" : "<p>" +
          (pc != null && bassKind(r, t, pc) === "附加低音"
            ? "<strong>以下只说明斜线左侧的和弦，不含附加低音。</strong> "
            : "") +
          moods[t] + "</p>");
    }
    data.setQuality = (r, quality) => {
      root.value = r;
      type.value = quality;
      bass.value="";
      update(true);
    };
    update(true);
    box.onchange = (e) => {
      stop();
      if(e.target===root&&data.pc!=null)bass.value=(data.pc + +root.value -data.r+12)%12;
      update(e.target !== shape);
      compare();
    };
    return data;
  });
  function compare() {
    const [a, b] = side,
      details = panel.querySelector(".compare");
    if (!training) {
      const keys = (s) =>
        Object.keys(s.map).filter((x) => s.v.notes.includes(+x));
      const line = (label, items) =>
        "<div><b>" + label + "</b> " + (items.join(" · ") || "—") + "</div>";
      details.innerHTML =
        line(
          "共同音",
          keys(a)
            .filter((x) => keys(b).includes(x))
            .map((x) => a.map[x]),
        ) +
        line(
          "仅 A",
          keys(a)
            .filter((x) => !keys(b).includes(x))
            .map((x) => a.map[x]),
        ) +
        line(
          "仅 B",
          keys(b)
            .filter((x) => !keys(a).includes(x))
            .map((x) => b.map[x]),
        );
      panel.dispatchEvent(new Event("compare"));
      return;
    }
    const spots = (s, finger) =>
      s.v.f.flatMap((f, j) =>
        f > 0 && s.v.fingers[j] === finger
          ? ["六五四三二一"[j] + "弦 " + fretLabel(f)]
          : [],
      );
    details.innerHTML = "<b>手指路线</b> · A → B";
    for (let finger = 1; finger <= 4; finger++) {
      const from = spots(a, finger),
        to = spots(b, finger);
      if (!from.length && !to.length) continue;
      const same = from.filter((x) => to.includes(x));
      const action = !to.length
        ? "松开"
        : !from.length
          ? "按下"
          : same.length === Math.max(from.length, to.length)
            ? "保留"
            : "移动";
      details.innerHTML +=
        "<div>" +
        finger +
        " · <b>" +
        action +
        "</b> " +
        (from.join(" + ") || "—") +
        " → " +
        (to.join(" + ") || "—") +
        "</div>";
    }
    if (a.v.bar || b.v.bar)
      details.innerHTML += "<p>横按需同时调整覆盖范围与压力。</p>";
  }
  compare();
  if (!training)
    colorLab(panel, diagram, side, stop, (row) => {
      const root = side[0].r;
      side.forEach((s, i) => s.setQuality(root, row[i]));
      compare();
    });
  return side;
}
const logKey = "anychord-switch-v1";
function logRows() {
  return storage.read(logKey, [], (rows) =>
    Array.isArray(rows) ? rows.filter((row) =>
      validDate(row?.at) && typeof row.pair === "string" &&
      ["string", "number"].includes(typeof row.bpm) &&
      Number(row.bpm) >= 30 && Number(row.bpm) <= 240 &&
      ["2/4", "3/4", "4/4", "5/4", "6/8"].includes(row.meter) &&
      Number.isSafeInteger(row.seconds) && row.seconds > 0
    ) : [],
  );
}
function history() {
  const rows = logRows();
  $("#changeLog").replaceChildren();
  if (!rows.length) $("#changeLog").textContent = "结束训练后在此查看记录。";
  for (const row of rows) {
    const p = document.createElement("p");
    p.textContent = [
      new Date(row.at).toISOString().slice(0, 16).replace("T", " ") + " UTC",
      row.pair,
      row.bpm + " BPM",
      row.meter,
      row.seconds + " s",
    ].join(" · ");
    $("#changeLog").append(p);
  }
}
function clock(panel, side) {
  const box = panel.querySelector(".clock");
  box.innerHTML =
    '<div class="settings"><label>BPM <input type="number" min="30" max="240" value="80"></label><label>拍号<select>' +
    options(["2/4", "3/4", "4/4", "5/4", "6/8"].map((v) => [v, v])) +
    '</select></label><label>音量<input type="range" value="45" min="0" max="100"></label></div><p>点击数字切换重音。每格一拍，六八拍按八分音符计速。</p><div class="beats"></div><div class="transport"><button>开始</button><output aria-live="off">0 s</output><b role="status" aria-atomic="true"></b></div><span role="status"></span>';
  const [tempo, volume] = box.querySelectorAll("input"),
    meter = box.querySelector("select"),
    beats = box.querySelector(".beats"),
    button = box.querySelector(".transport button"),
    elapsed = box.querySelector("output"),
    cue = box.querySelector(".transport b"),
    error = box.querySelector("span[role=status]");
  meter.value = "4/4";
  function reset() {
    beats.replaceChildren();
    for (let i = 0; i < Number(meter.value[0]); i++) {
      const b = document.createElement("button");
      b.textContent = i + 1;
      b.setAttribute("aria-pressed", !i || (i === 3 && meter.value === "6/8"));
      b.onclick = () =>
        b.setAttribute(
          "aria-pressed",
          b.getAttribute("aria-pressed") !== "true",
        );
      beats.append(b);
    }
  }
  reset();
  meter.onchange = reset;
  tempo.onchange = () =>
    (tempo.value = Math.min(240, Math.max(30, Math.round(+tempo.value || 80))));
  button.onclick = () => {
    const running = !!finish;
    stop();
    if (running) return;
    tempo.onchange();
    error.textContent = "";
    button.textContent = "停止";
    meter.disabled = tempo.disabled = true;
    let frame, start, ctx;
    finish = () => {
      finish = null;
      cancelAnimationFrame(frame);
      button.textContent = "开始";
      meter.disabled = tempo.disabled = false;
      cue.textContent = "";
      side?.forEach((s) => s.box.removeAttribute("aria-current"));
      for (const b of beats.children) b.classList.remove("pulse");
      if (start != null) {
        const seconds = Math.max(0, Math.floor(ctx.currentTime - start));
        elapsed.value = seconds + " s";
        if (side && seconds) {
          const entry = {
            at: Date.now(),
            pair: side
              .map(
                (s) =>
                  s.name +
                  " [" +
                  s.v.f.map((f) => (f < 0 ? "×" : f)).join(" ") +
                  "]",
              )
              .join(" ↔ "),
            bpm: tempo.value,
            meter: meter.value,
            seconds,
          };
          storage.setItem(
            logKey,
            JSON.stringify([entry, ...logRows()].slice(0, 20)),
          );
          record("changes", false, seconds * 1000);
          history();
        }
      }
    };
    unlock(
      (audio) => {
        ctx = audio;
        start = ctx.currentTime + 0.05;
        const step = 60 / tempo.value,
          count = beats.children.length;
        let next = 0,
          previous = -1;
        function tick() {
          const t = ctx.currentTime - start;
          const beat = Math.floor(t / step);
          next = Math.max(next, Math.ceil((t - 0.015) / step));
          while (next * step < t + 0.12) {
            click(
              start + next * step,
              beats.children[next % count].getAttribute("aria-pressed") ===
                "true",
              volume.value / 100,
            );
            next++;
          }
          if (beat >= 0 && previous !== beat) {
            previous = beat;
            [...beats.children].forEach((b, i) =>
              b.classList.toggle("pulse", i === beat % count),
            );
            if (side) {
              const i = Math.floor(beat / count) % 2;
              if (side[i].box.getAttribute("aria-current") !== "true") {
                cue.textContent = (i ? "B · " : "A · ") + side[i].name;
                side.forEach((s, j) =>
                  s.box.setAttribute("aria-current", i === j),
                );
              }
            }
          }
          const time = Math.max(0, Math.floor(t)) + " s";
          if (elapsed.value !== time) elapsed.value = time;
          frame = requestAnimationFrame(tick);
        }
        tick();
      },
      () => {
        stop();
        error.textContent = "无法播放，请重试";
      },
    );
  };
}
export function studio(diagram) {
  const cards =
    '<div class="pair"><section class="side"></section><section class="side"></section></div><section class="compare"></section>';
  $("#lab").innerHTML =
    "<h1>色彩实验室</h1><p>分别试听 A 和 B。先固定根音比较性质，再改变把位。下方按实际发声音比较，忽略八度与重复音。听感也受低音、旋律与前后和声影响。</p>" +
    cards;
  pair($("#lab"), diagram, false);
  $("#changes").innerHTML =
    '<h1>和弦转换</h1><p>每小节切换一次，先慢练。只有节拍提示，不检测演奏。更换选择或离开会结束计时。</p><section class="clock"></section>' +
    cards +
    '<h2>最近二十次训练</h2><div id="changeLog"></div>';
  clock($("#changes"), pair($("#changes"), diagram, true));
  $("#changes").addEventListener("toolEnter", history);
  $("#metro").innerHTML = '<h1>节拍器</h1><section class="clock"></section>';
  clock($("#metro"));
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".hear");
    if (!b) return;
    const same = b === playing;
    stop();
    if (same) return;
    playing = b;
    b.setAttribute("aria-pressed", "true");
    b.textContent = "■ 停止";
    b.dispatchEvent(new Event("listen"));
    unlock(() => {
      if (!b.isConnected) return;
      const f=b.dataset.sound.split(",").map(Number);
      if(b.closest("#lab")) colorChord(sounding(f));
      else chord(f);
      timeout = setTimeout(stop, 2450);
    }, failed);
  });
  document.addEventListener("toolExit", stop);
  document.querySelectorAll("dialog").forEach(d=>d.addEventListener("close",stop));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  window.addEventListener("pagehide", stop);
  new MutationObserver(() => {
    if (playing && !playing.isConnected) stop();
  }).observe(document.body, { subtree: true, childList: true });
}
