import assert from "node:assert/strict";

// Independent interval fixtures for unit and browser assertions.
export const formulas = {
  major: [0, 4, 7],
  m: [0, 3, 7],
  7: [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  5: [0, 7],
  6: [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  dim7: [0, 3, 6, 9],
  m7b5: [0, 3, 6, 10],
  mMaj7: [0, 3, 7, 11],
  add9: [0, 4, 7, 2],
  madd9: [0, 3, 7, 2],
  "7sus4": [0, 5, 7, 10],
  9: [0, 4, 7, 10, 2],
  maj9: [0, 4, 7, 11, 2],
  "6/9":[0,4,7,9,2],
  m9: [0, 3, 7, 10, 2],
};
export function represents(label, notes) {
  const [, letter, accidental, suffix] = /^([A-G])([♭♯]?)(.*)$/.exec(label);
  const root =
    "C D EF G A B".indexOf(letter) +
    (accidental === "♭" ? -1 : accidental ? 1 : 0);
  const expected = formulas[suffix || "major"].map((n) => (n + root + 12) % 12);
  const actual = new Set(notes.filter((n) => n >= 0));
  return (
    actual.size === expected.length && expected.every((n) => actual.has(n))
  );
}

export const fretNames = [
  "不弹", "空弦", "一品", "二品", "三品", "四品", "五品",
  "六品", "七品", "八品", "九品", "十品", "十一品", "十二品",
  "十三品", "十四品", "十五品", "十六品", "十七品", "十八品",
  "十九品", "二十品", "二十一品", "二十二品", "二十三品", "二十四品",
];

export function diagramFrets(description) {
  const labels = description.split("六弦至一弦 ")[1]?.split(" ");
  if (labels?.length !== 6) throw Error("Expected six fret labels");
  return labels.map((label) => {
    const index = fretNames.indexOf(label);
    if (index === -1) throw Error("Unknown fret label: " + label);
    return index - 1;
  });
}

export function checkContrast(foreground, background) {
  const luminance = (color) => color.match(/\d+/g).slice(0, 3).reduce((sum, channel, i) => {
    const v = channel / 255;
    return sum + [0.2126, 0.7152, 0.0722][i] *
      (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  }, 0);
  const [dark, light] = [foreground, background].map(luminance).sort((a, b) => a - b);
  assert((light + 0.05) / (dark + 0.05) >= 4.5, `WCAG AA small text: ${foreground} on ${background}`);
}
