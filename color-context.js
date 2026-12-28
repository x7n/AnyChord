import { bassKind } from "./slash.js";

export function contextFields(t) {
  return [
    [
      t("听感", "Intent"),
      t(
        "温柔|空灵|流动|克制|留白|期待",
        "Tender|Airy|Flowing|Restrained|Spacious|Expectant",
      ),
    ],
    [
      t("曲风", "Style"),
      t(
        "民谣|流行|摇滚|R&B|爵士|布鲁斯|Funk|Bossa Nova",
        "Folk|Pop|Rock|R&B|Jazz|Blues|Funk|Bossa nova",
      ),
    ],
    [
      t("人声", "Voice"),
      t("中音区|低音区|高音区|无人声", "Middle|Low|High|Instrumental"),
    ],
    [t("段落", "Section"), t("主歌|副歌|过渡", "Verse|Chorus|Transition")],
    [
      t("编制", "Ensemble"),
      t("独奏|贝斯与吉他|键盘与吉他", "Solo|Bass and guitar|Keys and guitar"),
    ],
    [t("右手", "Right hand"), t("扫弦|分解|短促制音", "Strum|Pick|Mute")],
  ].map(([label, items]) => [label, items.split("|")]);
}

const vocalPitches = [60, 55, 67, null];

function vocalOverlap(notes, pitch) {
  if (pitch === null) return 0;
  return notes.filter((note) => Math.abs(note - pitch) <= 1).length;
}

function skipsString(frets) {
  return frets
    .slice(
      frets.findIndex((f) => f >= 0),
      frets.findLastIndex((f) => f >= 0),
    )
    .includes(-1);
}

export function advice(t, ctx, a, b, lessons) {
  const [m, s, v, part, band, hand] = ctx;
  const top = b.notes.at(-1);
  const bass = bassKind(b.root, b.type, b.bass);
  const hasThird = b.notes.some((note) => [3, 4].includes((note - b.root) % 12));
  const shared = b.notes.filter((x) => a.notes.includes(x));
  const short = b.notes.length <= 4;
  const wide = b.notes.at(-1) - b.notes[0] >= 17;
  const reason = [
    top <= 64
      ? t(
          "较低的顶音可弱化锋芒，检查低音是否过厚。",
          "A lower top can soften the edge. Check the low end for buildup.",
        )
      : t(
          "顶音较高，轻触靠指板处可减弱尖锐感。",
          "With a high top, try a lighter touch near the neck.",
        ),
    wide
      ? t(
          "跨度至少十七个半音，保留两端，轻带中间音。",
          "At least 17 semitones separate the edges. Keep them clear and soften the middle.",
        )
      : t(
          "跨度较窄，可用高把位或含空弦的指法增加通透感。",
          "The span is compact. Try a higher register or ringing open strings.",
        ),
    shared.length
      ? t(
          "保持标绿的音，让其他声部移动。",
          "Anchor the green pitches while the other voices move.",
        )
      : t(
          "没有同八度共同音，尝试缩小最高音跳进。",
          "No exact pitches overlap. Try a smaller top-note leap.",
        ),
    short
      ? t(
          "四音以内，适合轻触后及时收住。",
          "Four voices or fewer lend themselves to a short, light touch.",
        )
      : t(
          "五音以上可试缩小扫弦范围，若有三音请保留。",
          "With five or more voices, narrow the brush while keeping any third.",
        ),
    short
      ? t(
          "音数较少，仍要检查相邻音的摩擦。",
          "Fewer voices leave space. Still check for close clashes.",
        )
      : t(
          "重复音也占空间，换少弦指法或提早制音。",
          "Doublings take space too. Try fewer strings or earlier damping.",
        ),
    !hasThird
      ? t(
          "缺少三音可延迟落点，也可以停住。",
          "The absent third can delay arrival or remain unresolved.",
        )
      : t(
          "试用挂四或属七加强方向。若保留原性质，抬高顶音也能制造期待。",
          "Try sus4 or a dominant seventh for direction. A higher top can build expectation while preserving quality.",
        ),
  ][m];
  const vocals = [
    t("中音人声可先检查 C4 附近。", "For a middle voice, check around C4."),
    t("低音人声可先检查 G3 附近。", "For a low voice, check around G3."),
    t("高音人声可先检查 G4 附近。", "For a high voice, check around G4."),
    t(
      "无人声时让最高声部承担轮廓。",
      "Without a singer, let the top define the contour.",
    ),
  ][v];
  const pitch = vocalPitches[v];
  const info = [
    a.root !== b.root
      ? t("根音改变，先核对和声功能。", "Root changed. Recheck function.")
      : a.type === b.type
        ? t("和弦性质保持。", "Chord quality preserved.")
        : t(
            "和弦性质改变，核对旋律与新增或移除的音。",
            "Quality changed. Check the melody against added or removed tones.",
          ),
    reason,
    vocals +
      (vocalOverlap(b.notes, pitch)
        ? t(
            "这里有同度或半音重叠，想突出歌词可换音区。",
            " There is unison or semitone overlap. Shift register for lyric clarity.",
          )
        : ""),
    [
      pitch === null
        ? t("主歌少弹几根弦，让旋律更清楚。", "Use fewer strings to bring out the verse melody.")
        : t("主歌给歌词留出停顿。", "Leave pauses for verse lyrics."),
      pitch === null
        ? t("副歌可多弹几根弦，突出最高音。", "Broaden the chorus with more strings and bring out the top note.")
        : t(
            "副歌可加厚，也可收薄让合唱突出。",
            "Broaden the chorus or thin out for stacked vocals.",
          ),
      t(
        "过渡时先试只改一个声部。",
        "Try changing just one voice in a transition.",
      ),
    ][part],
    [
      bass === "原位"
        ? t("独奏的根音低音能交代重心。", "Root bass grounds a solo grip.")
        : bass === "转位"
          ? t(
              "独奏用转位时确认低音不会误导调性。",
              "Check that the inverted solo bass supports the intended harmony.",
            )
          : t(
              "独奏时听听附加低音与和弦之间的张力。",
              "Listen for tension between the added bass and the chord in a solo grip.",
            ),
      t(
        "与贝斯确认最低音，避免互相争夺根音。",
        "Agree on the bass note to avoid competing roots.",
      ),
      t(
        "对照键盘的三音和七音，避免密集重复。",
        "Check the keyboard thirds and sevenths before doubling.",
      ),
    ][band],
    [
      skipsString(b.v.f)
        ? t(
            "扫弦中间有跳弦，先练制音或换连续弦。",
            "The strum crosses a skipped string. Mute it or choose adjacent strings.",
          )
        : t("扫弦从最低发声弦开始。", "Brush from the lowest sounding string."),
      t(
        "分解时让想强调的色彩音稍长。",
        "Let a chosen color tone linger when picking.",
      ),
      b.v.f.includes(0)
        ? t("用右手补制空弦。", "Damp open strings with the picking hand.")
        : t(
            "松开按弦压力来缩短延音。",
            "Release fretting pressure for a shorter sound.",
          ),
    ][hand],
  ];
  const example = lessons[23 + s];
  return (
    "<ul>" +
    info.map((x) => "<li>" + x + "</li>").join("") +
    "</ul><b>" +
    t("曲风对照示例", "Style reference") +
    " · " +
    example[2] +
    "</b><p>" +
    example[3] +
    " " +
    example[4] +
    "</p>"
  );
}

// Rank alternatives for a chosen quality. Touch and genre remain listening
// prompts rather than a promise that a voicing expresses one emotion.
export function recommend(ctx, a, options) {
  const [intent, , voice, part, band, hand] = ctx;
  function score(g) {
    const top = g.notes.at(-1),
      count = g.notes.length;
    const shared = g.notes.filter((n) => a.notes.includes(n)).length;
    const span = top - g.notes[0];
    const overlap = vocalOverlap(g.notes, vocalPitches[voice]);
    const focus = [
      -Math.abs(top - 64),
      span / 2 + top / 6,
      3 * shared - Math.abs(top - a.notes.at(-1)),
      -count * 3,
      -count * 4 + span / 3,
      top / 4,
    ][intent];
    const ensemble =
      band === 0
        ? Number(g.bass === g.root) * 4
        : band === 1
          ? g.notes[0] / 6
          : -count;
    const touch =
      hand === 0
        ? skipsString(g.v.f)
          ? -9
          : 1
        : hand === 1
          ? span / 6
          : g.v.f.includes(0)
            ? -3
            : 1;
    return (
      focus + ensemble + touch - 5 * overlap + [-count, count, shared][part]
    );
  }
  const ranked = options
    .map((g, i) => ({ i, score: score(g) }))
    .sort((a, b) => b.score - a.score);
  return (
    ranked.find(({ i }) => options[i].notes.join() !== a.notes.join())?.i ?? 0
  );
}
