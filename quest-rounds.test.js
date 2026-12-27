import { chromium } from "playwright";
import assert from "node:assert/strict";
import { previewUrl } from "./preview-url.js";
import { lessons, stages } from "./quest-lessons.js";

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, lang] of [
    [360, "en"],
    [1280, "zh-CN"],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height: 800 },
      isMobile: width === 360,
      hasTouch: width === 360,
    });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(previewUrl("quest"));
    await p.evaluate(
      ({ stages, lang }) => {
        localStorage.setItem("anychord-language", lang);
        localStorage.setItem(
          "anychord-quests-v1",
          JSON.stringify({
            history: [],
            best: { light2: 1, ...Object.fromEntries(stages.slice(0, -1).map((m) => [m + 1, 1])) },
            xp: 0,
          }),
        );
      },
      { stages, lang },
    );
    await p.reload();
    const click = (s) => (width === 360 ? p.tap(s) : p.click(s));
    await p.evaluate(() => {
      window.tones = [];
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.tones.push(this.frequency.value);
        return start.apply(this, args);
      };
    });
    const checkPlayback = async (mode, skip) => {
      const board = stages.indexOf(mode) < 5;
      const attr = board ? "data-action" : "data-qh";
      const control = name => `[${attr}="${name}"]`;
      const state = () => p.evaluate(() => [
        localStorage.getItem("anychord-quests-v1"),
        document.querySelector("#quest>h2").textContent,
        document.querySelector(".questLoot").textContent,
      ]);
      const settled = await state();
      const listen = async selector => {
        await p.evaluate(() => { window.tones = []; });
        await click(selector);
        await p.waitForFunction(() => window.tones.length > 0);
        return p.evaluate(() => window.tones.length);
      };
      await listen(control("play"));
      if (mode !== "color") await click(control("flip"));
      if (board) {
        assert.equal(await listen(control("ref")), 1);
        if (!skip) assert.equal(await listen(control("compare")), 1);
      } else if (mode === "color") {
        assert.equal(await listen(control("compare-major")), 3);
      } else {
        if (mode === "transform") await listen(control("before"));
        assert.equal(await listen('[data-qh^="note-"]'), 1);
      }
      await click(control("stop"));
      assert(await p.isHidden(control("next")));
      if (board)
        await p.evaluate(() => document.querySelector("[data-action=next]")?.click());
      assert(await p.isHidden(control("skip")));
      assert(await p.isHidden(control("hint")));
      assert.deepEqual(await state(), settled);
    };
    for (const [index, mode] of stages.entries()) {
      const board = index < 5,
        total = mode === "all" ? 2 : 3;
      const action = (name) =>
        board ? '[data-action="' + name + '"]' : '[data-qh="' + name + '"]';
      const start = async () => {
        await click(".questGrid article:nth-child(" + (index + 1) + ") button");
        await click("#quest>button");
        await p.waitForSelector(action("skip"));
      };
      const map = async () => {
        await click("#quest>.earBar button");
        await p.waitForSelector(".questGrid");
      };
      await start();
      await map();
      for (const skip of [false, true]) {
        await start();
        for (let n = 0; n < total; n++) {
          assert.equal(
            await p.locator(".questMeter progress").evaluate((e) => e.value),
            n,
          );
          if (skip) await click(action("skip"));
          else {
            if (mode === "color") {
              await click(action("play"));
              await p.waitForSelector('[data-qh^="answer-"]:enabled');
            }
            await click(action("hint"));
            await p.evaluate(
              ({ board, mode }) => {
                const cells = () => [
                  ...document.querySelectorAll(
                    board ? ".qb-neck button" : '[data-qh^="answer-"]:enabled',
                  ),
                ];
                const right = (b) =>
                  board
                    ? b.dataset.state === "hint"
                    : b.matches(".qh-right") || !!b.querySelector(".qh-right");
                const wrong = () => cells().find((b) => !right(b));
                if (!wrong()) throw Error(mode);
                wrong().click();
                wrong().click();
                const targets = cells().filter(right);
                if (!targets.length) throw Error("no match " + mode);
                for (const cell of targets) {
                  cell.click();
                  if (mode !== "all") break;
                }
              },
              { board, mode },
            );
            if (mode === "octave")
              assert.equal(await p.locator(".pitch-link").count(), 1);
          }
          if (n < total - 1) await click(action("next"));
        }
        await p.waitForSelector("#quest>h2[data-saved]");
        assert.equal(await p.locator(".questLoot span").count(), total);
        await checkPlayback(mode, skip);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        if (lang === "en")
          assert.doesNotMatch(await p.innerText("#quest"), /\p{Script=Han}/u);
        if (skip) {
          const actions = p.locator("#quest>.questTools button");
          if (mode === "transform") {
            assert.equal(await actions.count(), 2);
          } else {
            assert.equal(await actions.count(), 3);
            await click("#quest>.questTools button:first-child");
            assert.match(await p.innerText("#quest h1"), / 1$/);
          }
        }
        await map();
        if (mode === "transform")
          assert(await p.isDisabled(".questGrid article:last-child button:nth-of-type(2)"));
      }
      console.log(width, mode, "retry, completion, skip and exit passed");
    }
    for (const mode of ["light", "build"]) {
      await click(".questTools button:nth-child(3)");
      const item = p.locator(".questMount [data-qh]").filter({
        hasText: lessons[mode][lang === "en" ? 1 : 0],
      }).first();
      if (width === 360) await item.tap();
      else await item.click();
      const board = mode === "light";
      await click(board ? "[data-action=hint]" : "[data-qh=hint]");
      await click(board ? '[data-state="hint"]' : 'button:has(.qh-right)');
      await p.waitForSelector("#quest>h2[data-saved]");
      await checkPlayback(mode, false);
      await click("#quest>.earBar button");
    }
    await p.evaluate(() => { Math.random = () => 0; });
    for (const [mode, string, fret] of [
      ["octave", 4, 2],
      ["interval", 6, 4],
      ["all", 4, 2],
    ]) {
      await click(`.questGrid article:nth-child(${stages.indexOf(mode) + 1}) button`);
      await click("#quest>button");
      const checkLink = async () => {
        const endpoints = await p.evaluate(() => {
          // ResizeObserver can replace the path between locator resolution and evaluation.
          const path = document.querySelector(".pitch-link path");
          const matrix = path.getScreenCTM();
          return [0, path.getTotalLength()].map((distance) => {
            const point = path.getPointAtLength(distance).matrixTransform(matrix);
            const slot = [...document.querySelectorAll(".qb-neck .slot")].find((cell) => {
              const rect = cell.getBoundingClientRect();
              return rect.left < point.x && point.x < rect.right &&
                rect.top < point.y && point.y < rect.bottom;
            });
            return slot && [+slot.dataset.course, +slot.dataset.position];
          });
        });
        assert.deepEqual(endpoints, [[6, 0], [string, fret]], mode);
      };
      if (mode === "all") await click('[data-string="6"][data-fret="0"]');
      await click('[data-string="6"][data-fret="1"]');
      await click("[data-action=skip]");
      await checkLink();
      await click("[data-action=flip]");
      await checkLink();
      await p.setViewportSize({ width: width === 360 ? 620 : 480, height: 800 });
      await p.evaluate(() => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      await checkLink();
      await p.setViewportSize({ width, height: 800 });
      assert.equal(await p.getAttribute(".qb-last", "data-fret"), "1");
      if (mode !== "all") {
        await click("[data-action=next]");
        await click("[data-action=skip]");
        await checkLink();
        assert(await p.isHidden("[data-action=compare]"));
      }
      await click("#quest>.earBar button");
    }
    for (const level of [2, 3]) {
      await click(`.questGrid article:first-child button:nth-of-type(${level})`);
      await click("#quest>button");
      for (let n = 0; n < 3; n++) {
        if (n) await click("[data-action=next]");
        await click("[data-action=skip]");
      }
      await p.waitForSelector("#quest>h2[data-saved]");
      await click("#quest>.questTools button:first-child");
      const expected = level === 2
        ? (lang === "en" ? "Light up notes 3" : "点亮音名 3")
        : (lang === "en" ? "Find every match 1" : "找齐同名音 1");
      assert.equal(await p.innerText("#quest h1"), expected);
      await click("#quest>.earBar button");
    }
    await click(".questGrid article:first-child button:nth-of-type(3)");
    await click("#quest>button");
    await click('[data-string="6"][data-fret="0"]');
    for (let n = 0; n < 2; n++) {
      await click("[data-action=next]");
      await click("[data-action=skip]");
    }
    await p.waitForSelector("#quest>h2[data-saved]");
    await click("#quest>.questTools button:first-child");
    assert.equal(
      await p.innerText("#quest h1"),
      lang === "en" ? "Find every match 1" : "找齐同名音 1",
    );
    assert.equal(await p.locator(".questMount").count(), 0);
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
