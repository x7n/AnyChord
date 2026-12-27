import { previewUrl } from "./preview-url.js";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { lessonsEn } from "./lessons.en.js";
import { pathsEn } from "./progressions.en.js";
import { diagramFrets, represents } from "./expectations.js";
const browser = await chromium.launch({ channel: "chrome" });
const errors = new Set();
try {
  const p = await browser.newPage();
  p.on("pageerror", (e) => errors.add(e.message));
  p.setDefaultTimeout(5000);
  await p.goto(previewUrl());
  const click = (s) => p.locator(s).click();
  const lang = (l) => click('header [data-lang="' + l + '"]');
  const tab = async (i) => {
    await p.click(
      "#primary [data-page=" +
        ["chords", "learn", "chords", "play", "notes"][i] +
        "]",
    );
    if (i === 2) await p.click("#chordMenu [data-page=progress]");
  };
  const check = async (label) => {
    const result = await p.evaluate(() => {
      const bad = [];
      const test = (t) => {
        if (/[\u3400-\u9fff]/.test(t)) bad.push(t.trim().slice(0, 90));
      };
      for (const el of document.querySelectorAll("body *:not([data-lang])")) {
        for (const child of el.childNodes)
          if (child.nodeType === 3) test(child.data);
        for (const k of ["aria-label", "placeholder"])
          test(el.getAttribute(k) || "");
      }
      if (document.documentElement.scrollWidth > innerWidth)
        bad.push(
          "width " +
            innerWidth +
            " " +
            document.documentElement.scrollWidth +
            " " +
            [...document.querySelectorAll("body *")]
              .filter(
                (el) =>
                  el.getBoundingClientRect().right > innerWidth &&
                  !el.closest("#board"),
              )
              .map((el) => el.id || el.tagName)
              .slice(0, 10),
        );
      return [...new Set(bad)];
    });
    for (const t of result)
      errors.add(t.startsWith("width") ? label + " " + t : t);
  };
  await lang("en");
  await p.reload();
  assert.equal(await p.getAttribute("html", "lang"), "en");
  await check("home");
  await tab(0);
  const checkDialog = async (name, focus) => {
    const modal = p.getByRole("dialog", { name, exact: true });
    assert(await modal.isVisible(), name);
    assert.equal(await modal.locator("h3").first().innerText(), name);
    assert(await modal.locator(focus + ":focus").count());
  };
  for (const en of [false, true]) {
    await lang(en ? "en" : "zh-CN");
    await p.press("#help", "Enter");
    await checkDialog(en ? "Choosing a voicing" : "如何选指型", "#close");
    if (en) await check("help");
    await p.keyboard.press("Escape");
    assert(await p.locator("#help:focus").count());
    await p.locator("#grid [data-key]").first().click();
    await p.press("#saved", "Enter");
    await checkDialog(en ? "Favorites" : "我的收藏", "#close");
    await p.press("dialog .zoom", "Enter");
    await checkDialog(en ? "C · Major triad" : "C · 大三和弦", "#close");
    await p.keyboard.press("Enter");
    assert(await p.locator("#saved:focus").count());
    await p.locator("#grid [data-key]").first().click();
  }
  await click("#types button:last-child");
  for (let i = 0; i < 21; i++) {
    await p.locator("#types button").nth(i).click();
    await check("chords");
  }
  await p.locator("#grid [data-key]").first().click();
  await lang("zh-CN");
  await lang("en");
  await click("#saved");
  await check("favorites");
  assert.equal(await p.locator("dialog .card").count(), 1);
  await click("#close");
  for (const width of [1360, 320, 390]) {
    await p.setViewportSize({ width, height: 870 });
    await lang("zh-CN");
    assert.equal(await p.innerText("h1"), "吉他和弦指法库");
    await lang("en");
    assert.equal(await p.innerText("h1"), "Guitar chord library");
    const row = await p
      .locator("header .languages button")
      .evaluateAll((bs) => bs.map((b) => b.offsetTop));
    assert.equal(row[0], row[1]);
    await tab(0);
    await check("lookup");
    await tab(1);
    await check("directory");
    assert.equal(await p.locator("#chapters button").count(), 30);
    assert(
      await p
        .locator("#chapters button")
        .evaluateAll((bs) =>
          bs.every(
            (b) =>
              b.scrollWidth <= b.clientWidth &&
              b.scrollHeight <= b.clientHeight,
          ),
        ),
    );
    for (const [i, row] of lessonsEn.entries()) {
      await p.locator("#chapters button").nth(i).click();
      await click("#topic summary");
      const t = await p.innerText("#topic");
      for (const x of row)
        if (!t.includes(x)) errors.add("lesson " + i + " " + x.slice(0, 50));
      await check("lesson " + i);
      if (i === 6)
        for (let j = 0; j < 8; j++) {
          await p.locator("#neck button").nth(j).click();
          await check("intervals");
        }
      if (i === 9)
        for (const b of [0, 1, 2, 3]) {
          await p.locator("#shift button").nth(b).click();
          await check("shift");
        }
    }
    await click("#complete");
    const meter = await p.innerText("#meter");
    await lang("zh-CN");
    assert.match(await p.innerText("#topic"), /第 30 课/);
    await lang("en");
    assert.equal(await p.innerText("#meter"), meter);
    await tab(2);
    for (const [i, row] of pathsEn.entries()) {
      await p.locator("#paths button").nth(i).click();
      const t = await p.innerText("#analysis");
      for (const x of row.flatMap((x) => x.split("|")))
        if (!t.includes(x)) errors.add("path " + i + " " + x.slice(0, 50));
      await check("path " + i);
    }
    await tab(3);
    for (const input of ["1--3", "0", "5bad", "1564 | 5属七 6m"]) {
      await p.fill("#practiceForm textarea", input);
      await click("#practiceForm [type=submit]");
      await check("chart");
    }
    const shapes = p.locator(".practicePart button");
    for (const en of [false, true]) {
      await lang(en ? "en" : "zh-CN");
      await shapes.nth(4).press("Enter");
      await checkDialog(en ? "5(7) · G7" : "5属七 · G7", "#dismiss");
      await p.keyboard.press("Escape");
      assert(await shapes.nth(4).evaluate((el) => el === document.activeElement));
      await shapes.first().press("Enter");
      await checkDialog("1 · C", "#dismiss");
      await p.keyboard.press("Tab");
      await p.selectOption("#gripDialog select", { index: 2 });
      await checkDialog("1 · C", "select");
      if (en) await check("dialog");
      await click("#dismiss");
    }
    const chart = await p.innerText("#practiceGrid");
    await lang("zh-CN");
    await lang("en");
    assert.equal(await p.innerText("#practiceGrid"), chart);
    assert.equal(
      await p.inputValue("#practiceForm textarea"),
      "1564 | 5属七 6m",
    );
    await tab(4);
    await click("#modes button:first-child");
    await check("board");
    if (width < 500) {
      const cells = p.locator("#board button");
      const checkFocus = async (index, key) => {
        if (key) await p.keyboard.press(key);
        const visible = await cells.nth(index).evaluate((cell) => {
          const bounds = cell.getBoundingClientRect();
          const label = document.querySelector("#board strong");
          const viewport = document.querySelector("#boardScroll");
          return (
            cell.matches(":focus-visible") &&
            bounds.top >= -0.5 &&
            bounds.bottom <= document.querySelector("#primary").getBoundingClientRect().top &&
            bounds.left >= label.getBoundingClientRect().right - 0.5 &&
            bounds.right <= viewport.getBoundingClientRect().right + 0.5
          );
        });
        assert(visible, `${key} to cell ${index} at width ${width}`);
      };
      for (const language of ["zh-CN", "en"]) {
        await lang(language);
        await p.focus("#showDegrees");
        await p.locator("#boardScroll").evaluate((el) => {
          el.scrollLeft = 44;
        });
        for (let i = 0; i < 25; i++) await checkFocus(i, "Tab");
        for (let i = 23; i >= 0; i--) await checkFocus(i, "Shift+Tab");
        for (let i = 1; i < 150; i++) await checkFocus(i, "Tab");
        for (let i = 148; i >= 0; i--) await checkFocus(i, "Shift+Tab");
        await p.setViewportSize({ width, height: 300 });
        await p.selectOption("#high", { index: 0 });
        await cells.nth(language === "zh-CN" ? 27 : 102).press("Enter");
        await p.locator("#pad button").first().press("Enter");
        assert.equal(await p.locator("#pad .correct").count(), 1);
        await p.keyboard.press("Shift+Tab");
        await p.keyboard.press("Shift+Tab");
        await checkFocus(149, "Shift+Tab");
        await p.waitForSelector("#pad .correct", { state: "detached" });
        assert.match(await p.getAttribute("#board [aria-current]", "aria-label"), /空弦|Open/);
        await checkFocus(149);
        await p.selectOption("#high", { index: 24 });
        await p.setViewportSize({ width, height: 870 });
        await click("#flipStrings");
      }
    }
    await click("#showDegrees");
    await check("hint");
    await click("#showDegrees");
    await click("#reveal");
    await check("note feedback");
    await click("#modes button:nth-child(2)");
    await click("#reveal");
    await check("chord feedback");
    await click("#modes [data-page=shape]");
    const prompt = await p.innerText("#prompt"),
      label = prompt.split(" ").at(-1);
    const diagrams = p.locator("#reverse svg");
    assert.equal(await diagrams.count(), 4);
    const aria = await diagrams.evaluateAll((els) =>
      els.map((e) => e.getAttribute("aria-label")),
    );
    assert(aria.every((s) => s.startsWith("Name the chord")));
    assert.doesNotMatch(
      (await p.textContent("#reverse")).replaceAll("Fret", ""),
      /[A-G]/,
    );
    await lang("zh-CN");
    const cn = await diagrams.evaluateAll((els) =>
      els.map((e) => e.getAttribute("aria-label")),
    );
    const valid = cn.map((text) =>
      represents(
        label,
        diagramFrets(text).map((f, i) =>
          f === -1 ? -1 : ([40, 45, 50, 55, 59, 64][i] + f) % 12,
        ),
      ),
    );
    assert.equal(valid.filter(Boolean).length, 1);
    const wrong = valid.indexOf(false),
      right = valid.indexOf(true);
    await p.locator("#reverse button").nth(wrong).click();
    const score = await p.innerText("#results");
    await lang("en");
    assert.equal(await p.innerText("#prompt"), prompt);
    assert.deepEqual(
      await diagrams.evaluateAll((els) =>
        els.map((e) => e.getAttribute("aria-label")),
      ),
      aria,
    );
    await p.locator("#reverse button").nth(right).click();
    await check("reverse feedback");
    await lang("zh-CN");
    assert.equal(await p.innerText("#results"), score);
    await click("#review");
    assert.equal(await p.locator("#reverse button").count(), 4);
    await lang("en");
    await click("#reveal");
    await click("#another");
    await check("reverse");
    await tab(0);
    console.log(width, [...errors].slice(0, 15));
  }
  assert.deepEqual([...errors], []);
} finally {
  await browser.close();
}
