import { previewUrl } from "./preview-url.js";
import { diagramFrets } from "./expectations.js";
import { chromium } from "playwright";
import assert from "node:assert/strict";
async function capture(target, filename) {
  if (process.env.SCREENSHOTS)
    await target.screenshot({ path: ".tools/screenshots/" + filename });
}
const browser = await chromium.launch({
  channel: "chrome",
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.goto(previewUrl());
  await page.click('#primary [data-page="chords"]');
  await page.waitForSelector(".card", { timeout: 5000 });
  assert.equal(await page.locator("#grid .card").count(), 4);
  assert.equal(await page.innerText("#views [aria-pressed=true]"), "常用");
  assert.match(
    await page.locator(".diagram").first().getAttribute("aria-label"),
    /不弹 三品 二品 空弦 一品 空弦/,
  );
  await page.locator("#grid [data-key]").first().click();
  await page.click("#views button:last-child");
  assert((await page.locator("#grid .card").count()) > 4);
  await page.click("#grid [aria-pressed=true]");
  await page.click("#views button:first-child");
  assert.equal(await page.locator("#grid [aria-pressed=true]").count(), 0);
  for (const width of [1360, 390, 320, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await capture(page, width + ".png");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await page.setViewportSize({ width: 320, height: 800 });
  await page.click("#roots button:nth-child(3)");
  await page.click("#types button:nth-child(8)");
  const high = page.locator('#grid [data-pos="12"]');
  await high.scrollIntoViewIfNeeded();
  assert.equal(await high.locator(".position").textContent(), "十二品");
  assert(
    await high.locator(".position").evaluate((el) => {
      const b = el.getBBox();
      return b.x >= 0 && b.y >= 0 && b.x + b.width < 24 && b.y + b.height < 190;
    }),
  );
  await capture(page.locator("#grid"), "high.png");
  await high.locator("[data-key]").click();
  await page.click("#saved");
  assert.equal(await page.locator("dialog .position").textContent(), "十二品");
  await page.click("dialog [data-key]");
  await page.click("#close");
  await page.reload();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.click("#types button:nth-child(8)");
  assert.equal(await page.innerText("#views [aria-pressed=true]"), "备选");
  await page.click("#types button:nth-child(3)");
  assert.match(await page.textContent("#grid"), /省五音/);
  await page.selectOption("#key", { index: 21 });
  assert.equal(await page.innerText("h2"), "Am");
  await page.click("#degrees button:nth-child(3)");
  assert.equal(await page.innerText("h2"), "C");
  await page.click("#roots button:nth-child(2)");
  await page.click("#acc");
  const typeButtons = page.locator("#types button");
  const checkTypeFocus = async (index) => {
    const visible = await typeButtons.nth(index).evaluate((button) => {
      const bounds = button.getBoundingClientRect();
      const nav = document.querySelector("#primary").getBoundingClientRect();
      return (
        button.matches(":focus-visible") &&
        bounds.top >= 0 &&
        bounds.bottom <= nav.top
      );
    });
    assert(visible, "Expected visible keyboard focus on chord type " + index);
  };
  for (const [width, language] of [[320, "en"], [390, "zh-CN"]]) {
    await page.setViewportSize({ width, height: 440 });
    await page.click('header [data-lang="' + language + '"]');
    const checkDisclosure = async (expanded) => {
      const toggle = typeButtons.last();
      const labels = language === "en" ? ["More", "Less"] : ["更多", "收起"];
      assert((await toggle.innerText()).startsWith(labels[Number(expanded)]));
      assert.equal(await toggle.getAttribute("aria-expanded"), String(expanded));
      assert.equal(await toggle.getAttribute("aria-pressed"), null);
      assert.equal(await page.locator("#types [aria-pressed=true]").count(), 1);
    };
    await checkDisclosure(false);
    await page.focus("#acc");
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press("Tab");
      await checkTypeFocus(i);
    }
    await typeButtons.last().evaluate((b) => b.scrollIntoView({ block: "end" }));
    await page.keyboard.press("Enter");
    assert.equal(await typeButtons.count(), 23);
    await checkTypeFocus(22);
    await checkDisclosure(true);
    for (let i = 21; i >= 0; i--) {
      await page.keyboard.press("Shift+Tab");
      await checkTypeFocus(i);
    }
    for (let i = 1; i < 23; i++) {
      await page.keyboard.press("Tab");
      await checkTypeFocus(i);
    }
    await typeButtons.last().evaluate((b) => b.scrollIntoView({ block: "start" }));
    await page.keyboard.press("Space");
    assert.equal(await typeButtons.count(), 10);
    await checkTypeFocus(9);
    await checkDisclosure(false);
    for (let i = 8; i >= 0; i--) {
      await page.keyboard.press("Shift+Tab");
      await checkTypeFocus(i);
    }
    await typeButtons.last().press("Enter");
    await typeButtons.nth(21).press("Enter");
    await checkTypeFocus(21);
    await checkDisclosure(true);
    assert.equal(await page.innerText("#types [aria-pressed=true]"), "m9");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await checkTypeFocus(10);
    await checkDisclosure(false);
    assert.equal(await typeButtons.count(), 11);
    assert.equal(await page.innerText("#types [aria-pressed=true]"), "m9");
    await typeButtons.first().press("Enter");
    await checkTypeFocus(0);
    await checkDisclosure(false);
    assert.equal(await typeButtons.count(), 10);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await typeButtons.last().click();
  assert(await typeButtons.last().evaluate((b) => b === document.activeElement));
  await page.click("#types button:nth-last-child(2)");
  console.log(await page.innerText("#summary"));
  await page.click("#views button:last-child");
  await page.click("#levels button:last-child");
  await page.selectOption("#sort", { index: 1 });
  const positions = await page
    .locator("#grid .card")
    .evaluateAll((cards) => cards.map((c) => Number(c.dataset.pos)));
  assert(
    positions.length && positions.every((x, i) => !i || x >= positions[i - 1]),
  );
  await page.locator(".zoom").first().click();
  await page.click("#close");
  await page.locator("[data-key]").first().click();
  await page.reload();
  await page.click("#saved");
  await page.click("dialog [data-key]");
  assert.equal(await page.locator("dialog .card").count(), 0);
  await page.click("#close");
  await page.click("#help");
  assert(await page.isVisible("dialog"));
  await page.click("#close");
  const fits = async () =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  for (const width of [1360, 320, 390]) {
    await page.setViewportSize({ width, height: 840 });
    await page.click("#primary [data-page=learn]");
    await page.click("#stages button:nth-child(2)");
    await page.click("#chapters section:nth-child(2) button:nth-of-type(2)");
    await page.click("#neck button:last-child");
    assert.match(await page.textContent("#distance"), /纯五度/);
    await fits();
    await page.click("#chapters section:nth-child(2) button:nth-of-type(4)");
    assert.equal(await page.locator("#topic svg").count(), 5);
    await fits();
    await page.click("#next");
    for (const [i, shape] of [
      [-1, 3, 2, 0, 1, 0],
      [-1, 5, 4, 2, 3, 2],
      [-1, 5, 7, 7, 7, 5],
      [-1, -1, 0, 2, 3, 2],
    ].entries()) {
      await page.locator("#shift button").nth(i).click();
      const description = await page
        .locator("#demo svg")
        .last()
        .getAttribute("aria-label");
      assert.deepEqual(diagramFrets(description), shape);
      await fits();
    }
    await page.click("#stages button:nth-child(5)");
    await page.click("#chapters section:nth-child(5) button:nth-of-type(4)");
    assert.equal(await page.locator("#topic svg").count(), 4);
    await fits();
    await page.click("#primary [data-page=chords]");
    await page.click("#chordMenu [data-page=progress]");
    assert.match(await page.innerText("#paths"), /1–5–6m–4/);
    await page.locator("#paths button").nth(2).click();
    for (const [index, names] of [
      [0, ["C", "G", "Am", "F"]],
      [2, ["D", "A", "Bm", "G"]],
    ]) {
      await page.selectOption("#progressKey", { index });
      assert.deepEqual(await page.locator(".chain b").allTextContents(), names);
      assert.deepEqual(
        await page
          .locator(".chain button")
          .evaluateAll((bs) => bs.map((b) => b.lastChild.textContent)),
        ["1", "5", "6m", "4"],
      );
    }
    for (let i = 0; i < 14; i++) {
      await page.locator("#paths button").nth(i).click();
      assert.doesNotMatch(
        await page.innerText("#progress"),
        /(?<![a-z])[IViv]+(?![a-z])/,
      );
      assert.equal(
        await page.locator("#analysis li").count(),
        await page.locator(".chain button").count(),
      );
      await fits();
    }
    await page.locator("#paths button").nth(8).click();
    await page.selectOption("#progressKey", { index: 8 });
    assert.match(await page.textContent("#analysis"), /F♯♯/);
    await page.locator("#paths button").nth(1).click();
    await page.selectOption("#progressKey", { index: 2 });
    await capture(page, "progress" + width + ".png");
    await page.locator(".chain button").nth(1).click();
    const checkBass = async (pc) => {
      const frets = await page
        .locator("#grid .hear")
        .evaluateAll((bs) =>
          bs.map((b) => b.dataset.sound.split(",").map(Number)),
        );
      assert(frets.length);
      for (const row of frets)
        assert.equal(
          Math.min(
            ...row.map((f, i) =>
              f < 0 ? Infinity : [40, 45, 50, 55, 59, 64][i] + f,
            ),
          ) % 12,
          pc,
        );
      return frets;
    };
    await checkBass(1);
    await page.click("#acc");
    await checkBass(1);
    assert.equal(await page.innerText("#summary h2"), "A/C♯");
    assert((await page.locator("#grid .card").count()) > 0);
    await fits();
    await page.click("#views button:first-child");
    assert.equal(await page.innerText("#summary h2"), "A");
    await page.click("#chordMenu [data-page=progress]");
    await page.selectOption("#progressKey", { index: 1 });
    await page.locator(".chain button").nth(1).click();
    assert.equal(await page.innerText("#summary h2"), "A♭/C");
    await checkBass(0);
    await page.click("#acc");
    assert.equal(await page.innerText("#summary h2"), "G♯/B♯");
    await checkBass(0);
    await page.click("#chordMenu [data-page=progress]");
    await page.selectOption("#progressKey", { index: 0 });
    const slash = page.locator(".chain button").filter({ hasText: "C/E" });
    assert.equal(await slash.count(), 1);
    {
      await slash.first().click();
      assert(
        (await checkBass(4)).some((row) => row.join() === "0,15,14,12,-1,-1"),
      );
    }
  }
  assert.deepEqual(errors, []);
  console.log("Browser OK");
} finally {
  await browser.close();
}
