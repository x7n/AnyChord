import { replayDuringFeedback } from "./replay-test.js";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { previewUrl } from "./preview-url.js";
import { trackEdits } from "./practice.js";

function checkSlidingChart() {
  const digits = "1564".repeat(1024);
  const input = { value: digits, selectionStart: 0, selectionEnd: 0, addEventListener() {} };
  const tracker = trackEdits(input, () => {
    entries = tracker.update(entries, 0).entries;
  });
  let entries = tracker.update([], 0).entries;
  const middle = entries[1024];
  entries[0].picks = new Map([[0, 1]]);
  const change = (inputType, removed) => {
    input.onbeforeinput({ inputType });
    input.value = digits.slice(removed);
    input.oninput({ inputType });
    assert.equal(entries[1024 - removed], middle, "An unchanged diagram keeps its entry");
    assert.equal(entries[2047].item.raw, digits[2047 + removed]);
  };
  for (let i = 1; i <= 40; i++) change("deleteContentForward", i);
  change("historyUndo", 20);
  change("historyRedo", 40);
  change("historyUndo", 0);
  assert.equal(entries[0].picks.get(0), 1);
}

checkSlidingChart();

const sample = "1maj7 6m7 5/7 3m 4 3m 2m7 1";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 1360])
    for (const lang of ["zh-CN", "en"]) {
      const p = await browser.newPage({
        viewport: { width, height: 820 },
        isMobile: width === 320,
        hasTouch: width === 320,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(5000);
      await p.addInitScript(
        (value) =>
          document.addEventListener("DOMContentLoaded", () => {
            document.querySelector("#practiceForm textarea").value = value;
          }),
        sample,
      );
      await p.goto(previewUrl("play"));
      await p.click("[data-lang=" + lang + "]");
      const t = p.locator("#practiceForm textarea"),
        tiles = p.locator("#practiceGrid button"),
        key = p.locator("[name=tonality]");
      const names = async () =>
        (await tiles.locator("b").allTextContents()).map(
          (s) => s.split(" · ")[1],
        );
      const expected = ["Cmaj7", "Am7", "G/B", "Em", "F", "Em", "Dm7", "C"];
      assert.deepEqual(await names(), expected);
      assert.equal(await p.locator("#practiceForm [type=submit]").count(), 0);
      const gap = await p.evaluate(
        () =>
          document.querySelector("#practiceGrid button").getBoundingClientRect()
            .top -
          document
            .querySelector("#practiceForm textarea")
            .getBoundingClientRect().bottom,
      );
      assert(gap >= 0 && gap < 60, gap);
      const grip = async (i, index) => {
        await tiles.nth(i).click();
        const select = p.locator("#gripDialog select");
        if (index != null) await select.selectOption({ index });
        const f = await p.getAttribute("#largeShape .hear", "data-sound");
        await p.click("#dismiss");
        return f;
      };
      assert.equal(await grip(2), "-1,2,0,0,0,3");
      const first = await grip(3),
        other = await grip(5, 1);
      assert.notEqual(first, other);
      for (const [index, value] of [
        [2, "A/C♯"],
        [7, "D/F♯"],
        [0, "G/B"],
      ]) {
        await key.selectOption({ index });
        assert.equal((await names())[2], value);
      }
      await t.focus();
      await t.evaluate((el) => el.setSelectionRange(10, 13));
      await p.keyboard.insertText("5/");
      assert.equal(await tiles.count(), 7);
      assert.equal(await p.locator(".chartError").count(), 1);
      if (lang === "en")
        assert.match(await p.getAttribute(".chartError", "title"), /slash/);
      assert.deepEqual(
        await t.evaluate((el) => [
          document.activeElement === el,
          el.selectionStart,
        ]),
        [true, 12],
      );
      await p.keyboard.press("7");
      assert.deepEqual(await names(), expected);
      await t.press("ControlOrMeta+z");
      assert.equal(await tiles.count(), 7);
      await p.keyboard.insertText("7");
      assert.equal(await grip(3), first);
      assert.equal(await grip(5), other);
      await t.focus();
      await t.evaluate((el) => el.setSelectionRange(0, 0));
      await p.keyboard.insertText("4 | 3m\n");
      assert.equal(await p.locator(".practicePart").count(), 2);
      assert.equal(await p.locator(".barline").count(), 1);
      assert.equal(await grip(7), other);
      await t.fill("3m 3m");
      await grip(1, 1);
      await t.focus();
      await t.evaluate((el) => el.setSelectionRange(0, 0));
      await p.keyboard.insertText("3m ");
      assert.equal(await grip(2), other);
      await t.focus();
      await t.evaluate((el) => el.setSelectionRange(0, 3));
      await t.press("Backspace");
      assert.equal(await grip(1), other);
      for (const separator of ["|", "-"]) {
        await t.fill("");
        await t.fill("3m" + separator + "3m");
        await grip(1, 1);
        await t.focus();
        await t.evaluate((el) => el.setSelectionRange(3, 3));
        await p.keyboard.insertText("3m ");
        assert.equal(await grip(1), first);
        assert.equal(await grip(2), other);
        await t.press("ControlOrMeta+z");
        assert.equal(await tiles.count(), 2);
        assert.equal(await grip(1), other);
        await t.press("ControlOrMeta+Shift+z");
        assert.equal(await tiles.count(), 3);
        assert.equal(await grip(1), first);
        assert.equal(await grip(2), other);
      }
      const removeBass = async (editor) => {
        await editor.focus();
        await editor.evaluate((el) => el.setSelectionRange(3, 3));
        await editor.press("Backspace");
      };
      const prefixSlash = async (editor) => {
        await editor.focus();
        await editor.evaluate((el) => el.setSelectionRange(0, 0));
        await editor.pressSequentially("5/ ");
      };
      const composeQuality = async (editor, checkPending) => {
        await editor.focus();
        await editor.evaluate((el) => {
          el.setSelectionRange(1, 1);
          el.dispatchEvent(new CompositionEvent("compositionstart"));
          for (const data of ["d", "da", "大"]) {
            const options = { bubbles: true, inputType: "insertCompositionText", isComposing: true, data };
            el.dispatchEvent(new InputEvent("beforeinput", options));
            el.setRangeText(data, el.selectionStart, el.selectionEnd, "select");
            el.dispatchEvent(new InputEvent("input", options));
          }
          el.setSelectionRange(2, 2);
        });
        await checkPending();
        await editor.evaluate((el) => {
          el.dispatchEvent(new CompositionEvent("compositionend", { data: "大" }));
          el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromComposition" }));
        });
        assert.equal(await editor.inputValue(), "1大 G/B");
      };
      await t.fill("1 G/B");
      await key.selectOption({ index: 2 });
      const composedGrip = await grip(1, 1);
      await composeQuality(t, async () => assert.deepEqual(await names(), ["D", "A/C♯"]));
      assert.deepEqual(await names(), ["D", "A/C♯"]);
      assert.equal(await grip(1), composedGrip);
      await key.selectOption({ index: 0 });
      await t.fill("F");
      const adjacentGrip = await grip(0, 1);
      await prefixSlash(t);
      assert.deepEqual(await names(), ["F"]);
      assert.equal(await p.locator(".chartError").count(), 1);
      assert.equal(await grip(0), adjacentGrip);
      await t.fill("5/7 4");
      const chosenF = await grip(1, 1);
      await removeBass(t);
      assert.deepEqual(await names(), ["F"]);
      assert.equal(await p.locator(".chartError").count(), 1);
      await t.press("6");
      assert.deepEqual(await names(), ["G/A", "F"]);
      assert.equal(await grip(1), chosenF);
      await t.fill("G/ B 5/ 7 C6 /9");
      assert.deepEqual(await names(), ["G/B", "G/B", "C6/9"]);
      await t.fill("5/7 F");
      await key.selectOption({ index: 2 });
      await removeBass(t);
      assert.deepEqual(await names(), ["G"]);
      await t.press("6");
      assert.deepEqual(await names(), ["A/B", "G"]);
      await key.selectOption({ index: 0 });
      const removeRoot = async (editor, shortcut, check) => {
        await editor.focus();
        const at = shortcut === "Delete" ? 2 : 3;
        await editor.evaluate((el, at) => el.setSelectionRange(at, at), at);
        await editor.press(shortcut);
        await check(true);
        await editor.press("ControlOrMeta+z");
        await check(false);
        await editor.press("ControlOrMeta+Shift+z");
        await p.click(lang === "en" ? "[data-lang=zh-CN]" : "[data-lang=en]");
        await p.click("[data-lang=" + lang + "]");
        await check(true);
      };
      await t.fill("G 5/7 4");
      await key.selectOption({ index: 2 });
      const precedingGrip = await grip(0, 1);
      await removeRoot(t, "Backspace", async (missing) => {
        assert.deepEqual(await names(), missing ? ["A", "G"] : ["A", "A/C♯", "G"]);
        if (missing) assert.equal(await p.locator(".chartError bdi").textContent(), "/7");
        assert.equal(await grip(0), precedingGrip);
      });
      await key.selectOption({ index: 0 });
      await t.fill("G /B");
      assert.deepEqual(await names(), ["G/B"]);
      await t.fill("1");
      await t.fill("G/B 1");
      await key.selectOption({ index: 2 });
      await p.click("#restore");
      assert.deepEqual(await names(), ["A/C♯", "D"]);
      const deleteFirst = async (editor) => {
        await editor.focus();
        await editor.evaluate((el) => el.setSelectionRange(0, 4));
        await editor.press("Backspace");
      };
      const defaultGrip = await grip(0);
      const customGrip = await grip(0, 1);
      assert.notEqual(customGrip, defaultGrip);
      const restoreText = async (editor, shortcut, expected, limit) => {
        for (let i = 0; i < limit; i++) {
          await editor.press(shortcut);
          if (await editor.inputValue() === expected) return;
        }
        assert.equal(await editor.inputValue(), expected);
      };
      const historyStep = (editor, inputType, value, caret) =>
        editor.evaluate((el, { inputType, value, caret }) => {
          el.dispatchEvent(new InputEvent("beforeinput", { inputType, bubbles: true }));
          el.value = value;
          el.setSelectionRange(caret, caret);
          el.dispatchEvent(new InputEvent("input", { inputType, bubbles: true }));
        }, { inputType, value, caret });
      const partialHistory = async (editor, tonality, choose, checkDuplicate, checkNote) => {
        await editor.fill("1");
        await choose();
        await editor.focus();
        await editor.evaluate((el) => el.setSelectionRange(0, 0));
        await editor.pressSequentially("11");
        await historyStep(editor, "historyUndo", "11", 1);
        await historyStep(editor, "historyUndo", "1", 0);
        await historyStep(editor, "historyRedo", "11", 1);
        await checkDuplicate();
        await editor.fill("");
        await editor.pressSequentially("G/B 1");
        await tonality.selectOption({ index: 2 });
        await historyStep(editor, "historyUndo", "G/B ", 4);
        await historyStep(editor, "historyUndo", "G/B", 3);
        await historyStep(editor, "historyUndo", "G/", 2);
        await historyStep(editor, "historyRedo", "G/B", 3);
        await checkNote();
        await tonality.selectOption({ index: 0 });
      };
      const repeatedPrefix = async (editor, checkChord) => {
        const original = await editor.inputValue();
        const replacement = original + " 2";
        await editor.selectText();
        await editor.pressSequentially(replacement);
        assert.equal(await editor.inputValue(), replacement);
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 0; i < replacement.length; i++) {
            await editor.press("ControlOrMeta+z");
            if (await editor.inputValue() !== original) continue;
            const selected = await editor.evaluate((el) =>
              el.selectionStart === 0 && el.selectionEnd === el.value.length,
            );
            await checkChord(selected);
            if (selected) break;
          }
          assert.deepEqual(
            await editor.evaluate((el) => [el.value, el.selectionStart, el.selectionEnd]),
            [original, 0, original.length],
          );
          if (!pass) {
            await restoreText(editor, "ControlOrMeta+Shift+z", replacement, replacement.length);
            await checkChord(false);
          }
        }
      };
      const longReplacement = async (editor) => {
        const before = await editor.inputValue();
        const digits = "1564".repeat(10);
        await editor.selectText();
        await editor.pressSequentially(digits);
        assert.equal(await editor.inputValue(), digits);
        await editor.press("ControlOrMeta+z");
        assert.notEqual(await editor.inputValue(), digits);
        await editor.press("ControlOrMeta+Shift+z");
        assert.equal(await editor.inputValue(), digits);
        await restoreText(editor, "ControlOrMeta+z", before, digits.length);
        await restoreText(editor, "ControlOrMeta+Shift+z", digits, digits.length);
        await restoreText(editor, "ControlOrMeta+z", before, digits.length);
      };
      await t.focus();
      await t.evaluate((el) => el.setSelectionRange(0, 0));
      await t.pressSequentially("1 ");
      assert.deepEqual(await names(), ["D", "A/C♯", "D"]);
      assert.equal(await grip(1), customGrip);
      await restoreText(t, "ControlOrMeta+z", "G/B 1", 2);
      const editSeparators = async (editor, checkGrip) => {
        await editor.focus();
        await editor.evaluate((el) => el.setSelectionRange(0, 0));
        await editor.press("1");
        await editor.press("Enter");
        await checkGrip(1);
        await editor.focus();
        await editor.evaluate((el) => el.setSelectionRange(2, 2));
        await editor.press("Backspace");
        await editor.press("Backspace");
        await checkGrip(0);
        await editor.focus();
        await editor.evaluate((el) => el.setSelectionRange(3, 3));
        await editor.press("Delete");
        await editor.press("Space");
        await checkGrip(0);
      };
      await editSeparators(t, async (i) => {
        assert.equal((await names())[i], "A/C♯");
        assert.equal(await grip(i), customGrip);
      });
      await longReplacement(t);
      await repeatedPrefix(t, async (selected) => {
        assert.equal((await names())[0], selected ? "A/C♯" : "G/B");
      });
      assert.deepEqual(await names(), ["A/C♯", "D"]);
      assert.equal(await grip(0), customGrip);
      await deleteFirst(t);
      assert.deepEqual(await names(), ["D"]);
      await t.press("ControlOrMeta+z");
      assert.deepEqual(await names(), ["A/C♯", "D"]);
      assert.equal(await grip(0), customGrip);
      await t.press("ControlOrMeta+Shift+z");
      assert.deepEqual(await names(), ["D"]);
      await p.click("#restore");
      await t.press("ControlOrMeta+z");
      assert.deepEqual(await names(), ["A/C♯", "D"]);
      assert.equal(await grip(0), defaultGrip);
      const replaceRange = async (editor, start, end, text) => {
        await editor.focus();
        await editor.evaluate((el, range) => el.setSelectionRange(...range), [start, end]);
        await p.keyboard.insertText(text);
      };
      await replaceRange(t, 4, 5, "2");
      assert.deepEqual(await names(), ["A/C♯", "Em"]);
      await replaceRange(t, 4, 5, "C/E");
      assert.deepEqual(await names(), ["A/C♯", "C/E"]);
      await t.focus();
      await t.evaluate((el) => el.setSelectionRange(0, 0));
      await p.keyboard.insertText("G/B ");
      assert.deepEqual(await names(), ["G/B", "A/C♯", "C/E"]);
      const insertedGrip = await grip(0, 1);
      await t.press("ControlOrMeta+z");
      assert.deepEqual(await names(), ["A/C♯", "C/E"]);
      await t.press("ControlOrMeta+Shift+z");
      assert.deepEqual(await names(), ["G/B", "A/C♯", "C/E"]);
      assert.equal(await grip(0), insertedGrip);
      await t.press("ControlOrMeta+z");
      await p.click("#practice [data-page=arrange]");
      const analysis = p.locator("#arrange textarea");
      await p.selectOption("[data-field=grip-0-0]", { index: 1 });
      await p.selectOption("[data-field=grip-1-0]", { index: 0 });
      await editSeparators(analysis, async (i) => {
        await p.click("#arrange [data-act=apply]");
        const cards = p.locator(".laneGrid").first().locator("article");
        assert.match(await cards.nth(i).locator("b").first().innerText(), /A\/C♯$/);
        assert.equal(
          await p.locator(`[data-field=grip-0-${i}]`).evaluate((el) => el.selectedIndex),
          1,
        );
      });
      await longReplacement(analysis);
      await p.click("#arrange [data-act=apply]");
      assert.match(await p.innerText(".laneGrid article:first-child > b"), /A\/C♯$/);
      assert.equal(await p.locator("[data-field=grip-0-0]").evaluate((el) => el.selectedIndex), 1);
      await deleteFirst(analysis);
      for (const [shortcut, count] of [
        [null, 1],
        ["ControlOrMeta+z", 2],
        ["ControlOrMeta+Shift+z", 1],
        ["ControlOrMeta+z", 2],
      ]) {
        if (shortcut) await analysis.press(shortcut);
        await p.click("#arrange [data-act=apply]");
        const cards = p.locator(".laneGrid").first().locator("article");
        assert.equal(await cards.count(), count);
        assert.match(await cards.last().locator("b").first().innerText(), /C\/E$/);
        if (count === 2) {
          assert.match(await cards.first().locator("b").first().innerText(), /A\/C♯$/);
          for (const [route, pick] of [[0, 1], [1, 0]])
            assert.equal(
              await p.locator(`[data-field=grip-${route}-0]`).evaluate((el) => el.selectedIndex),
              pick,
            );
        }
      }
      await analysis.focus();
      await analysis.evaluate((el) => el.setSelectionRange(0, 0));
      await p.keyboard.insertText("G/B ");
      for (const [shortcut, index] of [["ControlOrMeta+z", 0], ["ControlOrMeta+Shift+z", 1]]) {
        await analysis.press(shortcut);
        await p.click("#arrange [data-act=apply]");
        const labels = await p.locator(".laneGrid").first().locator("article > b").allTextContents();
        assert.equal(labels.length, index + 2);
        assert.match(labels[index], /A\/C♯$/);
        assert.equal(
          await p.locator(`[data-field=grip-0-${index}]`).evaluate((el) => el.selectedIndex),
          1,
        );
      }
      await analysis.press("ControlOrMeta+z");
      await analysis.evaluate((el) => el.setSelectionRange(0, 0));
      await analysis.pressSequentially("1 ");
      await p.click("#arrange [data-act=apply]");
      assert.match(await p.innerText(".laneGrid article:nth-child(2) > b"), /A\/C♯$/);
      for (const [route, pick] of [[0, 1], [1, 0]]) {
        assert.equal(
          await p.locator(`[data-field=grip-${route}-1]`).evaluate((el) => el.selectedIndex),
          pick,
        );
      }
      await p.selectOption("[data-field=key]", { index: 0 });
      const route = await p
        .locator(".laneGrid article > b:first-child")
        .allTextContents();
      assert.match(route[1], /G\/B$/);
      assert.match(route[2], /B♭\/D$/);
      await analysis.fill("1");
      await analysis.fill("G/B 1");
      await p.selectOption("[data-field=key]", { index: 2 });
      await p.selectOption("[data-field=grip-0-0]", { index: 1 });
      await longReplacement(analysis);
      await repeatedPrefix(analysis, async (selected) => {
        await p.click("#arrange [data-act=apply]");
        const label = await p.innerText(".laneGrid article:first-child > b");
        assert.match(label, selected ? /A\/C♯$/ : /G\/B$/);
      });
      await p.click("#arrange [data-act=apply]");
      assert.match(await p.innerText(".laneGrid article:first-child > b"), /A\/C♯$/);
      assert.equal(await p.locator("[data-field=grip-0-0]").evaluate((el) => el.selectedIndex), 1);
      await replaceRange(analysis, 0, 5, "G/B G/B");
      await p.click("#arrange [data-act=apply]");
      const routeNames = async () =>
        (await p.locator(".laneGrid").first().locator("article > b").allTextContents())
          .map((label) => label.split(" · ").at(-1));
      assert.deepEqual(await routeNames(), ["G/B", "G/B"]);
      await p.selectOption("[data-field=key]", { index: 0 });
      assert.deepEqual(await routeNames(), ["F/A", "F/A"]);
      await analysis.fill("");
      await analysis.fill("G/B G/B");
      await p.click(lang === "en" ? "[data-lang=zh-CN]" : "[data-lang=en]");
      await p.click("[data-lang=" + lang + "]");
      assert.equal(await p.locator("#arrange .maps > *").count(), 0);
      await p.click("#arrange [data-act=apply]");
      assert.deepEqual(await routeNames(), ["G/B", "G/B"]);
      await analysis.fill("1 G/B");
      await p.selectOption("[data-field=key]", { index: 2 });
      await p.selectOption("[data-field=grip-0-1]", { index: 1 });
      await composeQuality(analysis, async () => assert.equal(await p.locator(".laneGrid").count(), 2));
      assert.equal(await p.locator(".laneGrid").count(), 0);
      await p.click("#arrange [data-act=apply]");
      assert.match((await routeNames())[1], /A\/C♯$/);
      assert.equal(await p.locator("[data-field=grip-0-1]").evaluate((el) => el.selectedIndex), 1);
      await p.selectOption("[data-field=key]", { index: 0 });
      await partialHistory(analysis, p.locator("[data-field=key]"), async () => {
        await p.click("#arrange [data-act=apply]");
        await p.selectOption("[data-field=grip-0-0]", { index: 1 });
      }, async () => {
        await p.click("#arrange [data-act=apply]");
        for (const i of [0, 1])
          assert.equal(await p.locator(`[data-field=grip-0-${i}]`).evaluate((el) => el.selectedIndex), i);
      }, async () => {
        await p.click("#arrange [data-act=apply]");
        assert.deepEqual(await routeNames(), ["A/C♯"]);
      });
      await analysis.fill("G 5/7 4");
      await p.selectOption("[data-field=key]", { index: 2 });
      await p.selectOption("[data-field=grip-0-0]", { index: 1 });
      await removeRoot(analysis, "Delete", async (missing) => {
        await p.click("#arrange [data-act=apply]");
        if (missing) assert.equal(await p.locator(".laneGrid").count(), 0);
        else {
          assert.deepEqual(await routeNames(), ["A", "A/C♯", "G"]);
          assert.equal(await p.locator("[data-field=grip-0-0]").evaluate((el) => el.selectedIndex), 1);
        }
      });
      await replaceRange(analysis, 2, 2, "5");
      await p.click("#arrange [data-act=apply]");
      assert.deepEqual(await routeNames(), ["A", "A/C♯", "G"]);
      assert.equal(await p.locator("[data-field=grip-0-0]").evaluate((el) => el.selectedIndex), 1);
      await p.selectOption("[data-field=key]", { index: 0 });
      await analysis.fill("F");
      await p.click("#arrange [data-act=apply]");
      await p.selectOption("[data-field=grip-0-0]", { index: 1 });
      await prefixSlash(analysis);
      await p.click("#arrange [data-act=apply]");
      assert.equal(await p.locator(".laneGrid").count(), 0);
      await replaceRange(analysis, 2, 2, "7");
      await p.click("#arrange [data-act=apply]");
      assert.equal(await p.locator("[data-field=grip-0-1]").evaluate((el) => el.selectedIndex), 1);
      await analysis.fill("5/7 4");
      await p.click("#arrange [data-act=apply]");
      await p.selectOption("[data-field=grip-0-1]", { index: 1 });
      await removeBass(analysis);
      await p.click(lang === "en" ? "[data-lang=zh-CN]" : "[data-lang=en]");
      await p.click("[data-lang=" + lang + "]");
      assert.equal(await analysis.inputValue(), "5/ 4");
      await p.click("#arrange [data-act=apply]");
      assert.equal(await p.locator(".laneGrid").count(), 0);
      await analysis.focus();
      await analysis.evaluate((el) => el.setSelectionRange(2, 2));
      await analysis.press("6");
      await p.click("#arrange [data-act=apply]");
      assert.equal(await p.locator("[data-field=grip-0-1]").evaluate((el) => el.selectedIndex), 1);
      await p.click("#primary [data-page=play]");
      await key.selectOption({ index: 0 });
      let chosenC;
      await partialHistory(t, key, async () => {
        chosenC = await grip(0, 1);
      }, async () => {
        assert.notEqual(await grip(0), chosenC);
        assert.equal(await grip(1), chosenC);
      }, async () => assert.deepEqual(await names(), ["A/C♯"]));
      await t.fill("G/B");
      await key.selectOption({ index: 2 });
      assert.deepEqual(await names(), ["A/C♯"]);
      await grip(0, 1);
      await replaceRange(t, 0, 3, "G/B G/B");
      assert.deepEqual(await names(), ["G/B", "G/B"]);
      assert.equal(await grip(0), "-1,2,0,0,0,3");
      await key.selectOption({ index: 0 });
      assert.deepEqual(await names(), ["F/A", "F/A"]);
      await replaceRange(t, 0, 3, "G/B");
      assert.deepEqual(await names(), ["G/B", "F/A"]);
      await t.fill("");
      const plays = () => p.evaluate(
        () => JSON.parse(localStorage.getItem("anychord-activity-v1")).play.total,
      );
      const total = await plays();
      await t.pressSequentially("5/7");
      assert.equal(await plays(), total + 1);
      for (const invalid of ["1 5// 4", "1 /oops 4", "1 G/B/ 4", "1 /3m 4"]) {
        await t.fill(invalid);
        assert.deepEqual(await names(), ["C", "F"]);
        assert.equal(await p.locator(".chartError").count(), 1);
      }
      for (const token of ["性质不清", "组缺少级数", "开头。", "正确"]) {
        await t.fill("1 " + token + " 4");
        assert.deepEqual(await names(), ["C", "F"]);
        const error = p.locator(".chartError");
        assert.equal(await error.locator('[translate="no"]').textContent(), token);
        assert.equal(await error.locator("span").innerText(), lang === "en" ? "Check entry" : "检查此项");
        assert.equal(await error.getAttribute("title"), lang === "en"
          ? "Enter a chord name or a degree from 1 to 7."
          : "请输入和弦音名或一至七级。");
      }
      await t.fill("1 xyz 5/ 3m");
      assert.deepEqual(await names(), ["C", "Em"]);
      assert.equal(await p.locator(".chartError").count(), 2);
      if (lang === "en")
        assert.doesNotMatch(await p.innerText("#practice"), /[一-龥]/);
      await t.evaluate((el) => {
        el.dispatchEvent(new CompositionEvent("compositionstart"));
        el.value = "1大";
        el.dispatchEvent(new InputEvent("input", { isComposing: true }));
      });
      assert.equal(await tiles.count(), 2);
      await t.dispatchEvent("compositionend");
      assert.deepEqual(await names(), ["C"]);
      await t.fill("");
      assert.equal(await p.locator("#practiceGrid > *").count(), 0);
      await p.keyboard.insertText(sample);
      assert.deepEqual(await names(), expected);
      const digits = "1564".repeat(80);
      await t.fill(digits);
      const hiddenGrip = await grip(318, 1);
      await t.focus();
      await t.evaluate((el) => el.setSelectionRange(0, 0));
      await t.press("g");
      assert.equal(await tiles.count(), 0);
      await t.evaluate((el) => el.setSelectionRange(el.value.length, el.value.length));
      await t.press("Backspace");
      await t.press("Backspace");
      await historyStep(t, "historyUndo", "g" + digits.slice(0, -1), digits.length);
      await historyStep(t, "historyRedo", "g" + digits.slice(0, -2), digits.length - 1);
      await historyStep(t, "historyUndo", "g" + digits, digits.length + 1);
      await t.evaluate((el) => el.setSelectionRange(0, 0));
      await t.press("Delete");
      assert.equal(await tiles.count(), digits.length);
      assert.equal(await grip(318), hiddenGrip);
      for (const [chart, caret, remove] of [
        ["5/ | " + digits, digits.length + 5, "Backspace"],
        [digits + " | 5/", 0, "Delete"],
      ]) {
        await t.fill(chart);
        const middle = await tiles.nth(160).elementHandle();
        await t.evaluate((el, at) => el.setSelectionRange(at, at), caret);
        await t.press(remove);
        assert.equal(await tiles.count(), 319);
        await t.press("ControlOrMeta+z");
        assert.equal(await t.inputValue(), chart);
        assert.equal(await tiles.count(), 320);
        assert.equal(await middle.evaluate((el) => el.isConnected), true);
        await t.press("ControlOrMeta+Shift+z");
        assert.equal(await tiles.count(), 319);
        assert.equal(await middle.evaluate((el) => el.isConnected), true);
        assert.equal(await p.locator(".chartError bdi").textContent(), "5/");
        await middle.dispose();
      }
      await t.fill("1564\n".repeat(80));
      assert.equal(await tiles.count(), 320);
      await t.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
        el.setSelectionRange(el.value.length, el.value.length);
      });
      const scroll = await t.evaluate((el) => [el.scrollTop, window.scrollY]);
      await t.press("1");
      assert.deepEqual(
        await t.evaluate((el) => [el.scrollTop, window.scrollY]),
        scroll,
      );
      assert.equal(await tiles.count(), 321);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await p.clock.install();
      await p.evaluate(() => { Math.random = () => 0; });
      for (const mode of ["ear", "interval", "quality", "triad", "notes", "name", "shape"]) {
        await p.goto(previewUrl(mode));
        const ear = !["notes", "name", "shape"].includes(mode);
        const panel = ear ? "#listening" : "#memory";
        const label = p.locator(panel + " .actions strong").first();
        const next = p.locator(ear ? "#earNext" : "#another");
        await label.waitFor();
        const free = lang === "en" ? "Free practice · Unlimited questions" : "自由练习 · 不限题数";
        assert.equal(await label.innerText(), free);
        const toggle = p.locator(panel + " .roundMode");
        const controls = ear ? "#earAnswers button" : mode === "notes" ? "#pad button"
          : mode === "name" ? "#guess" : "#reverse button";
        const feedback = p.locator("#feedback");
        const reveal = p.locator("#reveal");
        const question = () => mode === "shape" ? p.innerText("#prompt")
          : p.getAttribute(mode === "notes" ? "#board [aria-current]" : "#guessDiagram", "aria-label");
        async function checkManualPractice() {
          if (ear) {
            const choices = p.locator("#earAnswers button:enabled");
            const earFeedback = p.locator("#earFeedback");
            await p.click("#earPlay");
            await choices.first().waitFor();
            const unanswered = await earFeedback.innerText();
            for (const retry of [false, true]) {
              if (retry) {
                await choices.nth(1).click();
                await p.clock.fastForward(8000);
                assert.equal(await earFeedback.innerText(),
                  lang === "en" ? "Try again. First attempt recorded." : "再选一次，首答已记录。", mode);
                assert(await next.isDisabled());
              }
              await choices.first().click();
              await p.clock.fastForward(8000);
              assert.match(await earFeedback.innerText(), /✓/);
              assert(await next.isEnabled());
              await next.click();
              await choices.first().waitFor();
              assert(await next.isDisabled());
              assert.equal(await earFeedback.innerText(), unanswered, mode);
              assert.equal(await label.innerText(), free);
            }
            return;
          }
          const before = await question();
          await reveal.click();
          const explanation = await feedback.innerText();
          assert.match(explanation, /已揭晓，计入错题|Revealed. Added to review/);
          await p.clock.fastForward(8000);
          assert.equal(await label.innerText(), free);
          assert.equal(await feedback.innerText(), explanation, mode);
          assert(await reveal.isDisabled());
          if (mode === "notes") {
            await p.locator("#pad button").getByText("C", { exact: true }).click();
            assert.equal(await feedback.innerText(), explanation);
          } else assert.equal(await p.locator(controls + ":enabled").count(), 0, mode);
          await next.click();
          assert.notEqual(await question(), before, mode);
          assert.equal(await feedback.innerText(), "");
          assert(await reveal.isEnabled());
          assert(await p.locator(controls).first().isEnabled());
        }
        async function switchMode() {
          const before = ear ? null : await question();
          await toggle.click();
          if (!ear) assert.notEqual(await question(), before, mode);
        }
        await checkManualPractice();
        await switchMode();
        if (ear) await p.click("#earPlay");
        // Six questions like the slash drill. A fixed draw starts with
        // the first ear choice, open E, C major and the last shape.
        for (let n = 1; n <= 6; n++) {
          const progress = n + " / 6";
          assert.equal(await label.innerText(), progress, mode);
          if (ear) {
            await p.locator("#earAnswers button:enabled").nth(n === 1 ? 0 : 1).click();
          } else if (mode === "name") {
            await p.fill("#guess", n === 1 ? "C" : "xyz");
            await p.click("#submitGuess");
          } else if (mode === "notes") {
            await p.locator("#pad button").getByText(n === 1 ? "E" : "C", { exact: true }).click();
          } else {
            await p.locator("#reverse button").nth(n === 1 ? 3 : 0).click();
          }
          if (n <= 2) {
            if (ear) assert.equal(await next.isEnabled(), n === 1);
            else assert.equal((await p.innerText("#feedback")).includes("✓"), n === 1, mode);
            const delay = n === 2 ? 5200 : mode === "notes" ? 1600 : 3600;
            await p.clock.fastForward(delay - 300);
            assert.equal(await label.innerText(), progress, mode);
            if (ear) {
              await replayDuringFeedback(p, p.locator("#earPlay"), delay, n === 2);
              assert.equal(await label.innerText(), progress, mode);
            }
            await p.clock.fastForward(500);
          } else await p.clock.fastForward(6000);
        }
        const done = lang === "en" ? "Finished" : "已完成";
        assert.equal(await label.innerText(), done, mode);
        await p.clock.fastForward(15000);
        assert.equal(await label.innerText(), done, mode);
        assert.equal(await p.locator(controls + ":enabled").count(), 0, mode);
        assert.equal(await next.innerText(), lang === "en" ? "Practice again" : "再练一次");
        await next.click();
        assert.equal(await label.innerText(), "1 / 6", mode);
        await p.locator(controls + ":enabled").first().waitFor();
        await switchMode();
        assert.equal(await label.innerText(), free);
        if (mode === "notes") {
          const firstFret = await question();
          await p.locator("#pad button").getByText("F", { exact: true }).click();
          assert.match(await feedback.innerText(), /✓/);
          await p.clock.fastForward(8000);
          assert.notEqual(await question(), firstFret);
          assert.equal(await feedback.innerText(), "");
        }
        await checkManualPractice();
        if (mode === "triad" || mode === "shape") {
          await p.click(panel + " [data-page=quest]");
          await p.waitForSelector("#quest:visible");
        }
      }
      assert.deepEqual(errors, []);
      console.log(lang, width, gap, "live chart OK");
      await p.close();
    }
} finally {
  await browser.close();
}
