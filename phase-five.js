import { chromium } from "playwright";
import assert from "node:assert/strict";
import { previewUrl } from "./preview-url.js";

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [360, 1280])
    for (const lang of ["zh-CN", "en"]) {
      const context = await browser.newContext({
        viewport: { width, height: 800 },
        hasTouch: width === 360,
        isMobile: width === 360,
      });
      const p = await context.newPage();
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
      if (width === 360 && lang === "en")
        await p.addInitScript(() => Object.defineProperty(navigator, "locks", { value: undefined }));
      if (width === 360 && lang === "zh-CN")
        await p.addInitScript(() => { AudioParam.prototype.cancelAndHoldAtTime = undefined; });
      await p.goto(previewUrl("home"));
      await click('[data-lang="' + lang + '"]');
      await click("#quick [data-page=quest]");
      await layout();
      assert.equal(await p.locator(".questGrid button:enabled").count(), 1);
      await p.fill("#listeningVolume input", "0");
      await click(".questGrid button:enabled");
      await click("#quest>button");
      await p.waitForSelector(".qb-prompt");
      if (width === 360 && lang === "zh-CN") {
        await click("[data-action=play]");
        await p.fill("#listeningVolume input", "50");
        await click("[data-action=stop]");
        await p.fill("#listeningVolume input", "0");
      }
      const prompt = () => p.innerText(".qb-prompt");
      const target = await prompt();
      const match = async (correct, tab = p) => {
        const degree = (await tab.innerText(".qb-prompt")).split(" · ").at(-2).split(" ").at(-1);
        const cells = tab.locator(".qb-neck button");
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
      await p.waitForFunction(k => localStorage.getItem(k), key);
      assert.equal((await data()).history.length, 1);
      for (let i = 0; i < 2; i++) {
        await click("[data-action=next]");
        await match(true);
      }
      await p.waitForSelector("#quest > h2[data-saved]");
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
      await p.waitForSelector("#quest > h2[data-saved]");
      await map();
      await p.waitForSelector(".questGrid");
      const after = await data();
      const last = after.history.at(-1);
      assert.equal(last.target, before.history[0].target);
      assert.notDeepEqual(
        [last.string, last.fret],
        [before.history[0].string, before.history[0].fret],
      );
      const due = after.pending;
      assert.equal(due.length, 1);
      assert(due[0].due >= last.at + 600000);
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
      if (width === 1280 && lang === "en") {
        const old = await data();
        const second = await context.newPage();
        await second.goto(previewUrl("quest"));
        for (const tab of [p, second]) {
          await tab.click(".questGrid article:first-child button");
          await tab.click("#quest>button");
          await tab.waitForSelector(".qb-prompt");
        }
        for (let i = 0; i < 3; i++) {
          if (i) await click("[data-action=next]");
          await match(true);
        }
        await p.waitForSelector("#quest > h2[data-saved]");
        await match(true, second);
        for (let i = 0; i < 1; i++) {
          await second.click("[data-action=next]");
          await match(true, second);
        }
        await click(".questTools button:nth-last-child(2)");
        await p.evaluate(k => new Promise(ready => {
          navigator.locks.request(k, () => new Promise(release => {
            window.releaseSave = release;
            ready();
          }));
        }), key);
        const queued = await data();
        await match(true);
        for (const tab of [p, second]) {
          await tab.evaluate(() => {
            Math.random = () => 0;
            document.querySelector("[data-action=next]").click();
          });
        }
        await match(true);
        await match(false, second);
        await match(true,second);
        await map();
        assert.deepEqual(await data(), queued);
        assert.equal(await p.locator(".questGrid").count(), 0);
        assert.equal(await second.locator("#quest > h2").count(), 1);
        await p.evaluate(() => window.releaseSave());
        await Promise.all([p.waitForSelector(".questGrid"), second.waitForSelector("#quest > h2[data-saved]")]);
        const merged = await data();
        assert.deepEqual(await second.evaluate(k => JSON.parse(localStorage.getItem(k)), key), merged);
        assert.equal(merged.best.light1, 3);
        assert.equal(merged.xp, old.xp + 33 + 21 + 21);
        assert.equal(merged.history.length, old.history.length + 8);
        assert.deepEqual(merged.history.slice(0, old.history.length), old.history);
        const [earlier, later] = merged.history.slice(-2);
        assert.equal(earlier.target, later.target);
        assert(earlier.correct && !later.correct && earlier.at <= later.at);
        assert.deepEqual(merged.pending.find(item => item.event.target === later.target),
          { event: later, stage: 0, due: later.at });
        await second.close();
        assert((await p.innerText(".questBanner")).includes(merged.xp + " XP"));
        const miss = { ...old.history[0], mode: "build", target: "h1:A:major:-:1",
          string: 4, fret: 2, correct: false, at: 1000 };
        const hit = { ...miss, correct: true, at: 2000 };
        const filler = { ...hit, target: "h1:A:major:-:2", at: 3000 };
        // Simulate an older installation with only localStorage progress.
        await p.evaluate(async ([k, history]) => {
          await new Promise((resolve, reject) => {
            const deletion = indexedDB.deleteDatabase(k);
            deletion.onsuccess = resolve;
            deletion.onerror = () => reject(deletion.error);
          });
          localStorage.setItem(k, JSON.stringify({ history, best: {}, xp: 0 }));
        }, [key, [miss, hit, ...Array(1998).fill(filler)]]);
        await p.reload();
        await click(".questGrid button:enabled");
        await click("#quest>button");
        await match(true);
        await click("[data-action=next]");
        await match(true);
        await map();
        await p.waitForSelector(".questGrid");
        const migrated = await data();
        assert.equal(migrated.history.length, 2000);
        assert(!migrated.history.some(e => e.target === miss.target));
        assert.deepEqual(migrated.pending, [{ event: hit, stage: 1, due: 602000 }]);
        await p.reload();
        await tools(3);
        await click('[data-qh="0"]');
        await click('[data-qh="answer-4-2"]');
        await p.waitForSelector("#quest > h2[data-saved]");
        await map();
        await p.waitForSelector(".questGrid");
        const replayed = await data();
        const latest = replayed.history.at(-1);
        assert.equal(latest.target, miss.target);
        assert.deepEqual(replayed.pending, [{ event: latest, stage: 2, due: latest.at + 86400000 }]);
      }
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
          ...d.history.find(e => e.mode === "light"), correct: true, ms: 100, at: Date.now(),
        }));
        d.history = d.history.slice(-2000);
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
          assert.equal(await p.locator("[data-qh=skip]").count(), 1);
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
      if (width === 1280 && lang === "zh-CN") {
        await p.evaluate(() => {
          Object.defineProperty(navigator, "locks", {
            value: { request: () => Promise.reject(new DOMException("Blocked", "SecurityError")) },
          });
          Storage.prototype.setItem = () => { throw new DOMException("Quota exceeded", "QuotaExceededError"); };
        });
        const old = await data();
        await click(".questGrid article:first-child button");
        await click("#quest>button");
        await match(true);
        await map();
        assert((await p.innerText(".questBanner")).includes((old.xp + 10) + " XP"));
        assert.deepEqual(await data(), old);
      }
      await tools(4);
      await p.waitForSelector("#earPlay");
      assert.deepEqual(errors, []);
      await context.close();
      console.log(width, lang, "quest integration passed");
    }
} finally {
  await browser.close();
}
