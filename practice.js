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
function compact(text) {
  return normalize(text).replace(/[\s|-]/g, "");
}
function slashBreaks(previous, value, spans, breaks, start, caret) {
  const delta = value.length - previous.length;
  const kept = breaks
    .filter((at) => at < start || at + delta >= caret)
    .map((at) => at < start ? at : at + delta)
    .filter((at) => {
      if (/\/[ \t]+$/.test(normalize(value.slice(0, at)))) return true;
      const gap = /^[ \t]+(?=\/)/.exec(normalize(value.slice(at)));
      if (!gap) return false;
      const slash = at + gap[0].length;
      return slash < start || slash >= caret;
    });
  const next = caret + /^[ \t　]*/.exec(value.slice(caret))[0].length;
  const left = value.slice(0, next);
  const offset = compact(left).length;
  if (!kept.includes(next) && /\/[ \t]+$/.test(normalize(left)) &&
      spans.some(([at]) => at === offset)) kept.push(next);
  const boundary = left.replace(/[ \t　]+$/, "").length;
  if (boundary < next && !kept.includes(boundary) && normalize(value[next] ?? "") === "/" &&
      /^[ \t]+\S/.test(normalize(previous.slice(boundary, next - delta))) &&
      spans.some(([at, { item }]) => at + item.raw.length === offset))
    kept.push(boundary);
  return kept.sort((a, b) => a - b);
}
function moveSpans(spans, before, after, limit) {
  const left = compact(before);
  const right = compact(after);
  if (left === right) return spans;
  let prefix = 0;
  while (prefix < limit && prefix < left.length && left[prefix] === right[prefix])
    prefix++;
  const delta = right.length - left.length;
  let end = left.length;
  while (end > prefix && end + delta > prefix && left[end - 1] === right[end + delta - 1])
    end--;
  return spans.flatMap(([at, entry]) => {
    if (at + entry.item.raw.length <= prefix) return [[at, entry]];
    if (at >= end) return [[at + delta, entry]];
    return [];
  });
}
function gaps(offsets) {
  return offsets.map((at, i) => at - (offsets[i - 1] ?? 0));
}
function sameSpan([gap, a], [other, b]) {
  return gap === other && a.item === b.item && a.picks === b.picks;
}
function difference(before, after) {
  const size = Math.min(before.length, after.length);
  let index = 0, tail = 0;
  while (index < size && before[index] === after[index]) index++;
  while (tail < size - index && before.at(-1 - tail) === after.at(-1 - tail)) tail++;
  return {
    index,
    before: before.slice(index, before.length - tail),
    after: after.slice(index, after.length - tail),
  };
}
function changes(before, after, identity, same = Object.is) {
  const positions = new Map();
  before.forEach((entry, i) => positions.set(identity(entry), i));
  const edits = [];
  let left = 0, right = 0;
  for (let j = 0; j <= after.length; j++) {
    const i = j === after.length ? before.length : positions.get(identity(after[j]));
    if (i === undefined || i < left || (j < after.length && !same(before[i], after[j])))
      continue;
    if (i !== left || j !== right)
      edits.push({ index: left, before: before.slice(left, i), after: after.slice(right, j) });
    left = i + 1;
    right = j + 1;
  }
  return edits;
}
function occurrence(entry) {
  return { item: entry.item, picks: entry.picks ??= new Map() };
}
function chords(entries) {
  return entries.filter((entry) => !entry.item.error);
}
export function trackEdits(input, onEdit) {
  const history = [];
  let cursor = 0, retained = 0;
  let value = input.value, breaks = [], hidden = [];
  let start, end, type, run, composing = false;
  const boundary = () => { run = undefined; };
  input.onblur = boundary;
  input.addEventListener("compositionstart", () => {
    boundary();
    composing = true;
    start = input.selectionStart;
    end = input.selectionEnd;
    type = undefined;
  });
  input.addEventListener("compositionend", (event) => {
    if (!composing) return;
    composing = false;
    if (value === input.value && (!event.data || start === end)) return;
    type = "insertCompositionText";
    onEdit();
  });
  input.oninput = (event) => {
    if (composing || event.isComposing) return;
    if (value !== input.value || type) onEdit();
  };
  input.onbeforeinput = (event) => {
    if (composing || event.isComposing || event.inputType === "insertCompositionText" ||
        event.inputType === "insertFromComposition") return;
    type = event.inputType;
    end = input.selectionEnd;
    const selected = input.selectionStart !== end;
    if (selected || run?.caret !== input.selectionStart || run?.type !== type)
      boundary();
    start = input.selectionStart - Number(type === "deleteContentBackward" && !selected);
  };
  function restore(previous, key, undo) {
    const direction = undo ? -1 : 1;
    const [from, to] = undo ? ["after", "before"] : ["before", "after"];
    let text = value;
    const restored = chords(previous);
    const displaced = hidden.slice();
    const boundaries = gaps(breaks);
    for (let i = undo ? cursor - 1 : cursor; history[i]; i += direction) {
      const step = history[i];
      const { index } = step.text;
      text = text.slice(0, index) + step.text[to] +
        text.slice(index + step.text[from].length);
      for (const edit of undo ? step.items : [...step.items].reverse())
        restored.splice(edit.index, edit[from].length, ...edit[to].map((entry) => ({ ...entry })));
      for (const edit of undo ? step.hidden : [...step.hidden].reverse())
        displaced.splice(edit.index, edit[from].length, ...edit[to]);
      boundaries.splice(step.breaks.index, step.breaks[from].length, ...step.breaks[to]);
      if (text !== input.value) continue;
      if (undo && step.group.start === input.selectionStart &&
          step.group.end === input.selectionEnd && input.selectionStart !== input.selectionEnd &&
          history[i - 1]?.group === step.group) continue;
      cursor = undo ? i : i + 1;
      value = text;
      let offset = 0;
      breaks = boundaries.map((gap) => offset += gap);
      hidden = displaced;
      const groups = readGroups(value, key, true, breaks);
      let chord = 0;
      const entries = groups.flatMap((g) => g.items).map((item) =>
        item.error ? { item } : restored[chord++],
      );
      return { entries, groups };
    }
  }
  function update(previous, key) {
    const action = type;
    type = undefined;
    const restoring = action === "historyUndo" || action === "historyRedo";
    if (restoring) {
      const state = restore(previous, key, action === "historyUndo");
      if (state) return state;
      history.length = cursor = retained = 0;
    }
    const before = { value, hidden, breaks };
    let offset = 0;
    let spans = hidden.map(([gap, entry]) => [offset += gap, { ...entry }]);
    let at = 0;
    for (const entry of previous) {
      if (!entry.item.error) spans.push([at, entry]);
      at += entry.item.raw.length;
    }
    const replacing = action && !restoring && start < end;
    const changed = value !== input.value || replacing;
    if (changed) {
      const caret = input.selectionStart;
      const limit = action && !restoring ? Math.min(start, caret) : caret;
      if (replacing) {
        const first = compact(value.slice(0, start)).length;
        const last = compact(value.slice(0, end)).length;
        if (first < last)
          spans = spans.filter(([at, { item }]) =>
            at >= last || at + item.raw.length <= first,
          );
      }
      spans = moveSpans(
        spans, value, input.value, compact(input.value.slice(0, limit)).length,
      );
      breaks = action && !restoring
        ? slashBreaks(value, input.value, spans, breaks, start, caret)
        : [];
      value = input.value;
    }
    const groups = readGroups(value, key, true, breaks);
    const available = new Map(
      spans.map(([at, entry]) => [at + ":" + entry.item.raw, [at, entry]]),
    );
    at = 0;
    const entries = groups.flatMap((g) => g.items).map((item) => {
      const id = at + ":" + item.raw;
      at += item.raw.length;
      if (item.error || !available.has(id)) return { item };
      const [, entry] = available.get(id);
      available.delete(id);
      return entry;
    });
    const remaining = Array.from(available.values()).slice(-2048).sort(([a], [b]) => a - b);
    hidden = remaining.map(([at, { item, picks }], i) =>
      [at - (remaining[i - 1]?.[0] ?? 0), { item, picks }],
    );
    if (changed && !restoring) {
      while (history.length > cursor) retained -= history.pop().cost;
      const group = run && action ? run.group : {
        id: (history.at(-1)?.group.id ?? 0) + 1, start, end,
      };
      const items = changes(chords(previous), chords(entries), (entry) => entry);
      for (const edit of items) {
        edit.before = edit.before.map(occurrence);
        edit.after = edit.after.map(occurrence);
      }
      const step = {
        group, items, text: difference(before.value, value),
        hidden: changes(before.hidden, hidden, ([, entry]) => entry.item, sameSpan),
        breaks: difference(gaps(before.breaks), gaps(breaks)),
      };
      step.cost = 1;
      for (const edit of [step.text, step.breaks, ...items, ...step.hidden])
        step.cost += edit.before.length + edit.after.length;
      history.push(step);
      retained += step.cost;
      while (history.length && (retained > 65536 || group.id - history[0].group.id >= 32))
        retained -= history.shift().cost;
      cursor = history.length;
      run = ["insertText", "deleteContentBackward", "deleteContentForward"].includes(action)
        ? { type: action, caret: input.selectionStart, group } : undefined;
    }
    return { groups, entries };
  }
  return {
    update,
    boundary,
    parse: (key) => readGroups(input.value, key, false, breaks),
    clearPicks() {
      boundary();
      for (const [, entry] of hidden) entry.picks?.clear();
      for (const step of history)
        for (const side of ["before", "after"]) {
          for (const edit of step.items)
            for (const entry of edit[side]) entry.picks.clear();
          for (const edit of step.hidden)
            for (const [, entry] of edit[side]) entry.picks?.clear();
        }
    },
  };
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
    recorded = false;
  const edits = trackEdits(input, render);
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
