import assert from "node:assert/strict";
import { chromium } from "playwright";
import { replayDuringFeedback } from "./replay-test.js";
import { previewUrl } from "./preview-url.js";
import { parseInput, convert } from "./practice.js";
import { bassGrips, bassKind } from "./slash.js";
import { validFavorite } from "./shapes.js";
import { matches } from "./memory.js";
import { frequencies } from "./sound.js";
import { voicing, written } from "./color-model.js";
import { advice } from "./color-context.js";
import { curriculum } from "./color-lessons.js";
import { resolve } from "./harmony.js";

const read = (s, key = 0, from = 0) =>
  convert(parseInput(s, from)[0].items[0], key);
const midi = (f) =>
  f.flatMap((n, i) => (n < 0 ? [] : [[40, 45, 50, 55, 59, 64][i] + n]));
const cases = [
  ["5/7", 0, "G/B", 11],
  ["G/B", 0, "G/B", 11],
  ["G7/B", 0, "G7/B", 11],
  ["5/7", 2, "A/C♯", 1],
  ["G/B", 2, "A/C♯", 1],
  ["5/7", 7, "D/F♯", 6],
  ["G/B", 7, "D/F♯", 6],
  ["1/3", 0, "C/E", 4],
  ["4/6", 0, "F/A", 9],
  ["6m/5", 0, "Am/G", 7],
  ["1/2", 0, "C/D", 2],
  ["5/7", 21, "Em/G", 7],
  ["5(7)/#7", 21, "E7/G♯", 8],
  ["5属七/7", 0, "G7/B", 11],
  ["C6/9/E", 0, "C6/9/E", 4],
  ["1(6/9)/3", 0, "C6/9/E", 4],
  ["1/♭7", 0, "C/B♭", 10],
  ["#1/3", 6, "F♯♯/A♯", 10],
  ["F##/A##", 0, "F♯♯/A♯♯", 11],
  ["Abb/Cbb", 0, "A♭♭/C♭♭", 10],
  ["G / B", 0, "G/B", 11],
  ["５／７", 0, "G/B", 11],
];
let checked = 0;
for (const [token, key, label, pc] of cases) {
  const chord = read(token, key);
  assert.equal(chord.label, label);
  const list = bassGrips(chord);
  assert(list.length > 1, label);
  for (const v of list) {
    const expected = midi(v.f);
    assert.equal(Math.min(...expected) % 12, pc, label);
    assert.deepEqual(
      frequencies(v.f).map((h) => Math.round(69 + 12 * Math.log2(h / 440))),
      expected,
    );
    const { root, name, type } = chord;
    assert(
      validFavorite([
        [root, name, type, ...v.f].join("_"),
        [v, root, name, type],
      ]),
      label + " " + v.f,
    );
    checked++;
  }
}
console.log(checked, "bass-constrained shapes");
for (const token of [
  "16/9",
  "16/9/3",
  "57sus4/7",
  "Gmaj/B",
  "GM7/B",
  "Gmin/B",
  "G#b/B",
  "G/B###",
  "G/",
  "/B",
  "5/0",
  "5/8",
  "5/77",
  "15/7",
  "57/7",
  "G/B/D",
  "G7/Bm",
  "C6/9/",
  "5//7",
  "5/7sus4",
  "1/2|",
  "1/F#x",
])
  assert.throws(() => parseInput(token), token);
assert.equal(read("F♯♯6/9/A♯♯").label, "F♯♯6/9/A♯♯");
assert(bassGrips(read("Am/G")).some(v => v.f.join("") === "302010"));
const doubled = bassGrips(read("F##/A##"))[0];
assert(!validFavorite([
  [7, "F♯♯", "major", ...doubled.f].join("_"),
  [{ ...doubled, bassName: "A♯" }, 7, "F♯♯", "major"],
]));
for (const quality of ["5", "6", "9", "6/9", "7sus4"]) {
  assert.throws(() => parseInput("G(" + quality + ")/B"));
  assert.equal(read("5(" + quality + ")/7").label, "G" + quality + "/B");
}
assert.equal(read("G(7)/B").label, "G7/B");
assert.equal(read("5(7sus4)/7").label, "G7sus4/B");
assert.equal(read("G7sus4/B").label, "G7sus4/B");
assert.equal(read("1(6/9)").label, "C6/9");
for (const [symbol, hint] of [
  ["G/B", /根音仍为 G/],
  ["F♯♯/B", /^转位$/],
  ["G/B", /根音仍为 G/],
]) {
  const first = bassGrips(read(symbol))[0];
  assert.deepEqual(first.f, [-1, 2, 0, 0, 0, 3]);
  assert.match(first.hint, hint);
}
const cb = voicing(7, "major", "G", bassGrips(read("G/C♭"))[0]);
assert.deepEqual(cb.notes.map(m => written(m, cb.map, cb.v)),
  ["C♭3", "D3", "G3", "B3", "G4"]);
const sharp = voicing(0, "major", "C",
  bassGrips(read("C/B♯")).find(v => v.f.join() === "-1,3,2,0,1,0"));
assert.equal(written(48, sharp.map, sharp.v), "B♯2");
assert.equal(sharp.map[0], "C");
assert.equal(written(60, sharp.map, sharp.v), "C4");
const added = voicing(0, "major", "C", bassGrips(read("C/D♭"))[0]);
assert.equal(added.map[1], "D♭");
const guidance = (symbol, t) => {
  const chord = read(symbol);
  const model = voicing(chord.root, chord.type, chord.name, bassGrips(chord)[0]);
  return advice(t, [5, 0, 0, 0, 0, 0], added, model, curriculum(t).flatMap(group => group[1]));
};
for (const t of [(zh) => zh, (_, en) => en]) {
  assert.match(guidance("C/D", t), /附加低音|added bass/);
  assert.match(guidance("C/E", t), /转位|inverted solo bass/);
  assert.match(guidance("Csus4/C", t), /缺少三音|absent third/);
  for (const symbol of ["Csus4/E", "Csus2/E♭"])
    assert.doesNotMatch(guidance(symbol, t), /缺少三音|absent third/);
}
assert.equal(read("C6/9").label, "C6/9");
assert.deepEqual(
  parseInput("G /B G/ B G / B C6 /9 C6/ 9/E 1(6 / 9)")[0].items.map(
    (item) => convert(item, 0).label,
  ),
  ["G/B", "G/B", "G/B", "C6/9", "C6/9/E", "C6/9"],
);
assert.equal(read("G/B", 2, 2).label, "G/B");
assert.equal(read("G/B", 4, 2).label, "A/C♯");
assert.equal(resolve(2, "D", "5/7").chord, "A/C♯");
assert.equal(bassGrips(read("E♭maj9/G♭")).length, 0);
assert.equal(bassKind(9, "m", 7), "附加低音");
assert.equal(bassKind(7, "major", 11), "转位");
assert.deepEqual(
  parseInput("1564 | G/B\n57").map((g) => g.items.length),
  [4, 1, 2],
);
const q = { root: 7, v: bassGrips(read("5/7"))[0] };
assert.deepEqual(midi(q.v.f), [47, 50, 55, 59, 67]);
assert(matches("G(7)/B", { root: 7, v: bassGrips(read("G7/B"))[0] }));
assert(matches("Gm7♭5/B♭", { root: 7, v: bassGrips(read("Gm7b5/Bb"))[0] }));
for (const word of ["G/B", "G/Cb", "5/7", "Gmaj/B", "F♯♯/A♯♯"]) assert(matches(word, q), word);
for (const word of ["G", "G/D", "5/5", "G7/B", "G/B/D"])
  assert(!matches(word, q), word);
assert(matches("C/D", { root: 0, v: bassGrips(read("1/2"))[0] }));
assert(matches("C6/9/E", { root: 0, v: bassGrips(read("C6/9/E"))[0] }));

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 1360]) {
    const p = await browser.newPage({
      viewport: { width, height: 840 },
      isMobile: width < 500,
      hasTouch: width < 500,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.addInitScript(() => {
      const start = OscillatorNode.prototype.start;
      window.pitchLog = [];
      OscillatorNode.prototype.start = function (...args) {
        pitchLog.push(
          Math.round(69 + 12 * Math.log2(this.frequency.value / 440)),
        );
        return start.apply(this, args);
      };
    });
    const check = async (en) => {
      assert.deepEqual(errors, []);
      if (en)
        assert.deepEqual(
          (await p.innerText("body"))
            .split("\n")
            .filter((x) => /[一-龥]/.test(x.replaceAll("中文", ""))),
          [],
        );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    };
    const sound = async (selector, bass) => {
      await p.evaluate(() => (pitchLog.length = 0));
      await p.click(selector);
      await p.waitForFunction(() => pitchLog.length);
      const notes = await p.evaluate(() => pitchLog);
      assert.equal(Math.min(...notes) % 12, bass);
      return notes;
    };
    for (const en of [false, true]) {
      await p.goto(previewUrl("play"));
      await p.click(en ? "[data-lang=en]" : "[data-lang=zh-CN]");
      const form = "#practiceForm";
      await p.selectOption("[name=tonality]", { index: 0 });
      const submit = async (s) => {
        await p.fill(form + " textarea", s);
      };
      await submit("5/7 G/B G7/B | 1/3 4/6 6m/5 1/2 C6/9/E");
      await check(en);
      const labels = () => p.locator(".practicePart b").allTextContents();
      assert.deepEqual(
        (await labels()).map((x) => x.split(" · ")[1]),
        ["G/B", "G/B", "G7/B", "C/E", "F/A", "Am/G", "C/D", "C6/9/E"],
      );
      for (const [key, label] of [
        [2, "A/C♯"],
        [7, "D/F♯"],
        [0, "G/B"],
      ]) {
        await p.selectOption("[name=tonality]", { index: key });
        assert.deepEqual((await labels()).slice(0, 2), [
          "5/7 · " + label,
          "G/B · " + label,
        ]);
      }
      await p.click(".practicePart button");
      await check(en);
      assert.deepEqual(
        await sound("#largeShape .hear", 11),
        [47, 50, 55, 59, 67],
      );
      await p.selectOption("#gripDialog select", { index: 1 });
      const second = await sound("#largeShape .hear", 11);
      await p.click("#dismiss");
      await p.click("#practice [data-page=arrange]");
      await check(en);
      assert.deepEqual(await sound("[data-act=play-0-0]", 11), second);
      await p.selectOption("[data-field=grip-0-0]", { index: 0 });
      assert.deepEqual(
        await sound("[data-act=play-0-0]", 11),
        [47, 50, 55, 59, 67],
      );
      await p.selectOption("[data-field=key]", { index: 2 });
      await sound("[data-act=play-1-1]", 1);
      await p.click("#primary [data-page=chords]");
      await p.selectOption("#key", { index: 0 });
      for (const [symbol, pc] of [
        ["G/B", 11],
        ["C/D", 2],
      ]) {
        await p.fill("#symbol", symbol);
        await p.click("#symbolForm button");
        await check(en);
        assert.equal(await p.innerText("#summary h2"), symbol);
        await sound("#grid .hear", pc);
        if (symbol === "G/B")
          assert.equal(
            await p.getAttribute("#grid .hear", "data-sound"),
            "-1,2,0,0,0,3",
          );
        if (
          (await p.getAttribute("#grid [data-key]", "aria-pressed")) === "false"
        )
          await p.click("#grid [data-key]");
      }
      await p.reload();
      await p.click("#saved");
      assert.match(await p.textContent("dialog[open]"), /G\/B/);
      assert.match(await p.textContent("dialog[open]"), /C\/D/);
      await check(en);
      await p.click("#close");
      await p.click("#primary [data-page=play]");
      await p.selectOption("[name=tonality]", { index: 0 });
      await submit("G/B 5/7");
      await p.click(".practicePart button");
      await p.click("#largeShape .findGrip");
      await p.selectOption("#key", { index: 2 });
      assert.equal(await p.innerText("#summary h2"), "A/C♯");
      await p.click("#types button:nth-child(3)");
      await p.selectOption("#key", { index: 7 });
      assert.equal(await p.innerText("#summary h2"), "D7/F♯");
      await p.click("#primary [data-page=play]");
      await submit("E♭maj9/G♭");
      assert(await p.isDisabled(".practicePart button"));
      await check(en);
      await submit("5//7");
      assert.equal(await p.locator(".practicePart button").count(), 0);
      await check(en);
      await p.click("#bassPractice summary");
      if (!en) await p.clock.install();
      // Keep browser and audio startup latency out of the feedback deadlines.
      await p.clock.pauseAt(new Date(await p.evaluate(() => Date.now() + 10000)));
      const question = async (n) =>
        assert((await p.innerText("#bassDrill")).startsWith(n + " / 6"));
      const answer = async (index) => {
        await p.locator("#bassDrill .palette button").nth(index).click();
        assert.equal(await p.locator("#bassDrill .palette button:disabled").count(), 3);
        await check(en);
      };
      await answer(0);
      await p.clock.fastForward(2700);
      assert.deepEqual(
        await sound("#bassDrill .hear", 11),
        [47, 50, 55, 59, 67],
      );
      await p.clock.fastForward(1200);
      assert.equal(await p.getAttribute("#bassDrill .hear", "aria-pressed"), "true");
      assert.match(await p.innerText("#bassDrill"), en ? /Correct · G\/B/ : /正确 · G\/B/);
      await p.click("#bassDrill .hear");
      assert.equal(await p.getAttribute("#bassDrill .hear", "aria-pressed"), "false");
      await p.clock.fastForward(2000);
      await question(1);
      await p.clock.fastForward(600);
      await question(2);
      await answer(0);
      await p.clock.fastForward(4300);
      await sound("#bassDrill .hear", 1);
      await p.clock.fastForward(4900);
      await question(2);
      await p.clock.fastForward(400);
      await question(3);
      await answer(0);
      await p.click("#bassDrill .advance");
      await question(4);
      for (const n of [4, 5]) {
        await answer(n === 4 ? 1 : 0);
        await p.clock.fastForward(3300);
        await replayDuringFeedback(p, p.locator("#bassDrill .hear"), 3600, n === 5);
        await question(n);
        await p.clock.fastForward(300);
        await question(n + 1);
      }
      await answer(2);
      await p.clock.fastForward(3700);
      const finished = en ? /Finished 4 \/ 6/ : /已完成 4 \/ 6/;
      assert.match(await p.innerText("#bassDrill"), finished);
      await p.clock.fastForward(6000);
      assert.match(await p.innerText("#bassDrill"), finished);
      await check(en);
      await p.click("#bassDrill button");
      await question(1);
      await p.clock.resume();
      await p.click("#bassPractice summary");
      await p.goto(previewUrl("lab"));
      const side = p.locator("#lab .side").first();
      const controls = side.locator("select");
      await controls.nth(1).selectOption("5");
      await controls.nth(3).selectOption("4");
      assert.match(await side.locator("h2").innerText(), /C5\/E/);
      const scope = en ? /excluding the added bass/ : /不含附加低音/;
      assert.match(await side.innerText(), scope);
      await controls.nth(3).selectOption("7");
      assert.doesNotMatch(await side.innerText(), scope);
      await check(en);
      console.log(
        width,
        en ? "EN" : "ZH",
        "chart, sound, import, saved grips, fallback and drill OK",
      );
    }
    await p.close();
  }
} finally {
  await browser.close();
}
