import { chromium } from "playwright";
import assert from "node:assert/strict";
import { replayDuringFeedback } from "./replay-test.js";
import { previewUrl } from "./preview-url.js";
import { lessons, stages } from "./quest-lessons.js";

const openA = [45, 52, 57, 61, 64];
const openAm = [45, 52, 57, 60, 64];
const major = { answer: "major", wrong: "m", target: "h1:A:major:-:0", midi: [45, 49, 52] };
const minor = { answer: "m", wrong: "major", target: "h1:A:m:-:0", midi: [45, 48, 52] };
const toA = { answer: "2-2", wrong: "2-1", target: "h1:A:major:m:3", midi: openA };
const toAm = { answer: "2-1", wrong: "2-2", target: "h1:A:m:major:3", midi: openAm };
const harmony = {
  color: [major, minor, major],
  build: [
    { answer: "3-2", wrong: "3-3", target: "h1:A:major:-:2", midi: openA },
    { answer: "2-2", wrong: "2-3", target: "h1:A:major:-:3", midi: openA },
    { answer: "1-0", wrong: "1-1", target: "h1:A:major:-:4", midi: openA },
  ],
  transform: [toA, toAm, toA],
};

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
            best: {
              light2: 1,
              ...Object.fromEntries(stages.slice(0, -1).map((m) => [m + 1, 1])),
            },
            xp: 0,
          }),
        );
      },
      { stages, lang },
    );
    await p.clock.install();
    await p.reload();
    const click = (s) => (width === 360 ? p.tap(s) : p.click(s));
    await p.evaluate(() => {
      Math.random = () => 0;
      window.tones = [];
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.tones.push(this.frequency.value);
        return start.apply(this, args);
      };
    });
    const history = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("anychord-quests-v1")).history);
    const ready = () => p.waitForSelector(".questMount:not([data-feedback])");
    const checkPlayback = async (mode, skip) => {
      const board = stages.indexOf(mode) < 5;
      const attr = board ? "data-action" : "data-qh";
      const control = (name) => `[${attr}="${name}"]`;
      const state = () =>
        p.evaluate(() => [
          localStorage.getItem("anychord-quests-v1"),
          document.querySelector("#quest>h2").textContent,
          document.querySelector(".questLoot").textContent,
        ]);
      const settled = await state();
      const listen = async (selector) => {
        await p.evaluate(() => {
          window.tones = [];
        });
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
        await p.evaluate(() =>
          document.querySelector("[data-action=next]")?.click(),
        );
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
      await click(action("skip"));
      await map();
      // Advance feedback timers explicitly, independent of tap and audio latency.
      await p.clock.pauseAt(new Date(await p.evaluate(() => Date.now() + 10000)));
      for (const outcome of ["wrong", "skip", "correct"]) {
        const skip = outcome === "skip",
          correct = outcome === "correct";
        const before = (await history()).length;
        let attempts = 0;
        await p.evaluate(() => (tones.length = 0));
        await start();
        for (let n = 0; n < total; n++) {
          await ready();
          await p.waitForFunction(() => tones.length > 0);
          assert.equal(
            await p.locator(".questMeter progress").evaluate((e) => e.value),
            n,
          );
          assert.equal(await p.locator(action("next")).count(), 0);
          if (!board)
            assert.deepEqual(
              await p.evaluate(() =>
                tones.map((hz) => Math.round(69 + 12 * Math.log2(hz / 440))),
              ),
              harmony[mode][n].midi,
            );
          if (skip) {
            await click(action("skip"));
            attempts++;
          } else {
            let selectors;
            if (board) {
              selectors = await p.evaluate(
                ({ correct, mode }) => {
                  const target = Math.round(
                    69 + 12 * Math.log2(tones.at(-1) / 440),
                  );
                  return [...document.querySelectorAll(".qb-neck button")]
                    .filter((c) => {
                      const d =
                        [0, 64, 59, 55, 50, 45, 40][c.dataset.string] +
                        Number(c.dataset.fret) -
                        target;
                      return (
                        correct ===
                        (["octave", "interval"].includes(mode)
                          ? d === 0
                          : d % 12 === 0)
                      );
                    })
                    .map(
                      (c) =>
                        `[data-string="${c.dataset.string}"][data-fret="${c.dataset.fret}"]`,
                    );
                },
                { mode, correct },
              );
              if (!correct || mode !== "all") selectors = selectors.slice(0, 1);
            } else {
              const { answer, wrong } = harmony[mode][n];
              selectors = [action("answer-" + (correct ? answer : wrong))];
            }
            assert(selectors.length);
            for (const selector of selectors) {
              await click(selector);
              attempts++;
              await p.evaluate((s) => document.querySelector(s).click(), selector);
              if (selector !== selectors.at(-1))
                assert.equal(await p.locator(".questMount[data-feedback]").count(), 0);
            }
            if (!correct)
              assert(
                await p
                  .locator(board ? "[data-state=hit]" : ".qh-right")
                  .count(),
              );
          }
          const pending = p.locator(".questMount[data-feedback]");
          assert.equal(await pending.count(), 1);
          const delay = correct ? 600 : 1350;
          const replay = n === 0 ? action("play")
            : board ? action(skip || n === 1 ? "ref" : "compare")
            : mode === "color" ? action("compare-major")
            : mode === "transform" ? action("before")
            : '[data-qh^="note-"]';
          await p.clock.fastForward(delay - 300);
          await p.evaluate(() => (tones.length = 0));
          await p.locator(replay).first().evaluate((button) => button.click());
          await p.waitForFunction(() => tones.length > 0);
          await p.clock.fastForward(delay - 200);
          assert.equal(await pending.count(), 1);
          if (n === 0) {
            await replayDuringFeedback(p, p.locator(replay).first(), delay, !correct);
            assert.equal(await pending.count(), 1);
          }
          await p.evaluate(() => (tones.length = 0));
          await p.clock.fastForward(250);
          assert.equal(await pending.count(), 0);
        }
        await p.waitForSelector("#quest>h2[data-saved]");
        const state = await p.evaluate(() =>
          JSON.parse(localStorage.getItem("anychord-quests-v1")),
        );
        const events = state.history.slice(before);
        assert.equal(events.length, attempts);
        if (!board)
          assert.deepEqual(
            events.map((e) => e.target),
            harmony[mode].map((q) => q.target),
          );
        assert(events.every((e) => e.correct === correct));
        if (!correct)
          assert(
            events.every((e) =>
              state.pending.some(
                (item) =>
                  item.event.mode === mode && item.event.target === e.target,
              ),
            ),
          );
        assert.match(await p.innerText("#quest>h2"), correct ? /★★★/ : /☆☆☆/);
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
        if (mode === "transform" && !correct)
          assert(
            await p.isDisabled(
              ".questGrid article:last-child button:nth-of-type(2)",
            ),
          );
      }
      await p.clock.resume();
      console.log(width, mode, "automatic hits, misses, skip and exit passed");
    }
    const rapidCollection = async (miss) => {
      await p.waitForSelector(".qb-neck button");
      await p.evaluate((miss) => {
        const tap = (string, fret) =>
          document.querySelector(`[data-string="${string}"][data-fret="${fret}"]`).click();
        tap(6, 0);
        tap(6, 0);
        if (miss) tap(6, 1);
        else {
          tap(4, 2);
          tap(2, 5);
          tap(1, 0);
        }
      }, miss);
      assert.equal(await p.locator(".questMount[data-feedback]").count(), 1);
      assert.equal(await p.locator('[data-state="hit"]').count(), 4);
    };
    for (const [mode, miss] of [["light"], ["build"], ["all", true], ["all", false]]) {
      await click(".questTools button:nth-child(3)");
      const item = p
        .locator(".questMount [data-qh]")
        .filter({
          hasText: lessons[mode][lang === "en" ? 1 : 0],
        })
        .first();
      if (width === 360) await item.tap();
      else await item.click();

      const before = (await history()).length;
      if (mode === "all") await rapidCollection(miss);
      else {
        const board = mode === "light";
        await click(board ? "[data-action=hint]" : "[data-qh=hint]");
        await click(board ? '[data-state="hint"]' : "button:has(.qh-right)");
      }
      await p.waitForSelector("#quest>h2[data-saved]");
      if (mode === "all")
        assert.deepEqual(
          (await history()).slice(before).map((e) => [e.string, e.fret, e.correct]),
          miss
            ? [[6, 0, true], [6, 1, false]]
            : [[6, 0, true], [4, 2, true], [2, 5, true], [1, 0, true]],
        );
      await checkPlayback(mode, false);
      await click("#quest>.earBar button");
    }
    await p.evaluate(() => {
      Math.random = () => 0;
    });
    for (const [mode, string, fret] of [
      ["octave", 4, 2],
      ["interval", 6, 4],
      ["all", 4, 2],
    ]) {
      await click(
        `.questGrid article:nth-child(${stages.indexOf(mode) + 1}) button`,
      );
      await click("#quest>button");
      const checkLink = async () => {
        const endpoints = await p.evaluate(() => {
          // ResizeObserver can replace the path between locator resolution and evaluation.
          const path = document.querySelector(".pitch-link path");
          const matrix = path.getScreenCTM();
          return [0, path.getTotalLength()].map((distance) => {
            const point = path
              .getPointAtLength(distance)
              .matrixTransform(matrix);
            const slot = [...document.querySelectorAll(".qb-neck .slot")].find(
              (cell) => {
                const rect = cell.getBoundingClientRect();
                return (
                  rect.left < point.x &&
                  point.x < rect.right &&
                  rect.top < point.y &&
                  point.y < rect.bottom
                );
              },
            );
            return slot && [+slot.dataset.course, +slot.dataset.position];
          });
        });
        assert.deepEqual(
          endpoints,
          [
            [6, 0],
            [string, fret],
          ],
          mode,
        );
      };
      if (mode === "all") await rapidCollection(true);
      else await click('[data-string="6"][data-fret="1"]');
      await checkLink();
      await click("[data-action=flip]");
      await checkLink();
      await p.setViewportSize({
        width: width === 360 ? 620 : 480,
        height: 800,
      });
      // The installed clock can run animation frames before layout. Wait for
      // the browser's resize delivery so the board has redrawn its link.
      await p.locator(".qb-neck").evaluate(
        (neck) => new Promise((resolve) => {
          const observer = new ResizeObserver(() => {
            observer.disconnect();
            resolve();
          });
          observer.observe(neck);
        }),
      );
      await checkLink();
      await p.setViewportSize({ width, height: 800 });
      assert.equal(await p.getAttribute(".qb-last", "data-fret"), "1");
      if (mode !== "all") {
        await ready();
        await click("[data-action=skip]");
        await checkLink();
        assert(await p.isHidden("[data-action=compare]"));
      }
      await click("#quest>.earBar button");
    }
    await p.waitForTimeout(1500);
    assert.equal(await p.locator(".questGrid").count(), 1);
    // Switching language during feedback must cancel the scheduled sound and transition.
    await click(".questGrid article:first-child button");
    await click("#quest>button");
    await click("[data-action=skip]");
    await click('[data-lang="' + (lang === "en" ? "zh-CN" : "en") + '"]');
    await p.evaluate(() => (tones.length = 0));
    await p.waitForTimeout(1500);
    assert.equal(await p.evaluate(() => tones.length), 0);
    assert.equal(await p.locator(".questGrid").count(), 1);
    await click('[data-lang="' + lang + '"]');
    for (const level of [2, 3]) {
      await click(
        `.questGrid article:first-child button:nth-of-type(${level})`,
      );
      await click("#quest>button");
      for (let n = 0; n < 3; n++) {
        if (n) await ready();
        await click("[data-action=skip]");
      }
      await p.waitForSelector("#quest>h2[data-saved]");
      await click("#quest>.questTools button:first-child");
      const expected =
        level === 2
          ? lang === "en"
            ? "Light up notes 3"
            : "点亮音名 3"
          : lang === "en"
            ? "Find every match 1"
            : "找齐同名音 1";
      assert.equal(await p.innerText("#quest h1"), expected);
      await click("#quest>.earBar button");
    }
    await click(".questGrid article:first-child button:nth-of-type(3)");
    await click("#quest>button");
    await click('[data-string="6"][data-fret="0"]');
    for (let n = 0; n < 2; n++) {
      await ready();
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
