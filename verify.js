import { previewUrl } from "./preview-url.js";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { course } from "./course.js";
import { paths } from "./harmony.js";
function checkContrast(foreground, background) {
  const luminance = (color) => color.match(/\d+/g).slice(0, 3).reduce((sum, channel, i) => {
    const v = channel / 255;
    return sum + [0.2126, 0.7152, 0.0722][i] *
      (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  }, 0);
  const [dark, light] = [foreground, background].map(luminance).sort((a, b) => a - b);
  assert((light + 0.05) / (dark + 0.05) >= 4.5, `WCAG AA small text: ${foreground} on ${background}`);
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(previewUrl());
  const tab = async (i) => {
    await p.click(
      "#primary [data-page=" +
        ["chords", "learn", "chords", "play", "notes"][i] +
        "]",
    );
    if (i === 2) await p.click("#chordMenu [data-page=progress]");
  };
  const fits = async () =>
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  const click = (s) => p.locator(s).click();
  await tab(1);
  async function checkDirectory() {
    const entries = p.locator("#chapters button");
    assert.equal(await p.locator("#chapters section").count(), 6);
    assert.equal(await entries.count(), 30);
    assert.deepEqual(
      await p.locator("#chapters button span:nth-child(2)").allTextContents(),
      course.map((u) => u.title),
    );
    assert(
      await entries.evaluateAll((nodes) =>
        nodes.every((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.width > 0 &&
            r.left >= 0 &&
            r.right <= innerWidth &&
            [el, el.children[1]].every(
              (x) =>
                x.scrollWidth <= x.clientWidth &&
                x.scrollHeight <= x.clientHeight,
            )
          );
        }),
      ),
    );
    await fits();
  }
  async function openLesson(u) {
    await p.locator("#chapters button").nth(u.id).click();
    await click("#topic summary");
    const body = await p.innerText("#topic");
    for (const text of [u.title, u.principle, u.example, u.question, u.answer])
      assert(body.includes(text), text);
    assert.equal(await p.locator("#chapters [aria-current]").count(), 1);
    assert(
      await p
        .locator("#chapters [aria-current]")
        .innerText()
        .then((s) => s.includes(u.title)),
    );
    assert.equal(await p.locator(".backDirectory").count(), 2);
    await fits();
  }
  await checkDirectory();
  await p.locator("#stages button").last().click();
  assert.match(await p.innerText("#topic"), /第 1 课/);
  await checkDirectory();
  for (const u of course) {
    if (u.id % 5 === 0) await p.locator("#stages button").nth(u.stage).click();
    await openLesson(u);
    for (const [j, c] of u.chords.entries()) {
      await p.locator(".courseLinks button").nth(j).click();
      assert.equal(await p.innerText("#summary h2"), c.label);
      await tab(1);
    }
    if (u.path != null) {
      await p.locator(".courseLinks button").last().click();
      assert.equal(await p.innerText("#analysis h2"), paths[u.path].title);
      await tab(1);
    }
  }
  await click("#complete");
  await p.reload();
  await tab(1);
  assert.match(await p.innerText("#meter"), /1 \/ 30/);
  assert.match(await p.innerText("#topic"), /第 30 课/);
  await checkDirectory();
  await click("#resume");
  assert(
    await p.locator("#topic").evaluate((el) => el === document.activeElement),
  );
  async function checkReturn() {
    assert(
      await p.locator("#chapters [aria-current]").evaluate((entry) => {
        const rect = entry.getBoundingClientRect();
        const nav = document.querySelector("#primary");
        const bottom = getComputedStyle(nav).position === "fixed"
          ? nav.getBoundingClientRect().top : innerHeight;
        return entry === document.activeElement &&
          rect.top >= 0 && rect.bottom <= bottom;
      }),
    );
  }
  await p.setViewportSize({ width: 390, height: 300 });
  await p.locator(".backDirectory").first().press("Enter");
  await checkReturn();
  await p.press("#chapters [aria-current]", "Enter");
  await p.locator(".backDirectory").last().press("Enter");
  await checkReturn();
  await p.setViewportSize({ width: 1280, height: 850 });
  await click("#complete");
  for (const width of [1360, 390, 320]) {
    await p.setViewportSize({ width, height: 850 });
    await tab(1);
    await checkDirectory();
    for (const u of course) {
      await openLesson(u);
      await p.locator(".backDirectory").last().click();
      await checkReturn();
    }
    await p.locator("#stages button").nth(4).click();
    await fits();
    await tab(3);
    const input = p.locator("#practiceForm textarea"),
      preview = () => click("#practiceForm [type=submit]");
    await input.fill("1564|1 5属七\n1-6m");
    await preview();
    const names = () => p.locator(".practicePart b").allTextContents();
    assert.deepEqual((await names()).slice(0, 4), [
      "1 · C",
      "5 · G",
      "6 · Am",
      "4 · F",
    ]);
    assert.equal(await p.locator(".practicePart").count(), 2);
    assert.equal(await p.locator(".barline").count(), 1);
    await p.selectOption("[name=tonality]", { index: 2 });
    assert.deepEqual((await names()).slice(0, 4), [
      "1 · D",
      "5 · A",
      "6 · Bm",
      "4 · G",
    ]);
    await p.selectOption("[name=tonality]", { index: 21 });
    assert.deepEqual((await names()).slice(0, 4), [
      "1 · Am",
      "5 · Em",
      "6 · F",
      "4 · Dm",
    ]);
    await p.selectOption("[name=tonality]", { index: 0 });
    await input.fill("1--2");
    await preview();
    assert.match(await p.innerText("#practiceStatus"), /缺少/);
    await input.fill(Array(20).fill("1156|1564|1564|1564").join("\n"));
    await preview();
    const btns = p.locator(".practicePart button");
    assert.equal(await btns.count(), 320);
    const per = await btns.evaluateAll(
      (bs) => bs.filter((b) => b.offsetTop === bs[0].offsetTop).length,
    );
    console.log(width, per);
    assert(per >= (width === 1360 ? 12 : width === 390 ? 4 : 3));
    await fits();
    await btns.nth(161).evaluate((b) => b.scrollIntoView({ block: "center" }));
    const y = await p.evaluate(() => scrollY);
    await btns.nth(161).click();
    await p.selectOption("#gripDialog select", { index: 2 });
    await click("#dismiss");
    await p.waitForTimeout(80);
    assert(Math.abs(y - (await p.evaluate(() => scrollY))) < 3);
    assert.match(await btns.nth(160).innerText(), /一品/);
    assert.match(await btns.nth(161).innerText(), /八品/);
    await click("#restore");
    assert.match(await btns.nth(161).innerText(), /一品/);
    await tab(4);
    await click("#modes button:first-child");
    await p.selectOption("#low", { index: 24 });
    await click("#another");
    assert.match(await p.innerText("#prompt"), /二十四品/);
    const target = await p.locator("#board [aria-current]").boundingBox();
    assert(target.x > 40 && target.x + target.width <= width);
    await fits();
    await click('[aria-label="一弦二十四品"]');

    const keycap = (label) =>
      p
        .locator("#pad button")
        .filter({ hasText: new RegExp("^" + label + "$") });
    const tap = async (label) => keycap(label).click();
    const checkPad = async (state) => {
      const [text, mark, background] = await p.locator("#pad ." + state).first().evaluate((button) => [
        getComputedStyle(button).color,
        getComputedStyle(button, "::after").color,
        getComputedStyle(button).backgroundColor,
      ]);
      checkContrast(text, background);
      checkContrast(mark, background);
      return background;
    };
    const metric = async () =>
      (await p.innerText("#results"))
        .match(/正确 (\d+) \/ (\d+)/)
        .slice(1)
        .map(Number);
    const prompt = () => p.innerText("#prompt");
    const pos = () => p.locator("#boardScroll").evaluate((el) => el.scrollLeft);
    assert.equal(await p.locator("#board button").count(), 150);
    assert.equal(await p.locator("#board .inlay").count(), 12);
    assert.equal(await p.locator("#board button span:empty").count(), 150);
    assert.equal(await p.locator("#pad button").count(), 21);
    assert(!(await p.isVisible("#guessForm")));
    await click("#answerMode button:first-child");
    assert.deepEqual(
      (await p.locator("#pad button").allTextContents()).slice(7, 14),
      [..."CDEFGAB"],
    );
    const [good, total] = await metric(),
      same = await prompt(),
      left = await pos();
    await p.getByRole("button", { name: "显示全部音阶", exact: true }).click();
    assert.equal(await p.locator("#board span:not(:empty)").count(), 150);
    const boardRows = () => p.locator("#board strong").allTextContents();
    const original = await boardRows();
    assert.equal(original[0], "一弦");
    const positions = () =>
      p
        .locator("#board button")
        .evaluateAll((btns) =>
          btns.map((b) => [
            b.getAttribute("aria-label"),
            b.style.getPropertyValue("--gauge"),
            b.offsetLeft,
            b.innerText,
          ]),
        );
    const before = await positions();
    assert.equal(before[0][1], "1px");
    await click("#flipStrings");
    assert.deepEqual(await boardRows(), original.reverse());
    const after = await positions();
    assert.equal(after[0][1], "5px");
    assert.deepEqual(before.sort(), after.sort());
    assert.equal(await prompt(), same);
    assert.equal(await pos(), left);
    assert.equal(
      await p.getAttribute("#board [aria-current]", "aria-label"),
      "一弦二十四品 3",
    );
    assert.equal(await p.innerText("#board [aria-current]"), "3");
    await p.selectOption("#noteKey", { index: 2 });
    assert.equal(await p.innerText("#board [aria-current]"), "2");
    await p.getByRole("button", { name: "隐藏全部音阶", exact: true }).click();
    assert.equal(await prompt(), same);
    assert.equal(await pos(), left);
    await tap("E");
    assert.match(await p.innerText("#feedback"), /不计分.*2 个八度/);
    assert.deepEqual(await metric(), [good, total]);
    await click("#another");
    await click('[aria-label="一弦二十四品"]');
    const natural = await keycap("C").evaluate((b) => getComputedStyle(b).backgroundColor);
    await tap("C");
    await tap("D");
    assert.notEqual(await checkPad("incorrect"), natural);
    assert.equal(await p.locator("#pad .incorrect").count(), 2);
    assert.equal(await prompt(), same);
    assert.doesNotMatch(await p.innerText("#feedback"), /八度|E|正确/);
    assert.deepEqual(await metric(), [good, total + 1]);
    await tap("E");
    await checkPad("correct");
    await tap("C");
    assert.match(await p.innerText("#feedback"), /改对.*2 个八度/);
    assert.deepEqual(await metric(), [good, total + 1]);
    await p.waitForFunction(
      (s) => document.querySelector("#prompt").textContent !== s,
      same,
    );
    await click("#review");
    assert.equal(await prompt(), same);
    await click("#answerMode button:last-child");
    await tap("2");
    await checkPad("correct");
    assert.match(await p.innerText("#feedback"), /正确.*2 个八度/);
    assert(await p.isDisabled("#review"));
    await p.selectOption("#noteKey", { index: 0 });
    await click('[aria-label="六弦二品"]');
    await tap("♭5");
    assert.match(await p.innerText("#feedback"), /正确.*♯4 \/ ♭5/);
    await click("#answerMode button:first-child");
    await click('[aria-label="三弦三品"]');
    await tap("B♭");
    assert.match(await p.innerText("#feedback"), /正确/);
    await click('[aria-label="一弦二十四品"]');
    await click("#reveal");
    assert(await p.isDisabled("#reveal"));
    await click("#review");
    await tap("E");
    assert(await p.isDisabled("#review"));
    await fits();
    await click("#flipStrings");
    await p.evaluate(() => {
      window.savedRandom = Math.random;
      Math.random = () => 0;
    });
    await click("#modes button:nth-child(2)");
    await p.evaluate(() => {
      Math.random = window.savedRandom;
    });
    assert.match(
      await p.getAttribute("#anonymous svg", "aria-label"),
      /不弹 三品 二品 空弦 一品 空弦/,
    );
    assert.match(
      await p.getAttribute("#anonymous svg", "aria-label"),
      /^猜和弦/,
    );
    assert.doesNotMatch(await p.textContent("#anonymous"), /[A-G]/);
    const fingerColors = () => p.locator("#anonymous circle").evaluateAll(
      (dots) => dots.map((dot) => getComputedStyle(dot).fill),
    );
    const hidden = await fingerColors();
    assert.equal(hidden.length, 3);
    assert.equal(new Set(hidden).size, 1);
    await click("#reveal");
    const [root, third, octave] = await fingerColors();
    assert.notEqual(root, hidden[0]);
    assert.equal(third, hidden[1]);
    assert.equal(octave, root);
    checkContrast("rgb(255, 255, 255)", root);
    const rootNote = p.locator("#anonymous").getByText("C", { exact: true });
    checkContrast(await rootNote.first().evaluate((note) => getComputedStyle(note).fill), "rgb(255, 255, 255)");
    assert.match(await p.innerText("#feedback"), /半音/);
    const solved = (await p.innerText("#feedback"))
      .split("　")[1]
      .split(" · ")[0];
    await click("#review");
    assert.equal(solved, "C");
    await p.fill("#guess", "C");
    await click("#submitGuess");
    assert.match(await p.innerText("#feedback"), /正确/);
    assert(await p.isDisabled("#review"));
    const stats = await p.innerText("#results");
    await p.evaluate(() =>
      document.querySelector("#guessForm").requestSubmit(),
    );
    assert.equal(await p.innerText("#results"), stats);
    await fits();
  }
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  phone.on("pageerror", (e) => errors.push(e.message));
  await phone.goto(previewUrl());
  await phone.tap("#primary [data-page=notes]");
  await phone.tap('[aria-label="六弦二十四品"]');
  await phone.locator("#boardScroll").evaluate((el) => el.scrollIntoView());
  const y = async () => (await phone.locator("#pad").boundingBox()).y;
  const initial = await y();
  await phone.tap("#pad button:nth-child(8)");
  await phone.tap("#pad button:nth-child(9)");
  await phone.tap("#pad button:nth-child(10)");
  await phone.tap("#pad button:nth-child(10)");
  assert.match(await phone.innerText("#results"), /正确 0 \/ 1/);
  assert.equal(await y(), initial);
  await phone.waitForFunction(() => !document.querySelector("#pad .correct"));
  assert.equal(await y(), initial);
  await phone.tap("#flipStrings");
  await phone.reload();
  await phone.tap("#primary [data-page=notes]");
  assert.equal(
    await phone.locator("#board strong").first().innerText(),
    "六弦",
  );
  await phone.tap('[aria-label="二弦空弦"]');
  await phone.tap("#pad button:nth-child(14)");
  assert.match(await phone.innerText("#feedback"), /正确/);
  await phone.close();
  assert.deepEqual(errors, []);
  console.log("Extended browser OK");
} finally {
  await browser.close();
}
