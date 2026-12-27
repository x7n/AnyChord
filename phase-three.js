import { previewUrl } from "./preview-url.js";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { targets, matchTap } from "./musicianship.js";
assert.deepEqual(
  targets(["↓", "↑", "×↓", "(↑)", "↓", "■", "(↓)", "↑"], 1),
  [0, 0.5, 1, 2, 2.5, 3.5, 4, 4.5, 5, 6, 6.5, 7.5],
);
assert.equal(matchTap([0, 0.5], -0.12, 0.14), 0);
assert.equal(matchTap([0, 0.5], 0.22, 0.14), -1);
assert.equal(matchTap([0, 0.5], 0.61, 0.14), 1);
async function checkPatternLayout(grid) {
  function luminance(color) {
    return color.match(/\d+/g).slice(0, 3).reduce((sum, channel, i) => {
      const v = channel / 255;
      const linear = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      return sum + linear * [0.2126, 0.7152, 0.0722][i];
    }, 0);
  }
  const cells = [...grid.children];
  const beat = window.clicks[5] - window.clicks[4];
  for (let step = -1; step < 8; step++) {
    window.clockTime = window.clicks[4] + (step + 0.5) * beat / 2;
    await new Promise(requestAnimationFrame);
    if (grid.querySelector(".now") !== (cells[step] ?? null))
      throw Error("Unexpected highlighted step " + step);
    for (const cell of step < 0 ? cells : [cells[step]]) {
      const box = cell.getBoundingClientRect();
      const bg = luminance(getComputedStyle(cell).backgroundColor);
      let top = box.top;
      for (const label of cell.children) {
        const range = document.createRange();
        range.selectNodeContents(label);
        const text = range.getBoundingClientRect();
        const fg = luminance(getComputedStyle(label).color);
        const contrast = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
        if (!text.width || text.left < box.left || text.right > box.right ||
            text.top < top || text.bottom > box.bottom ||
            Math.abs(text.left + text.right - box.left - box.right) > 2 ||
            contrast < 4.5)
          throw Error(`Unreadable cue "${label.textContent}" at ${innerWidth}px in ${grid.parentElement.parentElement.id}`);
        top = text.bottom;
      }
    }
  }
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  // Hold the audio clock at known offsets while exercising real pad handlers.
  const timing = await browser.newPage();
  timing.setDefaultTimeout(4000);
  await timing.addInitScript(() => {
    window.clockTime = 0;
    window.clicks = [];
    Object.defineProperty(AudioContext.prototype, "currentTime", {
      get: () => window.clockTime,
    });
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (at) {
      window.clicks.push(at);
      return start.call(this, at);
    };
  });
  await timing.goto(previewUrl("rhythm"));
  await timing.click("#rhythm .runRow button:first-child");
  await timing.waitForFunction(() => window.clicks.length === 12);
  const pad = timing.locator("#rhythm .runRow button:last-child");
  const offset = async (seconds) =>
    timing.evaluate((seconds) => {
      window.clockTime = window.clicks[4] + seconds;
    }, seconds);
  await timing.keyboard.press("Tab");
  assert(await pad.evaluate((button) => button.matches(":focus")));
  await pad.press("Enter");
  assert.equal(await timing.innerText("#rhythm [role=status]"), "");
  await offset(-0.08);
  await pad.click();
  assert.match(await timing.innerText("#rhythm [role=status]"), /偏早 -\d+ ms/);
  await pad.press("Enter");
  await offset(0.83);
  await pad.press("Space");
  assert.match(await timing.innerText("#rhythm [role=status]"), /偏晚 \d+ ms/);
  assert.deepEqual(await timing.locator("#rhythm .drill b").allTextContents(), [
    "2 / 8",
    "1",
  ]);
  await offset(1.7);
  await timing.waitForFunction(
    () => document.querySelector("#rhythm [role=status]").innerText === "漏拍",
  );
  // A delayed input should still match the target just marked missed.
  await pad.evaluate((button) => {
    const event = new KeyboardEvent("keydown", { key: "Enter" });
    Object.defineProperty(event, "timeStamp", {
      value: performance.now() - 200,
    });
    button.dispatchEvent(event);
  });
  assert.match(await timing.innerText("#rhythm [role=status]"), /合拍/);
  assert.equal(await timing.innerText("#rhythm .drill b"), "3 / 8");
  await offset(2.25);
  await pad.press("Enter");
  assert.match(
    await timing.innerText("#rhythm [role=status]"),
    /合拍 -?\d+ ms/,
  );
  await timing.click("#modes [data-page=strum]");
  assert(await pad.isDisabled());
  for (const [id, input, last, total] of [
    ["rhythm", "Enter", 2.625, 8],
    ["strum", "click", 2.8125, 12],
    ["picking", "pointerdown", 2.8125, 16],
    ["picking", " ", 2.8125, 16],
  ]) {
    await timing.click("#modes [data-page=" + id + "]");
    const panel = timing.locator("#" + id);
    await panel.locator("input").press("End");
    await timing.evaluate(() => { window.clicks = []; });
    await panel.locator(".runRow button:first-child").click();
    await timing.waitForFunction(() => window.clicks.length === 12);
    assert.equal(await panel.locator(".terminal[aria-live=polite]").innerText(), "");
    assert.equal(await panel.locator(".count").evaluate((el) => !!el.closest("[aria-live], [role=status]")), false);
    const tapPad = panel.locator(".runRow button:last-child");
    await offset(0);
    await tapPad.evaluate((button) => {
      button.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "mouse", button: 2, isPrimary: true }));
      button.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", pointerId: 1, isPrimary: true }));
    });
    await offset(id === "rhythm" ? 0.375 : 0.1875);
    await tapPad.evaluate((button) => {
      button.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", pointerId: 2, isPrimary: false }));
      button.dispatchEvent(new MouseEvent("click", { detail: 1 }));
    });
    assert.deepEqual(await panel.locator(".drill b").allTextContents(), ["2 / " + total, "0"]);
    await offset(id === "picking" ? 2.625 : last - 0.375);
    await panel.locator(".pattern .now").waitFor();
    await timing.evaluate(() => new Promise(requestAnimationFrame));
    await tapPad.evaluate((button) => button.click());
    await offset(last + 0.0675);
    await timing.evaluate(() => new Promise(requestAnimationFrame));
    assert.match(await panel.locator("[role=status]").innerText(), /合拍/);
    await offset(3.01);
    await panel.locator("input:enabled").waitFor();
    assert.equal(await panel.locator(".terminal").innerText(), "练习结束");
    assert.equal(await panel.locator(".count").innerText(), "");
    assert.equal(await panel.locator("[role=status]").innerText(), "漏拍");
    await tapPad.evaluate((button, { input, last }) => {
      const event = input === "pointerdown"
        ? new PointerEvent(input, { pointerType: "touch", pointerId: 3, isPrimary: false })
        : input === "click" ? new MouseEvent(input) : new KeyboardEvent("keydown", { key: input });
      Object.defineProperty(event, "timeStamp", { value: performance.now() - (3.01 - last) * 1000 });
      button.dispatchEvent(event);
      button.click();
    }, { input, last });
    assert.deepEqual(await panel.locator(".drill b").allTextContents(), ["4 / " + total, "0"]);
    assert.match(await panel.locator("[role=status]").innerText(), /合拍/);
  }
  await timing.evaluate(() => { window.clicks = []; });
  await timing.click("#picking .runRow button:first-child");
  await timing.waitForFunction(() => window.clicks.length === 12);
  const finalPad = timing.locator("#picking .runRow button:last-child");
  await finalPad.evaluate((button) => {
    window.clockTime = window.clicks[4] + 2.73;
    button.click();
    window.clockTime = window.clicks[4] + 3.01;
  });
  await timing.locator("#picking input:enabled").waitFor();
  const status = timing.locator("#picking [role=status]");
  const early = await status.innerText();
  assert.match(early, /偏早/);
  await finalPad.evaluate((button) => {
    for (const delay of [385, 430]) {
      const event = new MouseEvent("click");
      Object.defineProperty(event, "timeStamp", { value: performance.now() - delay });
      button.dispatchEvent(event);
    }
  });
  assert.deepEqual(await timing.locator("#picking .drill b").allTextContents(), ["2 / 16", "1"]);
  assert.equal(await status.innerText(), early);
  for (const id of ["rhythm", "strum", "picking"]) {
    await timing.click("#modes [data-page=" + id + "]");
    const panel = timing.locator("#" + id);
    const toggle = panel.locator(".runRow button:first-child");
    for (let variant = 0; variant < (id === "rhythm" ? 3 : 1); variant++) {
      if (id === "rhythm") await panel.locator(".variants button").nth(variant).click();
      await timing.evaluate(() => { window.clicks = []; });
      await toggle.click();
      await timing.waitForFunction(() => window.clicks.length === 12);
      for (const width of [320, 390, 720, 721, 930, 931, 1360]) {
        await timing.setViewportSize({ width, height: 800 });
        for (const lang of ["zh-CN", "en"]) {
          await timing.click(`header [data-lang="${lang}"]`);
          await panel.locator(".pattern").evaluate(checkPatternLayout);
        }
      }
      await toggle.click();
    }
  }
  await timing.close();
  const silent = await browser.newPage();
  await silent.addInitScript(() => { window.AudioContext = undefined; });
  await silent.goto(previewUrl("rhythm"));
  for (const id of ["rhythm", "strum", "picking"]) {
    await silent.click("#modes [data-page=" + id + "]");
    const panel = silent.locator("#" + id);
    const terminal = panel.locator(".terminal[aria-live=polite]");
    for (const lang of ["zh-CN", "en"]) {
      await silent.click(`header [data-lang="${lang}"]`);
      await panel.locator(".runRow button:first-child").press("Enter");
      assert.equal(await terminal.innerText(), lang === "en" ? "Audio unavailable" : "声音不可用");
      assert.equal(await panel.locator(".count").innerText(), "");
      await panel.locator("input").press("ArrowRight");
      assert.equal(await terminal.innerText(), "");
    }
  }
  await silent.close();
  console.log("Audio clock, tap feedback, exit and bilingual pattern layout OK");
  for (const width of [1360, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      isMobile: width < 500,
      hasTouch: width < 500,
    });
    page.setDefaultTimeout(5000);
    const errors = [];

    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(previewUrl("learn"));
    const press = (s) => (width < 500 ? page.tap(s) : page.click(s));
    async function check(en) {
      if (en)
        assert.doesNotMatch(await page.innerText("main"), /[\u3400-\u9fff]/);
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
    }
    for (const en of [false, true]) {
      if (en) await press("[data-lang=en]");
      await press("#primary [data-page=learn]");
      await press("aside [data-page=reading]");
      for (const [i, f] of [0, 3, 2, 0, 2, 3].entries()) {
        await press(".tabSheet > div:nth-child(" + (i + 1) + ") button");
        assert.equal(
          await page.innerText(
            ".miniBoard > div:nth-child(" + (i + 1) + ") .marked",
          ),
          String(f),
        );
      }
      for (const [i, k] of [1, 2, 1, 2].entries()) {
        const q = page.locator("#reading section:last-child div").nth(i);
        const options = q.locator("button");
        await options.nth(2 - k).click();
        assert.equal(await q.locator("output").innerText(), en ? "Try again." : "再试一次");
        await options.nth(k - 1).click();
        assert.equal(await q.locator("output").innerText(), en ? "Correct!" : "答对了");
      }
      await check(en);
      await press("aside [data-jump=directory]");
      await page.waitForSelector("#directory");
      await press("#primary [data-page=notes]");
      for (const id of ["strum", "picking", "rhythm"]) {
        await press("#modes [data-page=" + id + "]");
        const scope = "#" + id + " ";
        if (id === "rhythm") {
          for (const [i, n] of [4, 6, 4].entries()) {
            await press(scope + ".variants button:nth-child(" + (i + 1) + ")");
            assert.equal(await page.locator(scope + ".attack").count(), n);
            if (i === 1)
              assert.deepEqual(
                await page
                  .locator(scope + ".pattern > div")
                  .evaluateAll((cells) =>
                    cells.map((cell) => cell.classList.contains("attack")),
                  ),
                [true, true, false, true, true, true, false, true],
              );
            await check(en);
          }
        }
        await page
          .locator(scope.trim())
          .getByRole("slider", { name: /BPM/ })
          .press("End");
        assert.equal(await page.innerText(scope + "output"), "160");
        await press(scope + ".runRow button:first-child");
        await page.waitForSelector(scope + ".now").catch(async (err) => {
          console.error(en, id, await page.innerText(scope.trim()));
          throw err;
        });
        await press(scope + ".runRow button:last-child");
        await check(en);
        if (id === "rhythm") {
          await page.waitForSelector(scope + "input:enabled");
          assert.equal(
            await page.innerText(scope + ".terminal[aria-live=polite]"),
            en ? "Finished" : "练习结束",
          );
          assert.equal(await page.locator(scope + ".now").count(), 0);
        } else {
          await press(scope + ".runRow button:first-child");
          assert.equal(
            await page.isDisabled(scope + ".runRow button:last-child"),
            true,
          );
        }
      }
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log("Phase three ZH + EN", width, "OK");
  }
} finally {
  await browser.close();
}
