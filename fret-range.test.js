import { strict as assert } from "node:assert";
import { chromium } from "playwright";
import { previewUrl } from "./preview-url.js";
import { question } from "./quest-positions.js";

for (let hi = 5; hi <= 20; hi++) {
  for (const mode of ["light", "all", "interval", "octave", "zone"]) {
    for (const level of [1, 2, 3]) {
      for (const rule of ["exact", "degree"]) {
        if (rule === "degree" && ["interval", "octave"].includes(mode))
          continue;
        const lo = mode === "zone" ? hi - 4 : 0;
        const q = question(mode, level, rule, lo, hi);
        assert(q.answers.length >= (mode === "all" ? 2 : 1));
        assert(q.answers.every((p) => p.fret >= lo && p.fret <= hi));
        assert.deepEqual(question(mode, level, null, 0, hi, q), q);
      }
    }
  }
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, lang] of [
    [360, "en"],
    [1280, "zh-CN"],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height: 880 },
      hasTouch: width === 360,
      isMobile: width === 360,
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const click = (selector) =>
      width === 360 ? page.tap(selector) : page.click(selector);
    await page.goto(previewUrl("home"));
    await page.evaluate(() => {
      localStorage.setItem("anychord-fret-limit", "24");
      const history = [
        "board1|exact|0|24|64|0|0",
        "board1|exact|0|24|76|0|0",
        "board1|exact|0|24|88|0|0",
      ].map((target, i) => ({
        mode: "light",
        level: 3,
        target,
        string: 6,
        fret: 24,
        correct: false,
        hinted: false,
        ms: 1000,
        at: 1000 + i,
      }));
      localStorage.setItem(
        "anychord-quests-v1",
        JSON.stringify({ history, best: { light1: 1 }, xp: 37 }),
      );
    });
    await page.goto(previewUrl("notes"));
    await page.reload();
    await click('[data-lang="' + lang + '"]');
    const range = page.locator(".fretRange select:visible");
    assert.equal(await range.inputValue(), "5");
    assert.equal(
      await page.evaluate(() => localStorage.getItem("anychord-fret-limit")),
      "5",
    );
    const cells = page.locator("#board button");
    const near = (await cells.nth(1).boundingBox()).width;
    for (let n = 5; n <= 20; n++) {
      await range.selectOption(String(n));
      assert.equal(await cells.count(), 6 * (n + 1));
      assert.equal(await page.locator("#board [aria-current]").count(), 1);
    }
    if (width > 500)
      assert(near > (await cells.nth(1).boundingBox()).width * 2);
    await click("#flipStrings");
    await range.selectOption("9");
    await page.reload();
    assert.equal(await range.inputValue(), "9");
    assert.equal(
      await page.getAttribute("#flipStrings", "aria-pressed"),
      "true",
    );
    await page.goto(previewUrl("interval"));
    const boardScript = "**/quest-board*.js*";
    await page.route(boardScript, route => route.abort());
    await click("#earNeck summary");
    await page.locator("#earNeck > div").filter({
      hasText: lang === "en" ? "Could not load" : "无法加载",
    }).waitFor();
    await page.unroute(boardScript);
    await click("#earPlay");
    await page.waitForSelector("#earAnswers button:enabled");
    await click("#earNeck summary");
    await page.waitForSelector("#earNeck > div", { state: "hidden" });
    await click("#earNeck summary");
    assert.equal(await range.inputValue(), "9");
    await click("#earNeck .fretRange button:first-of-type");
    const tapA = () => click('#earNeck [data-string="6"][data-fret="5"]');
    await page.evaluate(() => {
      const { resume } = AudioContext.prototype;
      AudioContext.prototype.resume = function () {
        AudioContext.prototype.resume = resume;
        return Promise.reject(new Error("Audio blocked"));
      };
    });
    await tapA();
    await page.waitForSelector("#earError:not(:empty)");
    await page.evaluate(() => {
      window.tones = [];
      const { resume } = AudioContext.prototype;
      const { start, stop } = OscillatorNode.prototype;
      AudioContext.prototype.resume = function () { return this.suspend(); };
      OscillatorNode.prototype.start = function (at) {
        tones.push({ node: this, at });
        return start.call(this, at);
      };
      OscillatorNode.prototype.stop = function (at) {
        const tone = tones.find(t => t.node === this);
        if (tone) tone.end = at;
        return stop.call(this, at);
      };
      window.restoreAudio = () => {
        AudioContext.prototype.resume = resume;
        Object.assign(OscillatorNode.prototype, { start, stop });
      };
    });
    await tapA();
    assert.match(await page.innerText("#earNeck .qb-readout"), /A2/);
    await page.waitForFunction(() => tones.length === 1);
    assert.equal(await page.textContent("#earError"), "");
    await click("#earNeck [data-action=stop]");
    assert(await page.evaluate(() => tones[0].end < tones[0].at));
    await tapA();
    await page.waitForFunction(() => tones.length === 2);
    await click("#earPlay");
    await page.waitForFunction(() => tones.length === 4);
    await click("#earNeck summary");
    await page.waitForSelector("#earNeck .qb", { state: "detached" });
    assert(await page.evaluate(() => tones[3].end > tones[3].at),
      "collapsing the reference preserves the upcoming second interval tone");
    await page.evaluate(() => restoreAudio());
    await page.goto(previewUrl("quest"));
    await click(".questTools button:nth-child(3)");
    const pending = page.locator(".questMount [data-qh]");
    assert.equal(await pending.count(), 1);
    await click(".questMount .fretRange button:nth-of-type(2)");
    assert.equal(await pending.count(), 2);
    for (const value of ["5", "20", "9", "12", "5"]) {
      await range.selectOption(value);
      assert.equal(await pending.count(), Number(value) >= 12 ? 2 : 1);
    }
    await pending.first().click();
    await page.waitForSelector(".questMount .qb-neck");
    assert.equal(await page.locator(".questMount [data-string]").count(), 36);
    await click('[data-string="1"][data-fret="0"]');
    await page.waitForSelector("#quest>h2[data-saved]");
    const data = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("anychord-quests-v1")),
    );
    assert.equal(data.history.length, 4);
    assert.equal(data.history[0].fret, 24);
    assert.equal(data.history[3].target, data.history[0].target);
    assert(data.xp >= 37);
    assert.equal(
      data.pending.find((p) => p.event.target === data.history[0].target).stage,
      1,
    );
    assert.equal(data.pending.length, 3);
    await click("#quest>.earBar button");
    assert.equal(await page.locator(".questMount .qb").count(), 0);
    await click(".questTools button:nth-child(2)");
    await page.waitForSelector(".qh-grid");
    assert.equal(await page.locator(".qh-grid button").count(), 36);
    const overall = page.locator(".quest-harmony h3 + p");
    const accuracy = lang === "en" ? "4 attempts · 25% correct" : "4 次 · 正确 25%";
    assert((await overall.innerText()).startsWith(accuracy));
    for (const key of ["1-0", "2-1"]) {
      await click(`.qh-grid [data-qh="${key}"]`);
      assert.equal(await page.innerText('.fretRange:visible [aria-pressed="true"]'), "5");
      assert.equal(await page.locator('.qh-grid [aria-pressed="true"]').getAttribute("data-qh"), key);
    }
    assert.equal(await page.innerText('.qh-grid [data-qh="1-0"]'), "100%");
    await range.selectOption("15");
    assert((await overall.innerText()).startsWith(accuracy));
    assert.equal(await page.locator(".qh-grid button").count(), 96);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.clock.install();
    await page.goto(previewUrl("notes"));
    await click("#memory .roundMode");
    const progress = page.locator("#memory .actions strong");
    const lower = page.locator("#low");
    const changes = [
      () => click("#noteRange button:first-of-type"),
      () => lower.selectOption({ index: 3 }),
      () => page.selectOption("#noteKey", { index: 1 }),
      () => click("#board button.nut"),
      () => range.selectOption("15"),
    ];
    for (const [i, change] of changes.entries()) {
      await click("#reveal");
      await change();
      assert.equal(await progress.innerText(), (i + 2) + " / 6");
      await page.clock.fastForward(6000);
      assert.equal(await progress.innerText(), (i + 2) + " / 6");
    }
    await lower.selectOption({ index: 15 });
    await click("#reveal");
    await page.goto(previewUrl("interval"));
    await click("#earNeck summary");
    await click("#earNeck .fretRange button:first-of-type");
    await page.goto(previewUrl("notes"));
    const done = lang === "en" ? "Finished" : "已完成";
    for (const change of [
      () => page.waitForSelector("#memory:visible"),
      () => range.selectOption("12"),
      () => lower.selectOption({ index: 2 }),
    ]) {
      await change();
      await page.clock.fastForward(6000);
      assert.equal(await progress.innerText(), done);
      assert.equal(await page.innerText("#prompt"), done);
      assert.equal(await page.locator("#board [aria-current], #pad button:enabled").count(), 0);
      assert(await page.isDisabled("#reveal"));
      assert.match(await page.innerText("#results"), /0 \/ 6/);
    }
    await click("#another");
    assert.equal(await progress.innerText(), "1 / 6");
    assert.equal(await page.locator("#board [aria-current]").count(), 1);
    await click("#reveal");
    await page.clock.fastForward(6000);
    assert.equal(await progress.innerText(), "2 / 6");
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, lang, "range, persistence and legacy review passed");
  }
} finally {
  await browser.close();
}
