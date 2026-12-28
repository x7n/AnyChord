import { bassDrill } from "./bass-drill.js";
import { record } from "./activity.js";
import { fretLabel, keyOptions, keyTonics } from "./music.js";
import { selections, levels, diagramStart } from "./shapes.js";
import {
  normalizeSlashes,
  parseChord,
  convert,
  bassGrips,
  bassKind,
} from "./slash.js";
import { listenButton } from "./listen-button.js";
export { convert };
export function parseInput(input, sourceKey = 0) {
  return readGroups(input, sourceKey, false);
}
function normalize(input) {
  return input.normalize("NFKC").replace(/[—–−]/g, "-");
}
function readGroups(input, sourceKey, live, breaks = []) {
  let start = 0;
  const source = [...breaks, input.length].map((end) => {
    const part = normalizeSlashes(normalize(input.slice(start, end)));
    start = end;
    return part;
  }).join("").trim();
  if (!source && live) return [];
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
    if (!live && parts.includes(""))
      throw Error("第 " + (i + 1) + " 组缺少级数，请检查分隔符。");
    return {
      line: g.line,
      bar: g.bar,
      items: parts.flatMap((token) => {
        const items = /^[1-7]+$/.test(token) ? [...token] : [token];
        return items.flatMap((raw) => {
          if (live && count > 2048) return [];
          try {
            if (++count > 2048)
              throw Error("一次最多查看 2048 个和弦，请分段输入。");
            if (!raw)
              throw Error("第 " + (i + 1) + " 组缺少级数，请检查分隔符。");
            return parseChord(raw, sourceKey, count);
          } catch (error) {
            if (!live) throw error;
            return { raw, error: error.message };
          }
        });
      }),
    };
  });
}
function tokenLength(text) {
  return normalize(text).replace(/[\s|-]/g, "").length;
}
function slashBreaks(value, previous, breaks, start, caret, delta) {
  const kept = breaks
    .filter((at) => at < start || at + delta >= caret)
    .map((at) => at < start ? at : at + delta)
    .filter((at) => /\/[ \t]+$/.test(normalize(value.slice(0, at))));
  const next = caret + /^[ \t　]*/.exec(value.slice(caret))[0].length;
  if (kept.includes(next) || !/\/[ \t]+$/.test(normalize(value.slice(0, next))))
    return kept;
  let remaining = tokenLength(value.slice(next));
  for (let i = previous.length - 1; i >= 0 && remaining > 0; i--) {
    const { item } = previous[i];
    remaining -= item.raw.length;
    if (!remaining && !item.error) kept.push(next);
  }
  return kept.sort((a, b) => a - b);
}
export function trackEdits(input) {
  const undo = [];
  const redo = [];
  let value = input.value, breaks = [], start, type, run, intermediate = false;
  const boundary = () => { run = undefined; };
  input.onblur = boundary;
  input.onbeforeinput = (event) => {
    type = event.inputType;
    const selected = input.selectionStart !== input.selectionEnd;
    if (selected || run?.caret !== input.selectionStart || run?.type !== type)
      boundary();
    start = input.selectionStart - Number(type === "deleteContentBackward" && !selected);
  };
  function update(previous, key) {
    const action = type;
    type = undefined;
    let offset = Infinity;
    const continuing = run && action === "insertText" && value !== input.value;
    if (value !== input.value) {
      const restoring = action === "historyUndo" || action === "historyRedo";
      const [from, to] = action === "historyUndo" ? [undo, redo] : [redo, undo];
      if (!restoring) redo.length = 0;
      if (restoring ? !intermediate : !run || !action) {
        to.push({
          value, breaks,
          entries: previous.map(({ item, picks }) => ({ item, picks })),
        });
        if (to.length > 32) to.shift();
      }
      const caret = input.selectionStart;
      const delta = input.value.length - value.length;
      value = input.value;
      const index = restoring ? from.findLastIndex((state) => state.value === value) : -1;
      intermediate = restoring && index < 0;
      if (index >= 0) {
        const state = from.splice(index)[0];
        previous = state.entries;
        breaks = state.breaks;
      } else {
        if (restoring)
          start = Math.min(caret, input.selectionEnd - Math.max(0, delta));
        if (action) offset = tokenLength(value.slice(0, Math.max(0, start)));
        breaks = action
          ? slashBreaks(value, previous, breaks, start, caret, delta)
          : [];
      }
      run = ["insertText", "deleteContentBackward", "deleteContentForward"].includes(action)
        ? { type: action, caret, offset: run?.offset ?? offset } : undefined;
    }
    const groups = readGroups(value, key, true, breaks);
    const items = groups.flatMap((g) => g.items);
    const entries = reconcile(previous, items, offset);
    if (continuing) {
      const original = reconcile(undo.at(-1).entries, items, run.offset);
      const after = tokenLength(value.slice(0, run.caret));
      let at = 0;
      for (const [i, item] of items.entries()) {
        const end = at + item.raw.length;
        if (
          (end <= run.offset || at >= after) &&
          entries[i].item === item && original[i].item !== item
        )
          entries[i] = { ...original[i] };
        at = end;
      }
    }
    return { groups, entries };
  }
  return {
    update,
    boundary,
    parse: (key) => readGroups(input.value, key, false, breaks),
    clearPicks() {
      boundary();
      for (const state of [...undo, ...redo])
        for (const entry of state.entries) entry.picks?.clear();
    },
  };
}
export function reconcile(previous, items, before = Infinity) {
  const entries = items.map((item) => ({ item }));
  const n = Math.min(previous.length, items.length);
  let prefix = 0;
  while (prefix < n && previous[prefix].item.raw === items[prefix].raw) {
    before -= items[prefix].raw.length;
    if (before < 0) break;
    prefix++;
  }
  const copy = (from, to) => {
    const old = previous[from];
    if (!old.item.error && !items[to].error) entries[to] = old;
  };
  let suffix = 0;
  while (
    suffix < n - prefix &&
    previous.at(-1 - suffix).item.raw === items.at(-1 - suffix).raw
  ) {
    suffix++;
    copy(previous.length - suffix, items.length - suffix);
  }
  for (let i = 0; i < n - suffix; i++)
    if (previous[i].item.raw === items[i].raw) copy(i, i);
  return entries;
}
export function practice(diagram, lookup, favorite) {
  bassDrill(document.querySelector("#bassDrill"), diagram);
  const form = document.querySelector("#practiceForm"),
    key = form.elements.tonality;
  const grid = document.querySelector("#practiceGrid"),
    status = document.querySelector("#practiceStatus");
  const reset = document.querySelector("#restore");
  key.innerHTML = keyOptions;
  const input = form.elements.numbers;
  let entries = [],
    composing = false,
    recorded = false;
  const edits = trackEdits(input);
  const analyze = document.createElement("button");
  analyze.textContent = "分析声部";
  analyze.dataset.page = "arrange";
  status.after(analyze);
  function render() {
    const k = key.selectedIndex,
      tonic = keyTonics[k];
    const chartEdit = edits.update(entries, k);
    const { groups } = chartEdit;
    entries = chartEdit.entries;
    let cursor = 0,
      lineIndex = 0,
      errors = 0,
      firstError = "";
    const insert = (parent, node, i) => {
      if (parent.children[i] !== node)
        parent.insertBefore(node, parent.children[i] ?? null);
    };
    const trim = (parent, n) => {
      while (parent.childElementCount > n) parent.lastElementChild.remove();
    };
    const modal = document.querySelector("#gripDialog");
    const select = modal.querySelector("select");
    const large = modal.querySelector("#largeShape");
    document.querySelector("#dismiss").onclick = () => modal.close();
    const chart = [];

    analyze.onclick = () =>
      document.dispatchEvent(
        new CustomEvent("analyzeChart", { detail: { chart, key: k } }),
      );
    let part,
      lastLine,
      column = 0;
    for (const { line, bar, items } of groups) {
      if (!items.length) break;
      if (lastLine !== line) {
        if (part) trim(part, column);
        part = grid.children[lineIndex] ?? document.createElement("div");
        part.className = "practicePart";
        insert(grid, part, lineIndex++);
        column = 0;
        lastLine = line;
      }
      for (const j of items.keys()) {
        const entry = entries[cursor++];
        const { item } = entry;
        const btn =
          entry.node ?? document.createElement(item.error ? "span" : "button");
        insert(part, btn, column++);
        btn.classList.toggle("barline", bar && j === 0);
        if (item.error) {
          errors++;
          firstError ||= item.error;
          btn.classList.add("chartError");
          const token = document.createElement("bdi");
          token.translate = false;
          token.textContent = item.raw || "…";
          const message = document.createElement("span");
          message.textContent =
            cursor > 2048
              ? "请分段"
              : !item.raw
                ? "缺少级数"
                : item.raw.endsWith("/")
                  ? "请补低音"
                  : "检查此项";
          btn.title = item.error;
          btn.append(token, message);
          continue;
        }
        chart.push(entry);
        if (entry.key === k) continue;
        entry.key = k;
        entry.node = btn;
        btn.type = "button";
        const chord = convert(item, k, tonic);
        const { root, type, name, label, bassPc } = chord;
        const choices =
          bassPc != null
            ? bassGrips(chord)
            : selections(root, type).sort(
                (a, b) => a.level - b.level || a.pos - b.pos,
              );
        const selected = (entry.picks ??= new Map());
        let index = selected.get(k) ?? 0;
        btn.disabled = false;
        btn.onclick = null;
        entry.f = undefined;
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
            edits.boundary();
            index = select.selectedIndex;
            selected.set(k, index);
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
    if (part) trim(part, column);
    trim(grid, lineIndex);
    reset.disabled = !chart.length;
    analyze.hidden = !chart.length || !!errors;
    status.textContent =
      firstError ||
      (chart.length
        ? groups.length + " 组 · " + chart.length + " 个和弦。可逐个切换把位。"
        : "");
    if (!input.value) recorded = false;
    if (chart.length && !errors && !recorded) {
      record("play");
      recorded = true;
    }
  }
  form.onsubmit = (e) => e.preventDefault();
  input.addEventListener("compositionstart", () => {
    composing = true;
  });
  input.addEventListener("compositionend", () => {
    composing = false;
    render();
  });
  input.addEventListener("input", (e) => {
    if (!composing && !e.isComposing) render();
  });
  key.onchange = () => {
    edits.boundary();
    render();
  };
  reset.onclick = () => {
    // Reset the grips without reinterpreting transposed note names.
    edits.clearPicks();
    for (const entry of entries) {
      entry.picks?.clear();
      entry.key = undefined;
    }
    render();
  };
  window.addEventListener("pageshow", render);
  render();
}
