import assert from "node:assert/strict";
import { routeFixture } from "./quest-fixture.js";
import { chromium } from "playwright";
import {
  questions,
  reviews,
  stats,
  voicing,
  rootMidi,
} from "./quest-harmony-model.js";
import { recommendLevel } from "./quest-harmony.js";
import { types } from "./music.js";

for (const level of [1, 2, 3]) {
  for (const mode of ["build", "transform", "color"]) {
    const pool = questions(mode, level);
    assert(pool.length);
    if (mode === "color") assert.equal(pool.length, [6, 11, 20][level - 1]);
    assert.equal(new Set(pool.map((q) => q.target)).size, pool.length);
    for (const { root, quality, notes, source, index } of pool) {
      assert.deepEqual(
        new Set(notes.map((n) => (n.midi - rootMidi(root) + 12) % 12)),
        new Set(types[quality].slice(2)),
      );
      assert(notes.every((n) => n.fret <= 4 && n.note && n.degree));
      if (mode === "transform") {
        const other = voicing(root, source);
        assert.deepEqual(
          notes.flatMap((n, i) => (n.midi === other[i].midi ? [] : [i])),
          [index],
        );
      }
    }
  }
}
const event = {
  mode: "build",
  level: 1,
  target: "h1:A:major:-:1",
  string: 4,
  fret: 2,
  correct: false,
  hinted: false,
  ms: 3000,
  at: 1000,
};
const hit = { ...event, correct: true, at: 2000 };
const latestMiss = reviews([{ ...event, at: 3000 }]);
assert.deepEqual(reviews([hit], latestMiss), latestMiss);
assert.equal(reviews([hit]).length, 0);
assert.equal(reviews([event, hit])[0].due, 602000);
assert.equal(reviews([event, hit, { ...hit, at: 603000 }])[0].due, 87003000);
assert.equal(
  reviews([event, hit, { ...hit, hinted: true, at: 604000 }])[0].stage,
  0,
);
assert.equal(stats([hit, event]).accuracy, 0.5);
for (const [n, l] of [
  [0, 1],
  [5, 2],
  [10, 3],
])
  assert.equal(recommendLevel(Array(n).fill(hit), "build"), l);
for (const attrs of [{ ms: 12000 }, { hinted: true }, { correct: false }])
  assert.equal(
    recommendLevel(Array(12).fill({ ...hit, ...attrs }), "build"),
    1,
  );

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, lang] of [
    [360, "zh"],
    [360, "en"],
    [1280, "zh"],
    [1280, "en"],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 820 } });
    page.setDefaultTimeout(2000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const origin = await routeFixture(page);
    await page.route(origin + "/", async (route) => {
      return route.fulfill({
        contentType: "text/html",
        body: '<!doctype html><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/quest-harmony.css"><section id="listening"></section>',
      });
    });
    await page.route(origin + "/quest-board.js", async (route) => {
      return route.fulfill({
        contentType: "text/javascript",
        body: "export function mountBoard(el,ctx){window.restored=ctx.retry;return ()=>window.cleaned=true;}",
      });
    });
    await page.goto(origin + "/");
    if (width === 1280 && lang === "en") {
      const peaks = await page.evaluate(async () => {
        const { exercise, setListeningVolume, silence } = await import("./sound.js");
        AudioParam.prototype.cancelAndHoldAtTime = undefined;
        const ctx = new OfflineAudioContext(1, 24000, 48000);
        setListeningVolume(100);
        exercise(ctx, [[40, 47, 52]]);
        const adjust = ctx.suspend(0.1);
        const stop = ctx.suspend(0.25);
        const output = ctx.startRendering();
        await adjust;
        setListeningVolume(20);
        await ctx.resume();
        await stop;
        silence();
        await ctx.resume();
        const samples = (await output).getChannelData(0);
        return [0.04, 0.15, 0.3].map(time => {
          const start = time * ctx.sampleRate;
          return Math.max(...samples.slice(start, start + 2400).map(Math.abs));
        });
      });
      assert(peaks[0] > 0.1 && peaks[1] > 0 && peaks[1] < peaks[0] / 2);
      assert.equal(peaks[2], 0);
    }
    await page.evaluate(
      async ({ lang, event }) => {
        const { reviews } = await import("./quest-harmony-model.js");
        const { mountHarmony } = await import("./quest-harmony.js");
        window.events = [];
        window.plays = [];
        window.mount = (mode, history = [], retry = null) => {
          window.dispose?.();
          window.result = null;
          window.stops = 0;
          window.dispose = mountHarmony(document.querySelector("section"), {
            mode,
            level: retry?.level || 3,
            lang,
            history,
            pending: reviews(history),
            retry,
            play: (notes, onPlayed) => {
              plays.push(notes);
              window.played = onPlayed;
            },
            stop: () => window.stops++,
            locked: () => !!window.result,
            resolve: (...args)=>window.result=args,
            finish: () => (window.finished = true),
            record: (e) => events.push(e),
          });
        };
        mount("review", [event]);
      },
      { lang, event },
    );
    const click = (k) => page.click('[data-qh="' + k + '"]');
    const checkListening = async (actions, expected) => {
      const before = await page.evaluate(() => [plays.length, events.length, stops]);
      const feedback = await page.innerText(".qh-feedback");
      for (const action of actions) await click(action);
      await click("stop");
      assert.deepEqual(await page.evaluate(n =>
        [plays.slice(n), events.length, stops], before[0]),
        [expected, before[1], before[2] + 1]);
      assert.equal(await page.innerText(".qh-feedback"), feedback);
    };
    const check = async () => {
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      const content = await page.innerText("body");
      assert.equal(/[\u4e00-\u9fff]/.test(content), lang === "zh");
    };
    assert((await page.innerText('[data-qh="0"]')).includes(lang === "zh" ? "构建和弦" : "Build chords"));
    await click("0");
    await check();
    await click("hint");
    await click("answer-4-2");
    await checkListening(["play", "note-52"], [[45,52,57,61,64], [52]]);
    assert.equal(await page.locator('[data-qh^="note-"]').count(), 5);
    assert.deepEqual(
      await page.evaluate(() =>
        events.map((e) => [e.target, e.hinted, e.correct]),
      ),
      [[event.target, true, true]],
    );
    assert.equal(await page.locator("[data-qh=next]").count(), 0);
    await page.evaluate(() => mount("color"));
    if (lang === "en")
      assert.equal(await page.innerText('[data-qh="answer-major"]'), "Major triad");
    await click("play");
    assert.equal(await page.locator('[data-qh^="answer-"]:enabled').count(), 0);
    await page.evaluate(() => played());
    await click("compare-major");
    await click("answer-m");
    assert.deepEqual(await page.evaluate(() => {
      const { string, fret } = events.at(-1);
      return [string, fret];
    }), [null, null]);
    await check();
    if(await page.locator('[data-qh=skip]').count()) await click("skip");
    assert.equal(await page.locator('[data-qh^="answer-"]:enabled').count(), 0);
    assert.equal(await page.evaluate(() => events.length), 2);
    assert.equal(await page.locator("[data-qh=next]").count(),0);
    await page.evaluate(() => {
      window.finished = false;
      mount("build", [], { target: "unsupported", level: 1 });
    });
    await click("finish");
    assert(await page.evaluate(() => window.finished && events.length === 2));
    await page.evaluate(() => mount("transform", [], {
      target: "h1:E:7:major:2", level: 3,
    }));
    const heading = await page.innerText("h3");
    assert.match(heading, lang === "zh" ? /第 4 弦/ : /string 4/);
    assert.match(await page.innerText("section"), lang === "zh" ? /开放指型/ : /open shape/);
    assert(await page.isDisabled('[data-qh="answer-2-3"]'));
    await click("play");
    await click("before");
    await check();
    await click("answer-4-0");
    assert.equal(await page.evaluate(() => events.length), 3);
    assert.deepEqual(await page.evaluate(() => {
      const { correct, string, fret, target } = events.at(-1);
      return [correct, string, fret, target];
    }), [true, 4, 0, "h1:E:7:major:2"]);
    await page.evaluate(() => mount("transform"));
    await page.locator('[data-qh^="answer-"]:enabled').first().click();
    assert.equal(await page.evaluate(() => events.length), 4);
    await page.evaluate(() => mount("heatmap", events));
    assert.equal(await page.locator(".qh-grid button").count(), 36);
    await page.selectOption(".fretRange select", "20");
    assert.equal(await page.locator(".qh-grid button").count(), 126);
    if (width === 360) {
      for (const first of [1, 6]) {
        if (first === 6) await click("flip");
        const labels = await page.locator(".qh-scroll").evaluate((scroll) => {
          scroll.scrollLeft = scroll.scrollWidth;
          const left = scroll.getBoundingClientRect().left;
          return [...scroll.querySelectorAll(".tuning")]
            .filter((label) => Math.abs(label.getBoundingClientRect().left - left) < 1)
            .map((label) => label.textContent);
        });
        assert.equal(labels.length, 7);
        assert.equal(labels[1], first + " · E");
      }
    }
    await click("1-20");
    assert.match(await page.innerText(".qh-feedback"), /^C6 /);
    await check();
    assert.deepEqual(await page.evaluate(() => plays.at(-1)), [84]);
    for (const [mode, target, string, wrong, right] of [
      ["build", "h1:A:major:-:1", 4, 1, 2],
      ["transform", "h1:A:m:major:3", 2, 0, 1],
    ]) {
      await page.evaluate(({ mode, target }) => mount(mode, [], { target, level: 1 }),
        { mode, target });
      const question = await page.innerText("h3");
      await click(`answer-${string}-${wrong}`);
      if (mode === "transform")
        await checkListening(["play", "before", "note-60"],
          [[45,52,57,60,64], [45,52,57,61,64], [60]]);
      const miss = await page.evaluate(() => events.at(-1));
      assert.deepEqual([miss.target, miss.string, miss.fret, miss.correct],
        [target, string, wrong, false]);
      await page.evaluate(() => mount("heatmap", events.slice(-1)));
      assert.equal(await page.innerText(`[data-qh="${string}-${wrong}"]`), "0%");
      assert.equal(await page.innerText(`[data-qh="${string}-${right}"]`), "–");
      await page.evaluate(() => mount("review", events.slice(-1)));
      await click("0");
      assert.equal(await page.innerText("h3"), question);
      await click(`answer-${string}-${right}`);
      const hit = await page.evaluate(() => events.at(-1));
      assert.deepEqual([hit.target, hit.string, hit.fret, hit.correct],
        [target, string, right, true]);
      assert.deepEqual(reviews([hit], reviews([miss])),
        [{ event: hit, stage: 1, due: hit.at + 600000 }]);
    }
    await page.evaluate(() => mount("color", [], {
      level: 1, target: "h1:A:major:-:0",
    }));
    await click("play");
    await page.evaluate(() => played());
    const minor = await page.innerText("[data-qh=answer-m]");
    await click("answer-m");
    await checkListening(["play", "compare-m"], [[45,49,52], [45,48,52]]);
    const chosen = lang === "zh" ? "你的选择" : "You chose";
    assert((await page.innerText(".qh-feedback")).includes(chosen + " " + minor));
    await page.evaluate(() => mount("color"));
    await click("skip");
    assert(!(await page.innerText(".qh-feedback")).includes(chosen));

    const assembly = await page.evaluate(() => {
      const random = Math.random;
      let draws = 0;
      const previews = [];
      Math.random = () => { draws++; return 0; };
      try {
        mount("build");
        const press = key => document.querySelector(`[data-qh="${key}"]`).click();
        press("play");
        const chord = plays.at(-1);
        for (const action of ["answer-3-2", "skip", "answer-1-0"]) {
          if (previews.length) {
            const next = window.result[4];
            window.result = null;
            next();
          }
          press(action);
          press("flip");
          previews.push([...document.querySelectorAll('[data-qh^="note-"]')].map(button => {
            button.click();
            return [Number(button.textContent.split(" · ")[0]), ...plays.at(-1)];
          }));
        }
        return { draws, chord, previews };
      } finally {
        Math.random = random;
      }
    });
    assert.equal(assembly.draws, 1);
    assert.deepEqual(assembly.chord, [45, 52, 57, 61, 64]);
    assert.deepEqual(assembly.previews, [
      [[5, 45], [4, 52], [3, 57]],
      [[5, 45], [4, 52], [3, 57], [2, 61]],
      [[5, 45], [4, 52], [3, 57], [2, 61], [1, 64]],
    ]);
    assert.deepEqual(await page.evaluate(() => events.slice(-3).map(e => e.target)),
      ["h1:A:major:-:2", "h1:A:major:-:3", "h1:A:major:-:4"]);
    const original = { ...event, mode: "interval", target: "board1|exact|0|24|59|3|0" };
    await page.evaluate((e) => mount("review", [e]), original);
    await click("0");
    await page.waitForFunction(() => window.restored);
    assert.deepEqual(await page.evaluate(() => window.restored), original);
    assert(
      await page.evaluate(() => {
        dispose();
        return window.cleaned && !document.querySelector(".quest-harmony");
      }),
    );
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log("Harmony theory, review, adaptation and bilingual UI passed.");
