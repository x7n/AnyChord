import { previewUrl } from "./preview-url.js";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { stimulus } from "./ear.js";

const drills = {
  ear: ["Scale degrees", "听音猜级数"],
  interval: ["Intervals", "音程识别"],
  quality: ["Chord quality", "和弦性质识别"],
  triad: ["Diatonic chords", "顺阶和弦级数"],
};

const intervals = [
  ["Minor second", "小二度"],
  ["Major second", "大二度"],
  ["Minor third", "小三度"],
  ["Major third", "大三度"],
  ["Perfect fourth", "纯四度"],
  ["Tritone", "三全音"],
  ["Perfect fifth", "纯五度"],
  ["Minor sixth", "小六度"],
  ["Major sixth", "大六度"],
  ["Minor seventh", "小七度"],
  ["Major seventh", "大七度"],
  ["Octave", "纯八度"],
];
const qualities = [
  ["Major triad", "大三和弦", "0,4,7"],
  ["Minor triad", "小三和弦", "0,3,7"],
  ["Diminished triad", "减三和弦", "0,3,6"],
  ["Augmented triad", "增三和弦", "0,4,8"],
  ["Dominant seventh", "属七和弦", "0,4,7,10"],
  ["Major seventh", "大七和弦", "0,4,7,11"],
  ["Minor seventh", "小七和弦", "0,3,7,10"],
];
const degrees = ["1", "2", "3", "4", "5", "6", "7"].map((n) => [n, n]);
const keys = [
  ["C", 48], ["D♭", 49], ["D", 50], ["E♭", 51], ["E", 52], ["F", 53],
  ["F♯", 54], ["G", 55], ["A♭", 56], ["A", 57], ["B♭", 58], ["B", 59],
  ["C", 48], ["C♯", 49], ["D", 50], ["E♭", 51], ["E", 52], ["F", 53],
  ["F♯", 54], ["G", 55], ["G♯", 56], ["A", 57], ["B♭", 58], ["B", 59],
];
for (const [key, [, tonic]] of keys.entries()) {
  const scale = key < 12 ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10];
  for (let i = 0; i < 7; i++) {
    const q = { key, answer: i + 1 };
    const triad = [i, i + 2, i + 4].map(
      (j) => tonic + scale[j % 7] + (j >= 7 ? 12 : 0),
    );
    assert.deepEqual(stimulus("ear", q).sound, [[tonic], [triad[0]]]);
    assert.deepEqual(stimulus("triad", q).sound, [[tonic], triad]);
  }
}
assert.equal(stimulus("triad", { key: 6, answer: 7 }).name, "E♯dim");
assert.equal(stimulus("ear", { key: 13, answer: 3 }).name, "E");
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1280, 320]) {
    const phone = width === 320;
    const p = await browser.newPage({
      viewport: { width, height: 800 },
      hasTouch: phone,
      isMobile: phone,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.addInitScript(() => {
      window.events = [];
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (at) {
        window.events.push({ node: this, at, hz: this.frequency.value });
        return start.call(this, at);
      };
      const disconnect = OscillatorNode.prototype.disconnect;
      OscillatorNode.prototype.disconnect = function (...args) {
        const event = window.events.find((e) => e.node === this);
        if (event) event.done = true;
        return disconnect.apply(this, args);
      };
    });
    const press = (s) => (phone ? p.tap(s) : p.click(s));
    const audio = async (button, count) => {
      await p.evaluate(() => {
        window.events = [];
      });
      await press(button);
      if (count) await p.waitForFunction((n) => window.events.length >= n, count);
      else await p.waitForSelector("#earAnswers button:enabled");
      const events = await p.evaluate(() =>
        window.events.map(({ at, hz }) => [at, hz]),
      );
      if (count) assert.equal(events.length, count);
      else assert([3, 4].includes(events.length));
      return events.map(([at, hz]) => {
        const midi = 69 + 12 * Math.log2(hz / 440);
        assert(Math.abs(Math.round(midi) - midi) < 0.0001);
        return [Math.round((at - events[0][0]) * 1000), Math.round(midi)];
      });
    };
    const clean = async () =>
      p.waitForFunction(() => window.events.every((e) => e.done), null, {timeout: 500});
    const english = async () => {
      assert.doesNotMatch(await p.innerText("#listening"), /\p{Script=Han}/u);
      assert(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [
              ...document.querySelectorAll(
                "#primary button,#earModes button,#listening button",
              ),
            ].every((b) => b.scrollWidth <= b.clientWidth + 1),
        ),
      );
    };
    const checkFocus = async (name) => {
      assert.equal(await p.innerText("#earHeading"), name);
      assert(await p.getByRole("region", { name, exact: true }).evaluate(
        (panel) => panel === document.activeElement,
      ));
    };
    await p.goto(previewUrl());
    for (const [lang, code] of ["en", "zh-CN"].entries()) {
      await press("header [data-lang=" + code + "]");
      for (const entry of ["#quick", "#primary"]) {
        const button = entry + " [data-page=ear]";
        assert.equal(await p.innerText(button), lang ? "听力" : "Ear Training");
        await press(button);
        if (entry === "#quick") await checkFocus(drills.ear[lang]);
        else assert.equal(await p.innerText("#earHeading"), drills.ear[lang]);
        for (const [id, titles] of Object.entries(drills)) {
          const target = "#earModes [data-page=" + id + "]";
          assert(await p.isVisible(target));
          assert.equal(await p.innerText(target), titles[lang]);
        }
        await press("#primary [data-page=home]");
      }
    }
    await press("#primary [data-page=ear]");
    for (const [id, titles] of Object.entries(drills)) {
      const tonal = ["ear", "triad"].includes(id);
      await press("#earModes [data-page=" + id + "]");
      const labels = tonal ? degrees : id === "interval" ? intervals : qualities;
      const subsets = tonal
        ? [[1, 3, 5], [1, 2, 3, 4, 5, 6]]
        : id === "interval"
          ? [[3, 4, 7], [2, 3, 4, 5, 7, 12]]
          : [[1, 2], [1, 2, 3, 4]];
      assert.equal(await p.isVisible("#tonic"), tonal);
      assert.equal(await p.isVisible("#earKey"), tonal);
      assert.equal(await p.innerText("#earScore"), "0 / 0");
      assert(await p.isDisabled("#earReview"));
      for (const [lang, code] of ["en", "zh-CN"].entries()) {
        await press("header [data-lang=" + code + "]");
        assert.equal(await p.innerText("#earHeading"), titles[lang]);
        assert.equal(await p.innerText("#earModes [aria-current=page]"), titles[lang]);
        const levels = lang ? ["入门", "进阶", "高级"] : ["Easy", "Intermediate", "Advanced"];
        assert.deepEqual(await p.locator("#earLevel option").allTextContents(), levels);
        for (const [level, label] of levels.entries()) {
          await p.selectOption("#earLevel", { label });
          assert.equal(await p.inputValue("#earLevel"), label);
          const choices = subsets[level]?.map((n) => labels[n - 1]) ?? labels;
          assert.deepEqual(
            await p.locator("#earAnswers button").allInnerTexts(),
            choices.map((pair) => pair[lang]),
          );
        }
        if (tonal) {
          const major = lang ? " 大调" : " major";
          const minor = lang ? " 自然小调" : " natural minor";
          assert.deepEqual(
            await p.locator("#earKey option").allTextContents(),
            keys.map(([name], i) => name + (i < 12 ? major : minor)),
          );
          for (const [i, [name, tonic]] of keys.entries()) {
            const label = name + (i < 12 ? major : minor);
            await p.selectOption("#earKey", { label });
            assert.equal(await p.inputValue("#earKey"), label);
            assert.deepEqual(await audio("#tonic", 1), [[0, tonic]]);
          }
          await p.selectOption("#earKey", { label: "C♯" + minor });
          assert.deepEqual(await audio("#tonic", 1), [[0, 49]]);
        }
      }
      assert.match(await p.innerText("#earPrompt"), /\p{Script=Han}/u);
      const enabled = p.locator("#earAnswers button:enabled");
      assert.equal(await enabled.count(), 0);
      assert(await p.isDisabled("#earNext"));
      const count = id === "triad" ? 4 : id === "quality" ? null : 2;
      const notes = await audio("#earPlay", count);
      const n = notes.length;
      assert.equal(await enabled.count(), labels.length);
      assert.deepEqual(await audio("#earPlay", n), notes);
      assert.equal(await p.innerText("#earScore"), "0 / 0");
      await press("#earStop");
      await clean();
      const root = notes[0][1];
      let answer;
      if (tonal) {
        assert.equal(root, 49);
        const scale = [49, 51, 52, 54, 56, 57, 59, 61, 63, 64, 66];
        answer = scale.slice(0, 7).indexOf(notes[1][1]);
        assert.deepEqual(
          notes.slice(1),
          (id === "triad" ? [0, 2, 4] : [0]).map((i) => [
            850,
            scale[answer + i],
          ]),
        );
      } else if (id === "interval") {
        answer = notes[1][1] - root - 1;
        assert.equal(notes[1][0], 850);
      } else {
        assert(notes.every(([at]) => at === 0));
        const offsets = notes.map(([, m]) => m - root).join();
        answer = qualities.findIndex(([, , formula]) => formula === offsets);
      }
      const choose = (name) => {
        const button = p.locator("#earAnswers").getByRole("button", { name, exact: true });
        return phone ? button.tap() : button.click();
      };
      assert(labels[answer]);
      const [englishAnswer, chineseAnswer] = labels[answer];
      const wrong = labels.find((pair) => pair[1] !== chineseAnswer);
      await choose(wrong[1]);
      assert.equal(await p.innerText("#earScore"), "0 / 1");
      assert.equal(await p.innerText("#earCount"), "1");
      assert(await p.isDisabled("#earNext"));
      await press("header [data-lang=en]");
      await english();
      await choose(wrong[0]);
      assert.equal(await p.innerText("#earScore"), "0 / 1");
      await choose(englishAnswer);
      assert.equal(await enabled.count(), 0);
      assert(await p.isEnabled("#earNext"));
      assert.equal(await p.innerText("#earCount"), "1");
      assert.equal(await p.innerText("#earScore"), "0 / 1");
      assert.match(await p.innerText("#earFeedback"), /Corrected/);
      await english();
      await p.reload();
      assert.equal(await p.innerText("#earScore"), "0 / 1");
      assert.equal(await p.innerText("#earCount"), "1");
      await press("#earReview");
      assert.equal(await p.inputValue("#earLevel"), "Advanced");
      assert(await p.isDisabled("#earLevel"));
      if (tonal) {
        assert(await p.isDisabled("#earKey"));
        assert.equal(await p.inputValue("#earKey"), "C♯ natural minor");
      }
      assert.deepEqual(await audio("#earPlay", n), notes);
      await press("header [data-lang=zh-CN]");
      if (tonal) assert.equal(await p.inputValue("#earKey"), "C♯ 自然小调");
      await choose(chineseAnswer);
      await press("header [data-lang=en]");
      assert.equal(await p.innerText("#earCount"), "0");
      assert.equal(await p.innerText("#earScore"), "1 / 2");
      await press("#earNext");
      await p.waitForSelector("#earAnswers button:enabled");
      assert(await p.isEnabled("#earLevel"));
      if (tonal) assert(await p.isEnabled("#earKey"));
      assert(await p.isDisabled("#earNext"));
      assert.equal(await p.innerText("#earScore"), "1 / 2");
      await press("#account button");
      await clean();
      const row = "#profile .activity [data-page=" + id + "]";
      assert.match(await p.innerText(row), /1 \/ 2/);
      await press(row);
      await checkFocus(titles[0]);
      assert.equal(
        await p.getAttribute("#primary [data-page=ear]", "aria-current"),
        "page",
      );
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
console.log(
  "Ear training pitch, playback, scoring, review, language and navigation passed.",
);
