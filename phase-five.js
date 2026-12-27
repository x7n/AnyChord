import { chromium } from "playwright";
import assert from "node:assert/strict";
import { previewUrl } from "./preview-url.js";
import { reviews } from "./quest-harmony-model.js";

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [360, 1280])
    for (const lang of ["zh-CN", "en"]) {
      const p = await browser.newPage({
        viewport: { width, height: 800 },
        hasTouch: width === 360,
        isMobile: width === 360,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(4000);
      const click = (s) => (width === 360 ? p.tap(s) : p.click(s));
      const key = "anychord-quests-v1";
      const data = () =>
        p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
      const layout = async () => {
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          await p.innerText("#quest"),
        );
        if (lang === "en")
          assert.doesNotMatch(await p.innerText("main"), /\p{Script=Han}/u);
      };
      await p.goto(previewUrl("home"));
      await click('[data-lang="' + lang + '"]');
      await click("#quick [data-page=quest]");
      await layout();
      assert.equal(await p.locator(".questGrid button:enabled").count(), 1);
      await p.fill("#listeningVolume input", "0");
      await click(".questGrid button:enabled");
      await click("#quest>button");
      await p.waitForSelector(".qb-prompt");
      const prompt = () => p.innerText(".qb-prompt");
      const target = await prompt();
      const match = async (correct) => {
        const degree = (await prompt()).split(" · ").at(-2).split(" ").at(-1);
        const cells = p.locator(".qb-neck button");
        const labels = await cells.allTextContents();
        assert(labels.includes(degree), degree);
        await cells
          .nth(labels.findIndex((x) => (x === degree) === correct))
          .click();
      };
      await click('[data-lang="' + lang + '"]');
      assert.equal(await prompt(), target);
      await match(false);
      await match(true);
      assert.equal((await data()).history.length, 1);
      for (let i = 0; i < 2; i++) {
        await click("[data-action=next]");
        await match(true);
      }
      await click("[data-action=finish]");
      assert.match(await p.innerText("#quest"), /★★☆.*21 XP/);
      await p.reload();
      await p.waitForSelector(".questGrid");
      assert.equal(await p.inputValue("#listeningVolume input"), "0");
      assert.equal(await p.locator(".questGrid button:enabled").count(), 3);
      await p.fill("#listeningVolume input", "80");
      const tools = (i) => click(".questTools button:nth-child(" + i + ")");
      const map = () => click("#quest>.earBar button");
      await tools(3);
      await click('[data-qh="0"]');
      await p.waitForSelector(".qb-prompt");
      assert.equal(await prompt(), target);
      const before = await data();
      await match(true);
      const after = await data();
      const last = after.history.at(-1);
      assert.equal(last.target, before.history[0].target);
      assert.notDeepEqual(
        [last.string, last.fret],
        [before.history[0].string, before.history[0].fret],
      );
      const due = reviews(after.history);
      assert.equal(due.length, 1);
      assert(due[0].due >= last.at + 600000);
      await click("[data-action=finish]");
      await tools(3);
      assert.match(await p.innerText(".questMount h3"), /· 0$/);
      await map();
      await tools(1);
      await click('[data-string="6"][data-fret="24"]');
      await layout();
      await map();
      await tools(2);
      await p.waitForSelector(".qh-grid");
      await layout();
      await map();
      await p.evaluate((k) => {
        const d = JSON.parse(localStorage.getItem(k));
        for (const mode of [
          "light",
          "all",
          "interval",
          "octave",
          "zone",
          "color",
          "build",
          "transform",
        ])
          d.best[mode + "1"] = 1;
        d.history.push(...Array(10).fill({
          ...d.history[0], correct: true, ms: 100, at: Date.now(),
        }));
        localStorage.setItem(k, JSON.stringify(d));
      }, key);
      await p.reload();
      assert.match(await p.innerText(".questGrid article:first-child p"), /2$/);
      for (let i = 2; i <= 8; i++) {
        await click(".questGrid article:nth-child(" + i + ") button");
        await click("#quest>button");
        await p.waitForSelector(i < 6 ? ".qb-neck" : ".quest-harmony");
        await layout();
        if (i < 6) await click("[data-action=play]");
        else {
          assert.equal(await p.locator("#quest > button, [data-qh=finish]").count(), 1);
          if (i === 6) {
            await p.evaluate(() => {
              const resume = AudioContext.prototype.resume;
              AudioContext.prototype.resume = function () {
                AudioContext.prototype.resume = resume;
                return Promise.reject(new Error("Audio unavailable"));
              };
            });
            await click("[data-qh=play]");
            await p.waitForSelector("#quest [role=alert]:not(:empty)");
            assert.equal(await p.locator('[data-qh^="answer-"]:enabled').count(), 0);
          }
          await click("[data-qh=play]");
          if (i === 6) {
            await p.waitForSelector('[data-qh^="answer-"]:enabled');
            assert.equal(await p.innerText("#quest [role=alert]"), "");
          }
        }
        await map();
      }
      await tools(4);
      await p.waitForSelector("#earPlay");
      assert.deepEqual(errors, []);
      await p.close();
      console.log(width, lang, "quest integration passed");
    }
} finally {
  await browser.close();
}
