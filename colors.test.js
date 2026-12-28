import assert from "node:assert/strict";
import { chromium } from "playwright";
import { replayDuringFeedback } from "./replay-test.js";
import { previewUrl } from "./preview-url.js";
import { choices, grip, lanes, fixed, written } from "./color-model.js";
import { recommend } from "./color-context.js";
import { types } from "./music.js";

assert.deepEqual(fixed("add9"), [48, 52, 55, 62]);
assert.deepEqual(fixed("dim7"), [48, 51, 54, 57]);
assert.equal(written(59, { 11: "C♭" }), "C♭4");
assert.equal(written(60, { 0: "B♯" }), "B♯3");
const cOverE = { root: 0, notes: [52, 55, 60, 64] };
const doubledC = { root: 0, notes: [48, 55, 60, 64, 67] };
assert.deepEqual(lanes(cOverE), [60, 52, 55, 60, undefined, undefined, 64]);
assert.deepEqual(lanes(doubledC), [48, 48, 55, 60, 64, undefined, 67]);
const cShapes = [grip([0, "major", 0]), grip([0, "major", 1])];
assert.equal(recommend([5, 0, 3, 0, 0, 0], cOverE, cShapes), 1,
  "Instrumental anticipation favors the higher G4 top");
assert.equal(recommend([5, 0, 2, 0, 0, 0], cOverE, cShapes), 0,
  "Avoid doubling a high G4 vocal by choosing open C");
const samePitches = [
  [-1, 3, -1, 0, 1, 0],
  [-1, 3, 5, 5, 5, -1],
].map(f => ({ root: 0, bass: 0, notes: [48, 55, 60, 64], v: { f } }));
assert.equal(recommend([0, 0, 3, 0, 0, 0], cOverE, samePitches), 1,
  "Strumming favors x3555x over x3x010 with a skipped fourth string");
let count = 0;
for (let root = 0; root < 12; root++)
  for (const type of Object.keys(types)) {
    const list = choices(root, type);
    assert(list.length > 1);
    list.forEach((v, i) => {
      const notes = v.f
        .flatMap((f, j) => (f < 0 ? [] : [[40, 45, 50, 55, 59, 64][j] + f]))
        .sort((a, b) => a - b);
      const g = grip([root, type, i]);
      assert.deepEqual(g.notes, notes);
      assert(
        notes.every((n) => types[type].slice(2).includes((n - root) % 12)),
      );
      assert.deepEqual(
        lanes(g)
          .slice(1)
          .filter((n) => n != null),
        notes,
      );
      count++;
    });
  }
console.log(count, "grips");
const examples = {
  5: {
    source: "C diminished and minor triads above C3",
    pitches: [[48, 51, 54], [48, 51, 55]],
    outcome: [/Cdim.*牵引.*Cm.*纯五度/, /Cdim.*pull toward D♭.*Cm.*stable perfect fifth/],
  },
  6: {
    source: "Standard tuning x32010 and x35553",
    pitches: [[48, 52, 55, 60, 64], [48, 55, 60, 64, 67]],
    outcome: [/开放指型.*E4.*G4.*盖住歌手/, /open shape.*E4.*G4.*mask the singer/],
  },
  15: {
    source: "G/D xx0003 to Am/E xx2210",
    pitches: [[50, 55, 59, 67], [52, 57, 60, 64]],
    outcome: [/B3 ↑ C4.*略去 C4.*半音摩擦.*小三音/, /B3 to C4.*omitting C4.*semitone clash.*minor third/],
  },
};
async function jump(page, index) {
  const directory = page.locator("#arrange details").first();
  await directory.locator("summary").click();
  await directory.locator('[data-act="go' + index + '"]').click();
}
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 1360]) {
    const context = await browser.newContext({
      viewport: { width, height: 800 },
      hasTouch: width < 500,
      isMobile: width < 500,
    });
    context.setDefaultTimeout(5000);
    const p = await context.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      const start = OscillatorNode.prototype.start;
      window.played = [];
      OscillatorNode.prototype.start = function (...args) {
        window.played.push(
          Math.round(69 + 12 * Math.log2(this.frequency.value / 440)),
        );
        return start.apply(this, args);
      };
    });
    await p.clock.install();
    await p.goto(previewUrl("arrange"));
    const act = (name) =>
      p.locator('#arrange [data-act="' + name + '"]').click();
    const set = (name, index) =>
      p.selectOption('#arrange [data-field="' + name + '"]', { index });
    const check = async (en) => {
      const text = await p.innerText("#arrange");
      if (en)
        assert.deepEqual(
          text.split("\n").filter((line) => /[一-龥]/.test(line)),
          [],
        );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      assert.deepEqual(errors, []);
    };
    for (const en of [false, true]) {
      await p.click(en ? "[data-lang=en]" : "[data-lang=zh-CN]");
      await act("tab0");
      const directory = p.locator("#arrange details").first();
      assert.equal(await directory.locator("h3").count(), 10);
      assert.equal(await directory.locator("button").count(), 40);
      const debriefs = new Set();
      const hear = async (action, expected, source) => {
        await p.evaluate(() => (played.length = 0));
        await act(action);
        await p.waitForFunction(() => played.length > 0);
        assert.deepEqual(await p.evaluate(() => played), expected, source);
      };
      for (let number = 1; number <= 40; number++) {
        await jump(p, number - 1);
        const debrief = p.locator("#arrange details").last();
        await debrief.locator("summary").click();
        const explanation = await debrief.locator("p").innerText();
        assert(explanation.trim() && !debriefs.has(explanation), "Lesson " + number);
        debriefs.add(explanation);
        const example = examples[number];
        if (example) {
          assert.match(explanation, example.outcome[Number(en)], example.source);
          for (const [i, pitches] of example.pitches.entries())
            await hear("play" + i, pitches, example.source);
        }
        if (number <= 5)
          assert.equal(
            await p.locator("#arrange summary, #arrange button").filter({
              hasText: /More comparisons on C|更多同根对照|Compare real grips blind|转入真实指法盲听/,
            }).count(),
            0,
          );
        await check(en);
      }
      await jump(p, 0);
      await hear("play0", [48, 52, 55], "C major triad");
      await act("x");
      await act("answer0");
      await act("complete");
      await p.reload();
      assert.equal(
        await directory.locator('[aria-pressed="true"]').getAttribute("data-act"),
        "go1",
      );
      await act("tab2");
      await act("copy");
      const answers = p.locator('#arrange [data-act^="answer"]');
      const disabled = () => answers.evaluateAll(nodes => nodes.map(b => b.disabled));
      const openC = [48, 52, 55, 60, 64];
      await p.evaluate(() => (played.length = 0));
      await act("x");
      for (let trial = 1; trial <= 3; trial++) {
        const count = [5, 20, 30][trial - 1];
        await p.waitForFunction(n => played.length === n, count);
        const pitches = await p.evaluate(() => played.slice(-5));
        const target = pitches.join() === openC.join() ? 0 : 1;
        if (target) assert.deepEqual(pitches, doubledC.notes);
        const hit = trial !== 2;
        await act("answer" + (hit ? target : 1 - target));
        if (trial === 3) break;
        const delay = hit ? 800 : 1600;
        await p.clock.fastForward(delay - 300);
        await act(hit ? "play0" : "play1");
        await p.waitForFunction(n => played.length === n, count + 5);
        await p.clock.fastForward(delay - 200);
        assert.deepEqual(await disabled(), [true, true]);
        assert.deepEqual(await p.evaluate(() => played.slice(-5)), hit ? openC : doubledC.notes);
        await replayDuringFeedback(p, p.locator('#arrange [data-act="x"]'), delay, !hit);
        if (hit) assert.deepEqual(await p.evaluate(() => played.slice(-5)), pitches);
        assert.deepEqual(await disabled(), [true, true]);
        await p.clock.fastForward(250);
      }
      const finished = (en ? "Finished " : "完成 ") + "2 / 3";
      assert((await p.innerText(".result")).endsWith(finished));
      assert.deepEqual(await disabled(), [true, true]);
      await p.clock.fastForward(1800);
      assert.equal(await p.evaluate(() => played.length), 30);
      assert.deepEqual(await disabled(), [true, true]);
      await p.evaluate(() => (played.length = 0));
      await act("x");
      await p.waitForFunction(() => played.length === 5);
      assert.equal(await p.innerText(".result"), en ? "Match X" : "判断 X");
      assert.deepEqual(await disabled(), [false, false]);
      await act("answer0");
      await p.waitForFunction(() => played.length === 10);
      assert.match(await p.innerText(".result"), en ? /Next 2 \/ 3$/ : /下一题 2 \/ 3$/);
      await check(en);
      await act("tab3");
      assert.equal(await p.inputValue("#arrange textarea"), "1 5 6m 4");
      const barreLabel = (en ? "Fret 3" : "三品") + " · C3 · 2";
      for (const field of ["grip-0-0", "grip-1-0"])
        assert.equal(await p.textContent('[data-field="' + field + '"] option:nth-child(2)'), barreLabel);
      const cards = p.locator(".laneGrid").nth(1).locator("article");
      assert.match(await cards.nth(0).innerText(), /C\/E/);
      for (const token of ["↓D3", "→G3", "↓B3", "↑G4"])
        assert((await cards.nth(1).innerText()).includes(token));
      await p.evaluate(() => (played.length = 0));
      await act("play-1-1");
      await p.waitForFunction(() => played.length === 4);
      assert.deepEqual(await p.evaluate(() => played), [50, 55, 59, 67]);
      await set("grip-0-0", 1);
      await set("grip-1-1", 0);
      await act("apply");
      for (const [field, index] of [["grip-0-0", 1], ["grip-1-1", 0]])
        assert.equal(await p.locator('[data-field="' + field + '"]').evaluate(el => el.selectedIndex), index);
      await p.fill("#arrange textarea", "2m7 5(7) 1maj7");
      await p.click(en ? "[data-lang=zh-CN]" : "[data-lang=en]");
      assert.equal(await p.inputValue("#arrange textarea"), "2m7 5(7) 1maj7");
      assert.equal(await cards.count(), 0);
      await p.click(en ? "[data-lang=en]" : "[data-lang=zh-CN]");
      await act("apply");
      await set("key", 2);
      assert.match(await p.innerText(".maps"), /Em7/);
      await check(en);
      await act("tab4");
      for (const field of ["pos0", "pos1"])
        assert.equal(await p.textContent('[data-field="' + field + '"] option:nth-child(2)'), barreLabel);
      const sections = en
        ? [/fewer strings.*verse melody/, /chorus.*more strings.*top note/, /one voice.*transition/]
        : [/主歌.*少弹.*旋律/, /副歌.*多弹.*最高音/, /过渡.*一个声部/];
      const feedback = p.locator("#arrange li");
      await set("ctx2", 3);
      for (const [part, expected] of sections.entries()) {
        await set("ctx3", part);
        assert.match(await feedback.nth(3).innerText(), expected);
        assert.doesNotMatch(await feedback.nth(2).innerText(), /overlap|重叠/);
      }
      await set("ctx2", 0);
      await set("ctx3", 0);
      assert.match(await feedback.nth(3).innerText(), en ? /lyrics/ : /歌词/);
      for (let i = 0; i < 8; i++) {
        await set("ctx1", i);
        await act("style");
        await check(en);
      }
      await act("tab5");
      await set("ctx2", 3);
      for (let i = 0; i < 6; i++) {
        await set("ctx3", i % 3);
        await set("ctx0", i);
        await act("suggest");
        await p.fill("#arrange textarea", "<b>my reason</b>");
        await act("evaluate");
        assert.equal(await feedback.count(), 6);
        assert.match(await feedback.nth(3).innerText(), sections[i % 3]);
        await check(en);
      }
      assert.doesNotMatch(await p.innerText("#arrange"), /Both .1 semitone|两边[升降]半音/);
      const rootA = p.locator('#arrange [data-field="root0"]');
      const original = await rootA.inputValue();
      await set("root1", 7);
      assert.equal(await rootA.inputValue(), original);
      assert.match(await p.innerText("#arrange article h3 >> nth=1"), /^B · G/);
      await act("save");
      assert.doesNotMatch(await p.innerText("#arrange"), /Compare B|对比 B/);
      await check(en);
      assert.equal(
        await p.locator(".savedNote").first().innerText(),
        "<b>my reason</b>",
      );
      await act("open0");
      assert.equal(await p.inputValue("#arrange textarea"), "<b>my reason</b>");
      await set("pos0", 1);
      assert.equal(await p.inputValue("#arrange textarea"), "<b>my reason</b>");
      await set("ctx1", 0);
      await act("style");
      assert.equal(await p.inputValue("#arrange textarea"), "");
      await act("save");
      assert.equal(await p.locator(".savedNote").first().textContent(), "");
      await p.click("#primary [data-page=play]");
      const analyze = p.locator("#practice [data-page=arrange]");
      assert(await analyze.isHidden());
      await p.fill("#practiceForm textarea", "1564");
      assert(await analyze.isVisible());
      await p.click("#practiceGrid button");
      await p.selectOption("#gripDialog select", { index: 1 });
      await p.click("#dismiss");
      await analyze.click();
      const imported = p.locator(".laneGrid article").first();
      for (const reapply of [false, true]) {
        if (reapply) await act("apply");
        assert.deepEqual(await imported.locator("div > small + b").allTextContents(),
          ["C3", "C3", "G3", "C4", "E4", "—", "G4"], "C barre x35553 in standard tuning");
      }
      await p.evaluate(() => (played.length = 0));
      await act("play-0-0");
      await p.waitForFunction(() => played.length === 5);
      assert.deepEqual(await p.evaluate(() => played), doubledC.notes);
      await check(en);
      console.log(width, en ? "EN" : "ZH", "40 lessons, audio, tools OK");
    }
    await p.click('#arrange [data-page=lab]');
    await p.click('#lab [data-color="0"]');
    const summary = await p.locator("#lab .compare div").allTextContents();
    assert.match(summary[0], /C · G$/);
    assert.match(summary[1], / E$/);
    assert.match(summary[2], / E♭$/);
    await p.click('#lab [data-page=arrange]');
    const other = await context.newPage();
    await other.goto(previewUrl("arrange"));
    await act("tab0");
    await jump(p, 2);
    await act("complete");
    await jump(other, 4);
    await other.click('#arrange [data-act=complete]');
    await p.reload();
    for (const i of [2, 4])
      assert.match(await p.textContent('#arrange [data-act=go' + i + ']'), /✓/);
    await act("tab4");
    await p.fill("#arrange textarea", "根音");
    await act("save");
    assert.equal(await p.locator(".savedNote").first().innerText(), "根音");
    await other.click('#arrange [data-act=tab4]');
    await other.fill("#arrange textarea", "other tab");
    await other.click('#arrange [data-act=save]');
    p.once("dialog", dialog => dialog.accept());
    await act("remove0");
    assert.equal(await p.locator(".savedNote").first().innerText(), "other tab");
    await act("open0");
    assert.equal(await p.inputValue("#arrange textarea"), "other tab");
    const selectors = p.locator("#arrange .contextGrid select");
    const lastOptions = await selectors.evaluateAll(nodes =>
      nodes.map(node => node.options.length - 1),
    );
    for (const [i, index] of lastOptions.entries()) await set("ctx" + i, index);
    await p.fill("#arrange textarea", "根音 · Bass");
    await act("save");
    await p.evaluate(() => {
      const key = "anychord-arrangements-v1";
      const [saved] = JSON.parse(localStorage.getItem(key));
      const { ctx } = saved;
      const invalid = [
        ctx.slice(1),
        [...ctx, 0],
        ctx.with(0, -1),
        ctx.with(1, 0.5),
        ...ctx.map((value, i) => ctx.with(i, value + 1)),
      ];
      localStorage.setItem(key, JSON.stringify([
        saved,
        ...invalid.map(ctx => ({ ...saved, ctx, note: "invalid" })),
      ]));
    });
    for (const lang of ["zh-CN", "en"]) {
      await p.click("[data-lang=" + lang + "]");
      await p.reload();
      await act("tab6");
      assert.deepEqual(await p.locator(".savedNote").allTextContents(), ["根音 · Bass"]);
      await act("open0");
      assert.deepEqual(
        await selectors.evaluateAll(nodes => nodes.map(node => node.selectedIndex)),
        lastOptions,
        "Every final selector option must survive a bilingual saved arrangement round trip",
      );
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await browser.close();
}
