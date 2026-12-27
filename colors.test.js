import assert from "node:assert/strict";
import { chromium } from "playwright";
import { previewUrl } from "./preview-url.js";
import { choices, grip, lanes, fixed, written } from "./color-model.js";
import { types } from "./music.js";
import { curriculum } from "./color-lessons.js";

assert.deepEqual(fixed("add9"), [48, 52, 55, 62]);
assert.deepEqual(fixed("dim7"), [48, 51, 54, 57]);
assert.equal(written(59, { 11: "C♭" }), "C♭4");
assert.equal(written(60, { 0: "B♯" }), "B♯3");
let count = 0;
for (let root = 0; root < 12; root++)
  for (const type of Object.keys(types)) {
    const list = choices(root, type);
    assert(list.length > 1);
    list.forEach((v, i) => {
      const notes = v.f
        .flatMap((f, j) => (f < 0 ? [] : [[40, 45, 50, 55, 59, 64][j] + f]))
        .sort((a, b) => a - b);
      const g = grip([root, type, i]);
      assert.deepEqual(g.notes, notes);
      assert(
        notes.every((n) => types[type].slice(2).includes((n - root) % 12)),
      );
      assert.deepEqual(
        lanes(g)
          .slice(1)
          .filter((n) => n != null),
        notes,
      );
      assert.equal(
        lanes(g)[0],
        notes.find((n) => n % 12 === root),
      );
      count++;
    });
  }
console.log(count, "grips");
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 1360]) {
    const p = await browser.newPage({
      viewport: { width, height: 800 },
      hasTouch: width < 500,
      isMobile: width < 500,
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      const start = OscillatorNode.prototype.start;
      window.played = [];
      OscillatorNode.prototype.start = function (...args) {
        window.played.push(
          Math.round(69 + 12 * Math.log2(this.frequency.value / 440)),
        );
        return start.apply(this, args);
      };
    });
    await p.goto(previewUrl("arrange"));
    const act = (name) =>
      p.locator('#arrange [data-act="' + name + '"]').click();
    const set = (name, index) =>
      p.selectOption('#arrange [data-field="' + name + '"]', { index });
    const check = async (en) => {
      const text = await p.innerText("#arrange");
      if (en)
        assert.deepEqual(
          text.split("\n").filter((line) => /[一-龥]/.test(line)),
          [],
        );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      assert.deepEqual(errors, []);
    };
    for (const en of [false, true]) {
      await p.click(en ? "[data-lang=en]" : "[data-lang=zh-CN]");
      await act("tab0");
      const groups = curriculum((a, b) => (en ? b : a));
      assert.equal(groups.length, 10);
      const lessons = groups.flatMap((g) => g[1]);
      assert.equal(lessons.length, 40);
      for (const [i, row] of lessons.entries()) {
        await set("lesson", i);
        await p.locator("#arrange details").last().locator("summary").click();
        assert((await p.innerText("#arrange")).includes(row[4]));
        await check(en);
      }
      await set("lesson", 0);
      await p.evaluate(() => (played.length = 0));
      await act("play0");
      await p.waitForFunction(() => played.length === 3);
      assert.deepEqual(await p.evaluate(() => played), [48, 52, 55]);
      await act("x");
      await act("answer0");
      await act("complete");
      await p.reload();
      assert.equal(
        await p.locator("[data-field=lesson]").evaluate((e) => e.selectedIndex),
        1,
      );
      await act("tab2");
      await act("copy");
      await act("x");
      for (let i = 0; i < 3; i++) await act("answer0");
      assert.match(await p.innerText(".result"), /\/ 3/);
      await check(en);
      await act("tab3");
      const cards = p.locator(".laneGrid").nth(1).locator("article");
      assert.match(await cards.nth(0).innerText(), /C\/E/);
      for (const token of ["↓D3", "→G3", "↓B3", "↑G4"])
        assert((await cards.nth(1).innerText()).includes(token));
      await p.evaluate(() => (played.length = 0));
      await act("play-1-1");
      await p.waitForFunction(() => played.length === 4);
      assert.deepEqual(await p.evaluate(() => played), [50, 55, 59, 67]);
      await set("grip-1-1", 0);
      await p.fill("#arrange textarea", "2m7 5(7) 1maj7");
      await act("apply");
      await set("key", 2);
      assert.match(await p.innerText(".maps"), /Em7/);
      await check(en);
      await act("tab4");
      for (let i = 0; i < 8; i++) {
        await set("ctx1", i);
        await act("style");
        await check(en);
      }
      await act("tab5");
      for (let i = 0; i < 6; i++) {
        await set("ctx0", i);
        await act("suggest");
        await p.fill("#arrange textarea", "<b>my reason</b>");
        await act("evaluate");
        assert.equal(await p.locator("#arrange li").count(), 6);
        await check(en);
      }
      await act("up");
      await act("save");
      await check(en);
      assert.equal(
        await p.locator(".savedNote").first().innerText(),
        "<b>my reason</b>",
      );
      await act("open0");
      assert.equal(await p.inputValue("#arrange textarea"), "<b>my reason</b>");
      await p.click("#primary [data-page=play]");
      await p.fill("#practiceForm textarea", "1564");
      await p.click("#practiceForm [type=submit]");
      await p.click("#practiceGrid button");
      await p.selectOption("#gripDialog select", { index: 1 });
      await p.click("#dismiss");
      await p.click("#practice [data-page=arrange]");
      assert.match(
        await p.locator(".laneGrid article").first().innerText(),
        /C/,
      );
      await check(en);
      console.log(width, en ? "EN" : "ZH", "40 lessons, audio, tools OK");
    }
    await p.close();
  }
} finally {
  await browser.close();
}
