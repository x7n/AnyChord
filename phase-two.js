import { previewUrl } from "./preview-url.js";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { frequencies } from "./sound.js";
import { selections } from "./shapes.js";
import { types } from "./music.js";
import { reverseTargets } from "./memory.js";

const triads = [
  [0, 4, 7],
  [7, 0, 4, 0],
  [2, 6, 9],
  [4, 8, 11],
  [5, 9, 0],
].map((notes) => ({ v: { notes } }));
assert.deepEqual(reverseTargets(triads.slice(0, 4)), []);
assert.deepEqual(reverseTargets(triads), triads);
for (let root = 0; root < 12; root++)
  for (const t of Object.keys(types))
    for (const v of selections(root, t)) {
      const hz = frequencies(v.f);
      assert.equal(hz.length, v.f.filter((x) => x >= 0).length);
      assert.deepEqual(
        hz.map((x) => Math.round(69 + 12 * Math.log2(x / 440))),
        v.f.flatMap((f, i) => (f < 0 ? [] : [[40, 45, 50, 55, 59, 64][i] + f])),
      );
    }
async function checkVoicings(page, scope) {
  const linked = await page.locator(scope).evaluate((root) => {
    const diagrams = [...document.querySelectorAll(".diagram[id]")];
    const controls = [...root.querySelectorAll("[data-key], .hear")];
    return new Set(diagrams.map((svg) => svg.id)).size === diagrams.length &&
      controls.length > 0 && controls.every((control) => {
        const diagram = control.closest(".card, .example, article").querySelector(".diagram");
        return document.getElementById(control.getAttribute("aria-describedby")) === diagram &&
          /按弦指号|Fingers/.test(diagram.getAttribute("aria-label"));
      });
  });
  assert(linked, scope);
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1360, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      isMobile: width < 500,
      hasTouch: width < 500,
    });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.sounds = [];
      const proto = OscillatorNode.prototype;
      const original = proto.start,
        disconnect = proto.disconnect;
      proto.start = function (at) {
        this.row = { at, hz: this.frequency.value };
        sounds.push(this.row);
        return original.call(this, at);
      };
      proto.disconnect = function () {
        this.row.off = true;
        return disconnect.call(this);
      };
    });
    const press = (s) => (width < 500 ? page.tap(s) : page.click(s));
    const language = (l) => press('header [data-lang="' + l + '"]');
    const check = async () => {
      const leaks = await page.evaluate(() =>
        [
          document.body.innerText,
          ...Array.from(
            document.querySelectorAll("[aria-label]"),
            (x) => x.ariaLabel,
          ),
        ]
          .join("\n")
          .split("\n")
          .filter((x) => /[一-龥]/.test(x.replaceAll("中文", ""))),
      );
      assert.deepEqual(leaks, []);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    };
    await page.goto(previewUrl("chords"));
    assert.equal(await page.title(), "AnyChord · 吉他和弦指法库");
    if (width === 1360) {
      const ax = await page.context().newCDPSession(page);
      for (const [locale, save, listen, grip] of [
        ["zh-CN", "收藏指法", "▶ 试听", "C · 按弦指号 – 3 2 – 1 – · 六弦至一弦 不弹 三品 二品 空弦 一品 空弦"],
        ["en", "Save shape", "▶ Listen", "C · Fingers – 3 2 – 1 – · Strings 6 to 1 Mute Fret 3 Fret 2 Open Fret 1 Open"],
      ]) {
        await language(locale);
        const { nodes } = await ax.send("Accessibility.getFullAXTree");
        for (const action of [save, listen])
          assert(nodes.some((node) => node.role.value === "button" &&
            node.name?.value === action && node.description?.value === grip), action);
      }
      await ax.detach();
      await press("#views button:last-child");
      await checkVoicings(page, "#grid");
      await press("#views button:first-child");
    }
    await language("en");
    assert.equal(await page.title(), "AnyChord · Guitar chord library");
    await page.reload();
    assert.equal(await page.title(), "AnyChord · Guitar chord library");
    await press("#lookup .hear");
    await page.waitForFunction(() => sounds.length >= 5);
    assert.equal(await page.innerText("#lookup .hear"), "■ Stop");
    await checkVoicings(page, "#grid");
    assert.deepEqual(
      await page.evaluate(() =>
        sounds.map((x) => Math.round(69 + 12 * Math.log2(x.hz / 440))),
      ),
      [48, 52, 55, 60, 64],
    );
    await press("#lookup .card:nth-child(2) .hear");
    assert(await page.evaluate(() => sounds.slice(0, 5).every((x) => x.off)));
    await press("#lookup .card:nth-child(2) .hear");
    assert(await page.evaluate(() => sounds.every((x) => x.off)));
    await press("#chordMenu [data-page=lab]");
    await check();
    const compared = () => page.locator("#lab .compare div").allTextContents();
    assert.deepEqual(await compared(), [
      "Shared tones C · E · G",
      "Only A —",
      "Only B B",
    ]);
    await page.selectOption(
      "#lab .side:last-child label:nth-of-type(2) select",
      "major",
    );
    await page.selectOption(
      "#lab .side:last-child label:nth-of-type(3) select",
      { index: 2 },
    );
    assert.equal(
      await page.getAttribute("#lab .side:last-child .hear", "data-sound"),
      "8,10,10,9,8,8",
    );
    assert.deepEqual(await compared(), [
      "Shared tones C · E · G",
      "Only A —",
      "Only B —",
    ]);
    await page.selectOption(
      "#lab .side:first-child label:nth-of-type(2) select",
      "7",
    );
    assert.deepEqual(await compared(), [
      "Shared tones C · E",
      "Only A B♭",
      "Only B G",
    ]);
    for (const t of Object.keys(types)) {
      await page.selectOption(
        "#lab .side:first-child label:nth-of-type(2) select",
        t,
      );
      await check();
    }
    await checkVoicings(page, "#lab");
    await press("#lab .hear");
    await press("#lab .side:last-child .hear");
    await language("zh-CN");
    assert.equal(await page.innerText("#lab h1"), "色彩实验室");
    await press("#primary [data-page=notes]");
    assert(await page.evaluate(() => sounds.every((x) => x.off)));
    await press("#modes [data-page=changes]");
    await language("en");
    await check();
    assert.match(await page.innerText("#changes .compare"), /Keep/);
    await checkVoicings(page, "#changes");
    await page.fill("#changes input[type=number]", "200");
    await page.selectOption("#changes .clock select", "2/4");
    await page.evaluate(() => (sounds.length = 0));
    await press("#changes .transport button");
    await page.waitForSelector("#changes .side:first-child[aria-current=true]");
    await page.waitForSelector("#changes .side:last-child[aria-current=true]");
    await page.waitForFunction(() => sounds.length >= 5);
    const beats = await page.evaluate(() => sounds.slice(0, 5));
    assert.deepEqual(
      beats.map((x) => x.hz),
      [1400, 880, 1400, 880, 1400],
    );
    for (let i = 1; i < 5; i++)
      assert(Math.abs(beats[i].at - beats[i - 1].at - 0.3) < 0.001);
    await press("#modes [data-page=metro]");
    await check();
    await page.selectOption("#metro select", "6/8");
    assert.equal(await page.locator("#metro .beats button").count(), 6);
    await press("#metro .beats button");
    await press("#metro .transport button");
    await language("zh-CN");
    assert.equal(await page.innerText("#metro .transport button"), "停止");
    await press("#metro .transport button");
    await press("#modes [data-page=changes]");
    await page.reload();
    assert.equal(await page.title(), "AnyChord · 吉他和弦指法库");
    await page.waitForSelector("#changeLog p");
    await language("en");
    await check();
    assert.match(await page.innerText("#changeLog"), /200 BPM/);
    assert.deepEqual(errors, []);
    console.log(
      width,
      "pitches, stop, A/B, bilingual controls, beats and history OK",
    );
    await page.close();
  }
  const context = await browser.newContext();
  const [a, b] = await Promise.all([context.newPage(), context.newPage()]);
  await a.goto(previewUrl("chords"));
  const old = {
    f: [0, 2, 2, -1, -1, -1], fingers: [0, 1, 3, 0, 0, 0],
    notes: [4, 11, 4, -1, -1, -1], pos: 2, level: 2,
    omitted: false, hint: "开放指型",
  };
  await a.evaluate(
    (v) =>
      localStorage.setItem(
        "anychord-v1",
        JSON.stringify({ "4_E_5_0_2_2_-1_-1_-1": [v, 4, "E", "5"] }),
      ),
    old,
  );
  await b.goto(previewUrl("profile"));
  await b.waitForSelector("#profileCards .tag");
  assert.equal(await b.textContent("#profileCards .tag"), "入门");
  const profileHeart = b.locator("#profileCards [data-key]");
  assert.equal(await profileHeart.getAttribute("data-key"), "4_E_5_0_2_2_-1_-1_-1");
  assert.equal(await b.getAttribute("#profileCards .diagram", "aria-label"),
    "E5 · 按弦指号 – 1 3 – – – · 六弦至一弦 空弦 二品 二品 不弹 不弹 不弹");
  await checkVoicings(b, "#profileCards");
  await profileHeart.focus();
  await a.locator("#grid [data-key]").first().click();
  await b.waitForSelector('#grid [data-key][aria-pressed=true]', {
    state: "attached",
  });
  assert(await profileHeart.evaluate((el) => el === document.activeElement));
  await b.click("#primary [data-page=chords]");
  await b.locator("#grid [data-key]").nth(1).click();
  assert.equal(
    await a.evaluate(
      () => Object.keys(JSON.parse(localStorage.getItem("anychord-v1"))).length,
    ),
    3,
  );
  await b.click("#saved");
  const heart = b.locator("dialog [data-key]").first();
  await checkVoicings(b, "dialog[open]");
  await heart.focus();
  await a.click("#saved");
  await a.locator("dialog [data-key]").first().click();
  await b.waitForSelector("dialog [data-key][aria-pressed=false]");
  assert(await heart.evaluate((el) => el === document.activeElement));
  await heart.click();
  assert.deepEqual(await b.evaluate(() =>
    JSON.parse(localStorage.getItem("anychord-v1"))["4_E_5_0_2_2_-1_-1_-1"]),
    [{ ...old, level: 0 }, 4, "E", "5"]);
  assert(await heart.evaluate((el) => el === document.activeElement));
  assert.equal(await b.textContent("dialog .card:first-child .tag"), "入门");
  await b.keyboard.press("Tab");
  assert(await b.locator("dialog .zoom:focus").count());
  await b.keyboard.press("Enter");
  assert.equal(await b.locator("dialog article > .diagram").count(), 1);
  await checkVoicings(b, "dialog[open]");
  assert.equal(await b.evaluate(() => document.activeElement.id), "close");
  await b.keyboard.press("Enter");
  assert.equal(await b.evaluate(() => document.activeElement.id), "saved");
  await b.locator("#grid [data-key]").nth(2).click();
  await b.setViewportSize({ width: 390, height: 300 });
  await b.click("#saved");
  const hearts = b.locator("dialog [data-key]");
  const fourth = await hearts.nth(3).getAttribute("data-key");
  await hearts.nth(2).click();
  assert.equal(await b.getAttribute("dialog :focus", "data-key"), fourth);
  assert(await b.locator("dialog[open]").evaluate((el) => el.scrollTop > 0));
  await hearts.last().click();
  assert(await hearts.last().evaluate((el) => el === document.activeElement));
  await heart.click();
  await heart.click();
  assert.equal(await b.evaluate(() => document.activeElement.id), "close");
  await b.setViewportSize({ width: 1280, height: 720 });
  for (const tab of [a, b]) {
    await tab.click("#close");
    await tab.click("#primary [data-page=learn]");
  }
  await a.click("#complete");
  await b.click("#next");
  await b.click("#complete");
  assert.deepEqual(
    await a.evaluate(
      () => JSON.parse(localStorage.getItem("anychord-course-v1")).done,
    ),
    [0, 1],
  );
  await a.click("#complete");
  await b.click("#prev");
  await b.click("#complete");
  await a.click("#complete");
  assert.equal(await a.getAttribute("#complete", "aria-pressed"), "true");
  await b.click("[data-jump=topic]");
  assert.equal(await b.evaluate(() => document.activeElement.id), "topic");
  for (const [panel, index] of [["home", 9], ["profile", 10]]) {
    await b.click(panel === "home" ? "#primary [data-page=home]" : "#account button");
    await a.locator("#chapters button").nth(index).click();
    await b.click("#" + panel + " .continue");
    assert.equal(await b.evaluate(() => document.activeElement.id), "topic");
    assert.equal(
      await b.locator("#chapters button").nth(index).getAttribute("aria-current"),
      "step",
    );
    assert.equal(
      await b.evaluate(() => JSON.parse(localStorage.getItem("anychord-course-v1")).id),
      index,
    );
    await b.click("#returnPage");
    await b.waitForSelector("#" + panel);
    assert.equal(await b.evaluate(() => document.activeElement.id), panel);
  }
  await b.click("#primary [data-page=home]");
  await b.click("#quick [data-page=shape]");
  assert.equal(await b.evaluate(() => document.activeElement.id), "memory");
  await b.click("#reveal");
  assert.equal(await b.locator("#reverse button:disabled").count(), 4);
  for (const panel of ["home", "profile"]) {
    await b.click(
      panel === "home" ? "#primary [data-page=home]" : "#account button",
    );
    await b.click("#" + panel + " .activity [data-page=shape]");
    assert.equal(await b.evaluate(() => document.activeElement.id), "memory");
  }
  await b.click("#primary [data-page=chords]");
  await b.locator("#grid [data-key]").first().click();
  await b.click("#account button");
  await profileHeart.click();
  assert.equal(await b.evaluate(() => document.activeElement.id), "favoriteTitle");
  await b.click("#primary [data-page=notes]");
  assert.match(await b.innerText("#rules"), /1 是主音/);
  await b.click("#reveal");
  for (const mode of [0, 1]) {
    await b.locator("#answerMode button").nth(mode).click();
    for (const action of ["#another", "#review"]) {
      await b.press(action, "Enter");
      assert.equal(await b.locator("#pad button:enabled:focus").count(), 1);
    }
  }
  await b.click("#modes [data-page=shape]");
  assert.match(await b.innerText("#rules"), /四张图/);
  for (const action of ["#another", "#review"]) {
    await b.click(action);
    assert(await b.locator("#reverse button:first-child:focus").count());
  }
  await b.click("#modes [data-page=name]");
  assert.match(await b.innerText("#rules"), /接受等音/);
  await b.click("#reveal");
  const cdp = await context.newCDPSession(b);
  for (const action of ["#another", "#review"]) {
    if (action === "#review") await b.click("header [data-lang=en]");
    await b.click(action);
    assert.equal(await b.evaluate(() => document.activeElement.id), "guess");
    for (const answered of [false, true]) {
      if (answered) {
        if (action === "#review") {
          await b.click("#reveal");
          assert.match(await b.innerText("#feedback"), /^Revealed\. Added to review/);
          await b.click("header [data-lang=zh-CN]");
          assert.match(await b.innerText("#feedback"), /^已揭晓，计入错题/);
          await b.click("header [data-lang=en]");
        } else {
          await b.fill("#guess", "H");
          await b.press("#guess", "Enter");
          assert.match(await b.innerText("#feedback"), /^回答错误.*错题复练/);
          await b.click("header [data-lang=en]");
          assert.match(await b.innerText("#feedback"), /^Incorrect\. Select Review mistakes/);
          await b.click("header [data-lang=zh-CN]");
        }
        assert(await b.isDisabled("#submitGuess"));
        assert(await b.isEnabled("#review"));
      }
      assert.equal(await b.isDisabled("#guess"), answered);
      const { nodes } = await cdp.send("Accessibility.getFullAXTree");
      const input = nodes.find((n) => n.role.value === "textbox");
      assert.match(input.description.value, action === "#review"
        ? /Fingers.*Strings 6 to 1/
        : /按弦指号.*六弦至一弦/);
      assert.equal(input.description.value, await b.locator("#anonymous svg").getAttribute("aria-label"));
    }
  }
  await b.click("#primary [data-page=learn]");
  await b.locator("#chapters button").nth(6).click();
  const intervals = [
    "Unison",
    "Minor second",
    "Major second · whole step",
    "Minor third",
    "Major third",
    "Perfect fourth",
    "Augmented fourth",
    "Perfect fifth",
  ];
  for (const [semitones, interval] of intervals.entries()) {
    await b.locator("#neck button").nth(semitones).click();
    assert((await b.innerText("#distance")).endsWith(" · " + interval));
  }
  const exercise = await b.locator("#neck button").last().elementHandle();
  await b.click("#primary [data-page=notes]");
  await b.click("#modes [data-page=changes]");
  const bpm = "#changes input[type=number]";
  await b.fill(bpm, "117");
  await b.selectOption("#changes .clock select", "3/4");
  const tempo = await b.locator(bpm).elementHandle();
  await b.click("#primary [data-page=home]");

  async function trainInOtherTab(speed) {
    await a.click("#primary [data-page=learn]");
    await a.locator("#chapters button").nth(6).click();
    await a.click("#complete");
    await a.click("#next");
    await a.click("#primary [data-page=notes]");
    await a.click("#modes [data-page=changes]");
    await a.fill(bpm, speed);
    await a.click("#changes .transport button");
    await a.waitForSelector("#changes [aria-current=true]");
    await a.waitForFunction(
      () => parseInt(document.querySelector("#changes output").value) > 0,
    );
    await a.click("#changes .transport button");
  }
  async function checkProgress(completed) {
    await b.waitForSelector("#lesson");
    assert.equal(await b.getAttribute("#complete", "aria-pressed"), String(completed));
    assert.equal(await b.locator("#bar").evaluate((bar) => bar.value), completed ? 3 : 2);
    const current = b.locator("#chapters [aria-current]");
    assert.equal(await current.locator(".mark").innerText(), completed ? "✓" : "");
    assert.equal((await current.getAttribute("aria-label")).includes("completed"), completed);
    assert(await exercise.evaluate((el) => el.isConnected && el.ariaPressed === "true"));
    assert.equal(await b.evaluate(() =>
      JSON.parse(localStorage.getItem("anychord-course-v1")).id), 7);
  }
  async function checkHistory(speeds) {
    await b.waitForSelector("#changes");
    const rows = await b.locator("#changeLog p").allTextContents();
    assert.deepEqual(rows.map((row) => row.match(/(\d+) BPM/)[1]), speeds);
    assert(await tempo.evaluate((el) => el.isConnected && el.value === "117"));
    assert.equal(await b.inputValue("#changes .clock select"), "3/4");
  }
  await trainInOtherTab("123");
  await b.click("#account button");
  await b.click("#primary [data-page=home]");
  assert.match(await b.innerText("#home .continue"), /3 \/ 30/);
  await b.click("#primary [data-page=learn]");
  await checkProgress(true);
  await b.click("#primary [data-page=home]");
  await b.click("#home .activity [data-page=changes]");
  await checkHistory(["123"]);
  await trainInOtherTab("145");
  await b.goBack();
  await b.goBack();
  await checkProgress(false);
  await b.goForward();
  await b.goForward();
  await checkHistory(["145", "123"]);
  await context.close();
  console.log("Legacy E5, two-tab favorites, lesson progress and focus OK");
  const denied = await browser.newPage();
  denied.setDefaultTimeout(4000);
  await denied.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    });
    window.AudioContext = undefined;
  });
  await denied.goto(previewUrl("chords"));
  await denied.click("header [data-lang=en]");
  assert.match(
    await denied.innerText("#storageWarning"),
    /storage unavailable/,
  );
  await denied.click("#grid .hear");
  assert.match(
    await denied.locator("#grid .hear").first().innerText(),
    /unavailable/,
  );
  await denied.click("#primary [data-page=notes]");
  assert.match(await denied.innerText("#prompt"), /Which degree\?$/);
  assert.equal(await denied.innerText("#review"), "Review mistakes (0)");
  const stats = await denied.innerText("#results");
  await denied.click("#showDegrees");
  await denied.click("#reveal");
  assert.equal(await denied.innerText("#results"), stats);
  assert.match(await denied.innerText("#feedback"), /Unscored/);
  await denied.click("header [data-lang=zh-CN]");
  assert.match(await denied.innerText("#feedback"), /提示练习揭晓，不计分/);
  await denied.click("#showDegrees");
  await denied.click("#board [aria-label=六弦一品]");
  await denied.click("#board [aria-label=六弦空弦]");
  const tapNote = (name) =>
    denied.locator("#pad").getByRole("button", { name, exact: true }).click();
  await tapNote("C");
  await denied.click("#showDegrees");
  assert.match(await denied.innerText("#hintStatus"), /首答已计分/);
  await denied.click("header [data-lang=en]");
  assert.match(await denied.innerText("#hintStatus"), /first attempt was scored/);
  await denied.click("#reveal");
  assert.match(await denied.innerText("#feedback"), /Added to review/);
  assert.equal(await denied.innerText("#review"), "Review mistakes (1)");
  assert.match(await denied.innerText("#results"), /0 \/ 1/);
  await denied.click("#review");
  await tapNote("C");
  await denied.click("#showDegrees");
  await denied.click("#showDegrees");
  await tapNote("E");
  assert.match(await denied.innerText("#feedback"), /First attempt kept/);
  assert.match(await denied.innerText("#results"), /0 \/ 2/);
  console.log("Blocked storage, unavailable audio and unscored hint reveal OK");
} finally {
  await browser.close();
}
