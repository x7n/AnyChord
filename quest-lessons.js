export const lessons = {
  light: [
    "点亮音名",
    "Light up notes",
    "按音名找位置，先从空弦开始。",
    "Find the named note. Start with the open strings.",
  ],
  all: [
    "找齐同名音",
    "Find every match",
    "同一个音名可以出现在多根弦上。",
    "Look across strings for the same note name.",
  ],
  interval: [
    "音程距离",
    "Interval distance",
    "每移动一品，音高改变一个半音。",
    "One fret changes pitch by one semitone.",
  ],
  octave: [
    "八度定位",
    "Octaves",
    "相隔十二个半音的音具有相同音名。",
    "An octave spans twelve semitones and keeps the note name.",
  ],
  zone: [
    "把位挑战",
    "Position challenge",
    "在指定区域内找音，留意品号。",
    "Use the fret numbers to stay inside the requested area.",
  ],
  color: [
    "和弦色彩",
    "Chord colors",
    "听三音与根音的距离，分辨大小调色彩。",
    "Listen for the third above the root to distinguish major and minor.",
  ],
  build: [
    "构建和弦",
    "Build chords",
    "从根音开始，按音程加入和弦音。",
    "Start with the root and add chord tones by interval.",
  ],
  transform: [
    "和弦变形",
    "Transform chords",
    "比较新旧和弦，先找出不变的音。",
    "Compare both chords and identify their shared tones first.",
  ],
  explore: [
    "自由探索",
    "Explore",
    "点击指板，比较不同位置的音高。",
    "Tap the board to compare pitches.",
  ],
  heatmap: [
    "训练热图",
    "Heatmap",
    "查看各位置的首答表现。",
    "Inspect first attempts by position.",
  ],
  review: [
    "错题复习",
    "Review",
    "重做过去的错题。",
    "Try missed questions again.",
  ],
};
export const modes = Object.keys(lessons);
export const stages = modes.slice(0, 8);
const boardModes = new Set([
  "light",
  "all",
  "interval",
  "octave",
  "zone",
  "explore",
]);
export const isBoardMode = (mode) => boardModes.has(mode);
