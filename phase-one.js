import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const url = process.env.PREVIEW_URL || "http://127.0.0.1:5186";
const legacy = {
  "anychord-v1": JSON.stringify({
    "0_C_major_-1_3_2_0_1_0": [
      {
        f: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0],
        notes: [-1, 0, 4, 7, 0, 4], pos: 1, level: 0,
        omitted: false, hint: "开放指型",
      },
      0, "C", "major",
    ],
  }),
  "anychord-course-v1": JSON.stringify({ id: 29, done: [0, 3, 18, 29] }),
  "anychord-language": "en",
  "anychord-low-string-first": "true",
};
try {
  for (const width of [1360, 390, 320]) {
    const mobile = width < 500;
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const press = (s) => (mobile ? page.tap(s) : page.click(s));
    const primary = (id) => press("#primary [data-page=" + id + "]");
    const language = (l) => press("header [data-lang=" + l + "]");
    const check = async () => {
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if ((await page.getAttribute("html", "lang")) === "en") {
        const text = await page.evaluate(() =>
          [...document.querySelectorAll("body *:not([data-lang])")]
            .flatMap((el) =>
              [...el.childNodes]
                .filter((n) => n.nodeType === 3)
                .map((n) => n.data)
                .concat(el.getAttribute("aria-label") || ""),
            )
            .filter((t) => /[\u3400-\u9fff]/.test(t)),
        );
        assert.deepEqual(text, []);
      }
    };
    await page.goto(url);
    assert(await page.isVisible("#home .empty"));
    assert.equal(await page.locator("#primary button").count(), 5);
    assert.equal(
      await page
        .locator("#primary")
        .evaluate((el) => getComputedStyle(el).position === "fixed"),
      mobile,
    );
    await press("#account button");
    assert(await page.isVisible("#profile .empty"));
    await page.evaluate((data) => {
      for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
    }, legacy);
    await page.reload();
    assert(await page.isVisible("#profile"));
    assert.equal(await page.locator("#profileCards .card").count(), 1);
    assert.equal(await page.getAttribute("#profileCards [data-key]", "data-key"),
      "0_C_major_-1_3_2_0_1_0");
    assert.equal(await page.getAttribute("#profileCards .diagram", "aria-label"),
      "C · Fingers – 3 2 – 1 – · Strings 6 to 1 Mute Fret 3 Fret 2 Open Fret 1 Open");
    assert.match(await page.innerText("#profileSettings"), /4 \/ 30/);
    await check();
    await press("#profile [data-lang=zh-CN]");
    assert.match(await page.innerText("#profileSettings"), /现场纠错/);
    await language("en");
    await primary("home");
    await check();
    await press("#home .continue");
    assert.match(await page.innerText("#topic"), /Lesson 30/);
    await press(".courseLinks button:first-child");
    assert(await page.isVisible("#lookup"));
    await press("#returnPage");
    await page.waitForSelector("#topic");
    assert.match(await page.innerText("#topic"), /Lesson 30/);
    await primary("home");
    for (const id of [
      "chords",
      "learn",
      "play",
      "notes",
      "name",
      "shape",
      "progress",
    ]) {
      if (id === "learn") await primary(id);
      else await press("#quick [data-page=" + id + "]");
      assert(page.url().endsWith("/" + id));
      await check();
      await language("zh-CN");
      await check();
      await language("en");
      if (id === "play") {
        await page.fill("#practiceForm textarea", "1564");
        await press("#practiceForm [type=submit]");
      } else if (["notes", "name", "shape"].includes(id)) {
        if (id === "notes")
          assert.equal(
            await page.locator("#board strong").first().innerText(),
            "String 6",
          );
        const prompt = await page.innerText("#prompt");
        await language("zh-CN");
        await language("en");
        assert.equal(await page.innerText("#prompt"), prompt);
        await press("#reveal");
      }
      await primary("home");
    }
    assert.equal(await page.locator("#home .activity button").count(), 4);
    await press("#home .activity [data-page=play]");
    assert.equal(await page.inputValue("#practiceForm textarea"), "1564");
    await press("#account button");
    await page.reload();
    await check();
    assert.equal(await page.locator("#profile .activity button").count(), 4);
    assert.equal(await page.locator("#profileCards .card").count(), 1);
    assert.deepEqual(
      await page.evaluate(
        (keys) =>
          Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])),
        Object.keys(legacy),
      ),
      legacy,
    );
    await press("#profileCards [data-key]");
    assert.equal(await page.locator("#profileCards .card").count(), 0);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("anychord-v1"))), {});
    await primary("chords");
    assert.equal(await page.locator("#grid [aria-pressed=true]").count(), 0);
    await press("#chordMenu [data-page=progress]");
    assert.equal(await page.locator("#paths button").count(), 14);
    await press("#analysis .chain button:first-child");
    await press("#returnPage");
    await page.waitForSelector("#analysis");
    await primary("learn");
    assert.equal(await page.locator("#chapters button").count(), 30);
    await page.setViewportSize({ width, height: 300 });
    const visibleFocus = async (selector) => {
      const visible = await page.locator(selector).evaluate((target) => {
        const nav = document.querySelector("#primary");
        const bottom = getComputedStyle(nav).position === "fixed"
          ? nav.getBoundingClientRect().top : innerHeight;
        const rect = target.getBoundingClientRect();
        const y = (Math.max(rect.top, 0) + Math.min(rect.bottom, bottom)) / 2;
        return target.matches(":focus-visible") &&
          rect.top < bottom && rect.bottom > 0 &&
          (!target.matches("button") || (rect.top >= 0 && rect.bottom <= bottom)) &&
          target.contains(document.elementFromPoint(rect.left + rect.width / 2, y));
      });
      assert(visible, selector + " at width " + width);
    };
    for (const locale of ["zh-CN", "en"]) {
      await language(locale);
      await primary("home");
      const shortcut = "#quick [data-page=chords]";
      await press(shortcut);
      assert.equal(await page.evaluate(() => scrollY), 0);
      await primary("home");
      await page.focus(shortcut);
      const saved = await page.evaluate(() => scrollY);
      await page.keyboard.press("Enter");
      await visibleFocus("#lookup");
      await page.press("#returnPage", "Enter");
      await page.waitForSelector("#home");
      await visibleFocus("#home");
      assert.equal(await page.evaluate(() => scrollY), saved);
      await page.goForward();
      await visibleFocus("#lookup");
      for (const selector of ["#chordMenu [data-page=lab]", "#modes [data-page=metro]"]) {
        if (selector.startsWith("#modes")) await primary("notes");
        await page.press(selector, "Enter");
        await visibleFocus(selector);
        await page.keyboard.press("Enter");
        await visibleFocus(selector);
      }
      await primary("home");
      await page.press("#home .activity [data-page=notes]", "Enter");
      await visibleFocus("#memory");
      await press("#account button");
      await page.press("#profile .activity [data-page=play]", "Enter");
      await visibleFocus("#practice");
      await primary("home");
      await page.press("#home .continue", "Enter");
      await visibleFocus("#topic");
    }
    if (width === 320) {
      for (const id of ["notes", "name", "shape", "changes", "metro", "rhythm", "strum", "picking"]) {
        await primary("notes");
        await press("#modes [data-page=" + id + "]");
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        assert(await page.evaluate(() => scrollY > 0));
        await primary("notes");
        assert.equal(await page.evaluate(() => scrollY), 0);
        assert.equal(await page.getAttribute("#modes [aria-current]", "data-page"), id);
      }
    }
    assert.deepEqual(errors, []);
    console.log("Phase one", width, "OK");
    await page.close();
  }
  for (const course of ["null", '{"id":3,"done":{}}', "{"]) {
    const page = await browser.newPage();
    page.setDefaultTimeout(4000);
    const damaged = {
      "anychord-course-v1": course,
      "anychord-v1": JSON.stringify({ ...JSON.parse(legacy["anychord-v1"]), broken: [null] }),
      "anychord-activity-v1": JSON.stringify({
        notes: null, name: { total: 3, correct: 2, ms: 1200, at: 1000 },
      }),
      "anychord-switch-v1": JSON.stringify([
        null, { at: 1e20 }, { at: 1000, pair: "C ↔ G", seconds: 5, bpm: "80", meter: "4/4" },
      ]),
    };
    await page.goto(url + "/#/profile");
    await page.evaluate((data) => {
      for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value);
    }, damaged);
    await page.reload();
    assert(await page.isVisible("#storageWarning"));
    assert.equal(await page.innerText("#profile .activity b"), "2 / 3");
    await page.click("#profileCards [data-key]");
    assert.equal(await page.locator("#profileCards .card").count(), 0);
    await page.click("#primary [data-page=learn]");
    await page.click("#complete");
    assert.equal(await page.getAttribute("#complete", "aria-pressed"), "true");
    await page.click("#account button");
    assert.match(await page.innerText("#profileSettings"), /1 \/ 30/);
    await page.click("#primary [data-page=notes]");
    await page.click("#reveal");
    await page.click("#modes [data-page=changes]");
    assert.match(await page.innerText("#changeLog"), /C ↔ G/);
    await page.click("#changes .transport button");
    await page.waitForFunction(() => parseInt(document.querySelector("#changes output").value) >= 1);
    await page.click("#changes .transport button");
    assert.equal(await page.locator("#changeLog p").count(), 2);
    await page.click("#account button");
    assert.equal(await page.innerText("#profile .activity [data-page=notes] b"), "0 / 1");
    assert.deepEqual(await page.evaluate((keys) =>
      Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)])),
    Object.keys(damaged)), damaged);
    await page.close();
  }
} finally {
  await browser.close();
}
