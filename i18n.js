import { readingEn } from "./reading.en.js";
import { storage } from "./storage.js";
import { guides } from "./guides.en.js";
import { course, stages } from "./course.js";
import { lessonsEn, stagesEn } from "./lessons.en.js";
import { paths } from "./harmony.js";
import { pathsEn } from "./progressions.en.js";
import { fretLabel, types, chineseQualities } from "./music.js";

import { studioEn } from "./studio.en.js";
const resources = {
  "输入即出图。点图试听或换指法，同一和弦可分别调整。每调分别保留所选指法，最多 2048 项。":"Diagrams appear as you type. Tap to listen or change individual shapes, even for repeated chords. Choices are kept separately by key. Limit 2,048 entries.",
  "低音辨析练习":"Slash chord drill",
  "哪一个和弦同时符合根音、性质与低音？":"Which chord has the right root, quality and bass?",
  "再听一遍":"Listen again",
  "再练一次":"Practice again",
  "已完成":"Finished",
  "正确":"Correct",
  "低音":"Bass",
  "和弦或级数":"Chord or degree",
  "附加低音":"Added bass",
  "以下只说明斜线左侧的和弦，不含附加低音。":"This describes the chord before the slash, excluding the added bass.",
  "原位":"Root position",
  "此低音暂无可用指法":"No playable shape found for this bass.",
  "六弦静音，五弦二品 B 最低，根音仍为 G。":"Mute string 6. B at fret 2 on string 5 is the lowest note. G remains the root.",
  "六音与九音并存，没有七音。":"The sixth and ninth sound together without a seventh.",
  "左侧写和弦，右侧写最低音。试 5/7、G/B、G7/B、1/2 或 C6/9/E。按输入时的调读取音名，换调时根音与低音一起移动。":"Write the chord on the left and its lowest note on the right. Try 5/7, G/B, G7/B, 1/2 or C6/9/E. Names use the key in effect when entered. Changing key moves root and bass together.",
  "请输入和弦音名或一至七级。":"Enter a chord name or a degree from 1 to 7.",
  "斜线后只写一个音名或一至七级，如 G/B、5/7。六九和弦写 C6/9 或 1(6/9)。":"Use one note name or degree from 1 to 7 after the slash, as in G/B or 5/7. Write a six-nine chord as C6/9 or 1(6/9).",
  和弦色彩与编配: "Chord Colors & Arrangement",
  分析声部: "Analyze voices",
  "浏览器存储不可用，部分更改仅在当前页面保留。":
    "Browser storage unavailable. Some changes will only last until you reload.",
  "首答已计分，显示全部音阶不会改变记录。":
    "Your first attempt was scored. Showing all degrees keeps that result.",
  ...studioEn,
  ...readingEn,
  ...guides,
  听力闯关: "Ear quests",
  "自由练习 · 不限题数": "Free practice · Unlimited questions",
  六题挑战: "Six-question round",
  自由练习: "Free practice",
  限题闯关: "Play an Ear quest",
  听辨音量: "Listening volume",
  听力: "Ear Training",
  听音猜级数: "Scale degrees",
  音程识别: "Intervals",
  和弦性质识别: "Chord quality",
  顺阶和弦级数: "Diatonic chords",
  "先听主音，再听目标音。它是几级？": "Listen to the tonic, then the target note. Which degree is it?",
  "两个音依次上行，相距什么音程？": "Which ascending interval do you hear?",
  "听一个原位和弦，判断它的性质。": "What quality is this root-position chord?",
  "先听主音，再听原位三和弦。根音是几级？": "Listen to the tonic, then a root-position triad. Which degree is its root?",
  大二度: "Major second",
  三全音: "Tritone",
  小六度: "Minor sixth",
  大六度: "Major sixth",
  小七度: "Minor seventh",
  大七度: "Major seventh",
  纯八度: "Octave",
  "播放 / 重听": "Play / Replay",
  重听主音: "Play tonic",
  退出复练: "Exit review",
  "首答正确 / 总题数": "First try correct / total",
  "再选一次，首答已记录。": "Try again. First attempt recorded.",
  "请选择答案，只记首答。": "Choose an answer. Only the first try counts.",
  "先播放题目，再点选答案。": "Press Play, then choose an answer.",
  距主音的半音数: "Semitones above tonic",
  相对根音的半音数: "Semitones above root",
  音程半音数: "Distance in semitones",
  主导航: "Main navigation",
  首页: "Home",
  学习: "Learn",
  和弦: "Chords",
  练习: "Practice",
  弹唱: "Play",
  个人中心: "Profile",
  常用入口: "Quick access",
  最近练习: "Recent practice",
  当前课程: "Current lesson",
  输入级数: "Enter degrees",
  查看谱面: "View chart",
  个人设置: "Settings",
  练习记录: "Practice history",
  "← 返回上一页": "← Back",
  "今天练什么？": "What will you practice today?",
  "从一个和弦开始，找到适合你的按法。":
    "Start with a chord and find a shape that fits your hand.",
  "答对次数 / 首答总数 · 级数谱显示预览次数":
    "Correct / first attempts · Charts show preview counts",
  "数据保存在此浏览器，无需登录。":
    "Saved in this browser. No sign-in required.",
  学习进度: "Lesson progress",
  语言偏好: "Language",
  继续学习: "Continue learning",
  开始学习: "Start learning",
  "完成一次答题或预览级数谱后，记录会出现在这里。":
    "Answer a quiz question or preview a degree chart to see your activity here.",
  读图指南: "Diagram guide",
  我的收藏: "Favorites",
  功能: "Sections",
  查和弦: "Chords",
  乐理课堂: "Lessons",
  和弦走向: "Progressions",
  级数谱练习: "Degree chart",
  记忆练习: "Quiz",
  调性: "Key",
  根音: "Root",
  类型: "Quality",
  切换升降号: "Switch sharps and flats",
  指法范围: "Voicings",
  指法排序: "Sort shapes",
  按难度排序: "By difficulty",
  按品位排序: "By fret",
  难度: "Difficulty",
  大三: "Major",
  "小三 m": "Minor m",
  全部: "All",
  转位: "Inversion",
  常用: "Shortlist",
  全部指法: "All shapes",
  收藏指法: "Save shape",
  如何选指型: "Choosing a voicing",
  关闭: "Close",
  选择按法: "Choose a shape",
  全部课程: "All lessons",
  定位到阶段: "Jump to stage",
  课程正文: "Lesson content",
  标记完成: "Mark complete",
  "已完成 ✓ · 撤销": "Completed ✓ · Undo",
  "↑ 返回目录": "↑ Back to contents",
  上一课: "Previous",
  "下一课 →": "Next →",
  怎么判断: "A practical example",
  自检: "Check yourself",
  展开参考答案: "Show answer",
  自己试试: "Try it",
  "一品有多远？": "How far is one fret?",
  从音名数到音程: "Count the letters and semitones",
  "固定根音 C，改变三音和七音":
    "Keep C as the root and vary the third and seventh",
  结构和功能分开看: "Structure and function",
  "把 C 整体升高一个全音": "Raise C by a whole step",
  "同一个 C，怎样选把位？": "Which C shape fits?",
  "开放 C": "Open C",
  "开放 D": "Open D",
  "C 型的 D": "D in a C shape",
  "A 型的 D": "D in an A shape",
  "起点 · C": "Start · C",
  上移两品: "Up two frets",
  换横按: "Use a barre",
  "↑ 走向列表": "↑ All progressions",
  走向调性: "Progression key",
  换一种处理: "Try a variation",
  "点和弦查指法。斜线后的音是指定低音，点开显示相应转位。级数中的 5/7 表示 5 级和弦用 7 级音作低音。":
    "Select a chord to see shapes. The slash specifies the bass. For example, 5/7 means a chord rooted on 5 with degree 7 in the bass.",
  我的级数: "My degrees",
  "输入自己的级数，用 | 分组": "Enter degrees and group them with |",
  指定和弦性质: "Specify a chord quality",
  "请补低音": "Add a bass",
  "检查此项": "Check entry",
  "缺少级数": "Missing entry",
  "请分段": "Split chart",
  还原指型: "Reset shapes",
  "请先输入级数。": "Enter some degrees first.",
  "一次最多查看 2048 个和弦，请分段输入。":
    "Split the chart into sections of up to 2,048 entries.",
  末品: "Last fret",
  随机起品: "Random from",
  指板试听: "Fretboard reference",
  指板认音: "Fretboard notes",
  看图猜和弦: "Name the chord",
  看和弦名选指法: "Find the shape",
  音名: "Note names",
  相对级数: "Scale degrees",
  从: "From",
  到: "To",
  "↕ 翻转弦序": "↕ Flip strings",
  显示全部音阶: "Show all degrees",
  隐藏全部音阶: "Hide all degrees",
  点按作答: "Tap an answer",
  弦序: "String",
  我的答案: "Your answer",
  提交: "Submit",
  揭晓: "Reveal",
  下一题: "Next",
  "如 C、F#m、Bbmaj7": "e.g. C, F#m, Bbmaj7",
  "这个指型是什么和弦？": "Which chord is this?",
  "接受等音与同音集的其他和弦名。大小写有区别，m 表示小三，M 表示大三。指定低音题请写斜线，如 G/B。级数答案以 C 大调为准。":
    "Enharmonic spellings and other names with the same pitch classes are accepted. Use m for minor and M for major. For a specified bass, include the slash as in G/B. Degree answers use C major.",
  "四张图中只有一张符合目标和弦。点错可重选，只记首答。":
    "Only one shape matches. Try another after a miss. Only your first attempt counts.",
  "本题已显示全部音阶，不计分。隐藏全部音阶后从下一题恢复计分。":
    "This question is unscored. Hide all degrees to resume scoring on the next question.",
  "点击任意弦品可选题，左右滑动查看高把位。":
    "Tap a string and fret to choose a question. Scroll sideways for higher frets.",
  "× 这个位置不对，直接选另一个。": "× Try another choice.",
};
const fragments = {
  指定低音:"Bass filter",
  不限:"Any",
  附加低音:"Added bass",
  原位:"Root position",
  转位:"Inversion",
  同度: "Unison",
  小二度: "Minor second",
  "大二度 · 全音": "Major second · whole step",
  小三度: "Minor third",
  大三度: "Major third",
  纯四度: "Perfect fourth",
  增四度: "Augmented fourth",
  纯五度: "Perfect fifth",
  吉他和弦指法库: "Guitar chord library",
  "提示练习揭晓，不计分": "Answer shown with hints. Unscored.",
  按弦指号: "Fingers",
  横按范围: "Barre across strings",
  标准调弦: "Standard tuning",
  更多: "More",
  收起: "Less",
  入门: "Easy",
  进阶: "Intermediate",
  高级: "Advanced",
  备选: "Alternative",
  开放指型: "Open shape",
  省五音: "no 5th",
  低音跳弦: "Skip a string after the bass",
  小横按: "Partial barre",
  型横按: " shaped barre",
  型: " shape",
  猜和弦: "Name the chord",
  六弦至一弦: "Strings 6 to 1",
  不弹: "Mute",
  空弦: "Open",
  自然小调: "natural minor",
  小调: "minor",
  大调: "major",
  "阶段 ": "Stage ",
  "继续阅读 · ": "Continue · ",
  "，已完成": ", completed",
  "走向 · ": "Progression · ",
  "查 ": "View ",
  "低音 ": "Bass ",
  "和弦音 ": "Chord tones ",
  "起 · ": " · ",
  "从 C 出发": "From C",
  个半音: "semitones",
  "选择指法 · ": "Find the shape for ",
  错题复练: "Review mistakes",
  "✓ 提示练习答对，不计分": "✓ Correct with help, unscored",
  "✓ 改对了，保留首答记录": "✓ Corrected. First attempt kept",
  "✓ 正确": "✓ Correct",
  "已揭晓，计入错题": "Revealed. Added to review",
  "回答错误，请到「错题复练」中复习": "Incorrect. Select Review mistakes to practice this shape.",
  正确率: "Accuracy",
  "正确 ": "Correct ",
  "平均 ": "Average ",
  " 秒": " s",
  "。从低到高 ": ". Low to high, ",
  "。去掉重复音，以 ": ". Remove duplicates. Starting from ",
  " 为根，按 ": ", count ",
  " 个半音得到 ": " semitones to get ",
  "。同音集可有其他解释。": ". Other names can fit these notes.",
  "。从空弦 ": ". From open degree ",
  " 升 ": " go up ",
  " 个半音，即 ": " semitones, or ",
  " 个八度加 ": " octaves plus ",
  " 个半音。": " semitones.",
  " 个半音。与同弦": " semitones. On this string, ",
  "相差一个八度。": " is one octave away.",
  ...chineseQualities,
  大: "M",
  大三: "M",
  属七: "(7)",
};
const qualities = {
  major: "Major triad",
  m: "Minor triad",
  7: "Dominant seventh",
  maj7: "Major seventh",
  m7: "Minor seventh",
  sus2: "Suspended second",
  sus4: "Suspended fourth",
  dim: "Diminished triad",
  aug: "Augmented triad",
  5: "Power chord",
  6: "Major sixth",
  m6: "Minor sixth",
  dim7: "Diminished seventh",
  m7b5: "Half-diminished seventh",
  mMaj7: "Minor-major seventh",
  add9: "Added ninth",
  madd9: "Minor added ninth",
  "7sus4": "Dominant seventh sus4",
  9: "Dominant ninth",
  maj9: "Major ninth",
  m9: "Minor ninth",
  "6/9":"Six-nine chord",
};
for (const [t, q] of Object.entries(qualities)) fragments[types[t][0]] = q;
const clean = (s) => s.trim().replace(/\s+/g, " ");
const messages = new Map(Object.entries(resources));
function add(source, translation) {
  if (!translation) throw Error("Missing translation for " + source);
  messages.set(clean(source), translation);
}
course.forEach((u, i) => {
  ["title", "principle", "example", "question", "answer"].forEach((field, j) =>
    add(u[field], lessonsEn[i][j]),
  );
  fragments[u.title] = lessonsEn[i][0];
});
stages.forEach((s, i) => (fragments[s] = stagesEn[i]));
paths.forEach((p, i) => {
  const [title, use, steps, change, practice] = pathsEn[i];
  fragments[p.title] = title;
  [p.use, p.change, p.practice, ...p.steps].forEach((s, j) =>
    add(s, [use, change, practice, ...steps.split("|")][j]),
  );
});
for (let f = 1; f <= 24; f++) fragments[fretLabel(f)] = "Fret " + f;
[..."一二三四五六"].forEach((n, i) => {
  fragments[n + "弦根音"] = "Root on string " + (i + 1);
  fragments[n + "弦"] = "String " + (i + 1);
});
const matcher = new RegExp(
  Object.keys(fragments)
    .sort((a, b) => b.length - a.length)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|"),
  "g",
);
export function english(source) {
  const text = clean(source);
  if (messages.has(text))
    return source.replace(source.trim(), messages.get(text));
  if (text.includes(" 是几级？"))
    return (
      text.replace(" 是几级？", "").replace(matcher, (x) => fragments[x]) +
      " · Which degree?"
    );
  if (text.includes("，1 是主音"))
    return (
      text.split("，")[0].replace(matcher, (x) => fragments[x]) +
      ". Degree 1 is the tonic, " +
      text.split(" ")[0] +
      ". Count 1 to 7 in this scale. One fret is one semitone. ♯ raises and ♭ lowers by one semitone. ♯1 and ♭2 sound alike. Random from sets the lowest fret for random questions."
    );
  if (text.includes("性质不清"))
    return (
      "Ambiguous quality at entry " +
      text.match(/\d+/)[0] +
      ". Separate the chords. Write 5(7) for a dominant seventh. Plain digits are read separately."
    );
  if (text.includes("组缺少级数"))
    return (
      "Missing degree in group " +
      text.match(/\d+/)[0] +
      ". Check the separators."
    );
  if (text.includes("开头。"))
    return (
      "Entry " + text.match(/\d+/)[0] + " must start with a digit from 1 to 7."
    );
  return source
    .replace(/第 (\d+) 课/g, "Lesson $1")
    .replace(/已完成 (\d+) \/ (\d+) 课/g, "Completed $1 / $2")
    .replace(/(\d+) 种指法/g, (_, n) => n + " shape" + (n === "1" ? "" : "s"))
    .replace(
      /(\d+) 组 · (\d+) 个和弦。可逐个切换把位。/,
      "$1 group(s) · $2 chords. Tap any shape to change its position.",
    )
    .replace(/(\d) 弦(?!序)/g, "String $1")
    .replace(/弦(?=[空一二三四五六七八九十不])/g, "弦 ")
    .replace(matcher, (x) => fragments[x])
    .replaceAll("。", ". ")
    .replace(/[、，]/g, ", ")
    .replaceAll("　", "  ");
}

// Localize only display nodes. Keep controls, event handlers, quiz timers and
// opaque IDs intact. Track original text per node for reversible live changes.
export function setupLanguage() {
  const key = "anychord-language";
  const buttons = document.querySelectorAll("[data-lang]");
  const originals = new WeakMap();
  const attrs = ["aria-label", "placeholder", "title"];
  const han = /[\u3400-\u9fff]/;
  let en = false;
  function update(node, attr) {
    const value = attr ? node.getAttribute(attr) : node.data;
    if (!value) return;
    const original = originals.get(node)?.[attr];
    const zh = original && original.en === value ? original.zh : value;
    if (!han.test(zh)) return;
    const next = en ? english(zh) : zh;
    if (value === next) return;
    if (en) {
      if (!originals.has(node)) originals.set(node, {});
      originals.get(node)[attr] = { en: next, zh };
    }
    if (attr) node.setAttribute(attr, next);
    else node.data = next;
  }
  function walk(node) {
    if (node.nodeType === 3) {
      if (!node.parentElement?.closest('[translate="no"]')) update(node, "");
      return;
    }
    if (
      node.nodeType !== 1 ||
      node.hasAttribute("data-lang") ||
      node.tagName === "SCRIPT"
    )
      return;
    for (const attr of attrs) update(node, attr);
    for (const child of node.childNodes) walk(child);
  }
  const observer = new MutationObserver((records) => {
    observer.disconnect();
    for (const r of records) {
      if (r.type === "childList") r.addedNodes.forEach(walk);
      else if (r.type === "attributes") update(r.target, r.attributeName);
      else walk(r.target);
    }
    observe();
  });
  function observe() {
    if (en)
      observer.observe(document.documentElement, {
        subtree: true,
        childList: true,
        characterData: true,
        attributeFilter: attrs,
      });
  }
  function set(language) {
    observer.disconnect();
    const changed = en !== (language === "en");
    en = language === "en";
    document.documentElement.lang = en ? "en" : "zh-CN";
    buttons.forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        b.dataset.lang === document.documentElement.lang,
      ),
    );
    if (changed) document.dispatchEvent(new Event("languageChange"));
    walk(document.documentElement);
    observe();
  }
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        storage.setItem(key, b.dataset.lang);
        set(b.dataset.lang);
      }),
  );
  set(storage.getItem(key, ["zh-CN", "en"]));
  document.querySelectorAll(".languages").forEach((el) => (el.hidden = false));
}
