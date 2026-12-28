# AnyChord

AnyChord is a bilingual guitar reference and practice app for standard tuning. Compare ways to play a chord, work through guitar and arrangement lessons, explore common progressions, turn your own scale degrees into a chord chart, or practice recognizing notes and shapes. Everything runs in the browser. Listen to individual voicings and practice changes to a click. No account or microphone is required.

## Quick start

Use Node.js 22 and npm. From the project root, run

```sh
npm ci
npm run dev
```

Open [AnyChord on the local development server](http://127.0.0.1:5186). Select **EN** in the header for English or **中文** for Simplified Chinese. Chinese is the initial default. Switching languages keeps the active page, lesson, chart, selected shapes and free-practice quiz question in place. For the exception during a challenge, see [Ear quests](#ear-quests).

For a quick tour, open **Chords** and compare the four C major diagrams. Then open **Play** and its **Degree chart**, select C major and enter `1564` in **My degrees**. Diagrams appear immediately below the field. Change to D major and watch the chord names and shapes update.

Vite listens on the loopback interface and uses a strict port. If 5186 is busy, choose another port with `npm run dev -- --port 5187` and open [the alternate local address](http://127.0.0.1:5187).

## Getting around

Desktop navigation runs across the top, with tools for the current section on the left. On phones, use the bottom bar and the smaller cards above the content. The profile icon stays in the header beside **中文 / EN**. The URL tracks the current section, including individual quizzes. Browser Back and the in-app **Back** button return from linked examples.

| Section | What you can do |
| --- | --- |
| Home | Continue the last lesson, open a tool directly or return to a recently used activity. |
| Learn | Browse the original course by stage, jump to the current lesson or open [Chord Colors & Arrangement](#chord-colors--arrangement). Open Reading music for TAB and notation. |
| Chords | Look up shapes, compare chord colors, explore 14 progressions, open the diagram guide and view favorites. |
| Practice | Choose Fretboard notes, Name the chord, Find the shape, Chord changes, Metronome, Rhythm, Strumming or Fingerpicking. |
| Ear Training | Open [Ear quests](#ear-quests) or practice freely. Recognize scale degrees, ascending intervals, chord qualities and diatonic chords. |
| Play | Build a compact chart from degrees or chord names and try the [slash chord drill](#slash-chords-and-bass-practice). |
| Profile | Review progress, language, practice history and saved diagrams in one place. |

The recent activity list shows the last local date for each mode, ordered by recency. Quiz rows show correct first attempts over total scored attempts. The chart row counts the first valid chart after opening or clearing the editor. Selecting a row opens the corresponding tool. Chord changes show cumulative practice seconds.

## Train your ear

Open **Ear Training** from Home or the navigation bar. Start on **Easy** and use **Intermediate** or **Advanced** to expand the choices. Select **Play / Replay** to hear the question, or **Stop** to cut playback short. Open **Fretboard reference** and tap a position to hear its pitch without answering the question.

- **Scale degrees** plays the tonic and one target note. Choose a key and listen for 1, 3 or 5 at first. Advanced covers all seven degrees.
- **Intervals** plays two ascending notes. Advanced covers one through twelve semitones. Both spellings of the six-semitone interval share one answer, Tritone.
- **Chord quality** plays a single root-position chord. Start with major and minor triads, then add diminished and augmented triads and finally dominant, major and minor sevenths.
- **Diatonic chords** plays the tonic followed by a root-position triad. Choose the degree of its root. Both degree drills offer 12 major and 12 natural minor keys. **Play tonic** repeats just the reference.

The four drills start in **Free practice** with unlimited questions. After a miss, try again. After a correct answer, select **Next** to play a new question.

Select **Six-question round** to play a game or **Free practice** to switch back. Switching starts a fresh question and keeps your scores and review queue. In a game, a hit or miss starts a short delay before the next question plays automatically. You can retry a miss during the delay. Replaying the question or tonic restarts the delay. **Stop** only silences playback. Select **Practice again** after the sixth question to restart.

Only your first attempt counts toward your score. A correct answer shows the pitch or chord and semitone distances. **Review mistakes** restores the exact sound and difficulty. A correct first attempt on that question removes it from the queue. Review also counts toward your totals. Home and Profile show each drill separately.

## Read and keep time

In **Learn → Reading music**, select a TAB number to highlight the same string and fret on the neck. Compare numbered notes with chord degrees, review durations and playing symbols, then try four self-checks. Answers stay on the page for correction.

Under **Practice**, choose **Rhythm** for accents, syncopation or dotted values. **Strumming** includes downstrokes, upstrokes, silent swings, muted hits and cuts. **Fingerpicking** pairs each right-hand finger with a string number. Choose 40–160 BPM before starting. Four clicks count you in. Follow the highlighted eighth notes for two bars. Press **Tap here** for each orange action, including cuts. With the pad focused, you can also press Space or Enter. Skip dashes and parenthesized swings.

The click is the only sound in these drills. Tap hits count once per target within 23% of a beat, capped at 140 ms on either side. Timing feedback shows the latest hit’s offset in milliseconds. Offsets within 35 ms count as on time. Other hits show **Early** or **Late**. Extra taps appear separately. Device latency can affect results. Playing along on a guitar is ungraded. These temporary results do not change saved quiz history.

## Find and save a chord

Select a key to see its seven diatonic triads, or select a root and quality directly. Use **More** for additional qualities. **Shortlist** shows two to four representative grips. **All shapes** adds difficulty filters and a broader set of voicings, including inversions. Sort by difficulty or fret. Select a diagram to enlarge it, or use the heart to save it in **Favorites**.

Read diagrams from the low E string on the left to the high E on the right. A circle means open, × means silent, and numbers 1–4 indicate index through little finger. A connecting line is a barre. Orange marks the root. The left label identifies the first fret drawn. The bottom row lists the actual sounding notes.

For C, compare open C with the A shape at fret 3, the E shape at fret 8 and the D shape at fret 10. The first three have the same bass pitch but different top notes. Other useful comparisons include open G and its fret 3 barre, F at fret 1, open Am and its fret 5 barre, and Bm at frets 2 and 7.

## Listen and compare

In Chords, tap **Listen** under a diagram to hear that voicing. Tap again to stop. Each sounding string plays at its own pitch in standard tuning, including open strings and octave doublings. Muted strings are silent. Web Audio synthesizes a short triangle-wave tone per string. These are pitch references, without guitar samples or automatic accompaniment. Starting another sound, switching tools or hiding the tab stops playback.

Open **Chord colors** to choose the root, quality and shortlisted shape for A and B independently. Listen to each separately. Start with C and Cmaj7, then compare two positions of C. The summary groups notes by pitch class. Under each diagram, compare exact pitches, doublings and gaps in semitones. Orange tags mark tones unique to one side, crossed-out tones are absent and green highlights pitches shared in the same octave.

## Time your changes

Open **Practice → Chord changes**. Choose two grips, read the finger numbers from A to B and start slowly. The display alternates once per bar. Follow the cue yourself. Only the click sounds. Listening to a shape or changing a selection ends the timer. Sessions lasting at least one whole second count toward practice time. The last 20 sessions include UTC time, shapes, BPM, meter and duration. No playing accuracy is inferred.

**Practice → Metronome** uses the same controls independently. Before starting, set 30–240 BPM and a meter. In 6/8 the click counts eighth notes. Tap beat numbers to change accents and move the volume slider to zero for silent practice. Timing uses the browser audio clock with a short scheduling window. Device latency and a busy browser can affect playback and visual timing.

## Learn and explore harmony

The original course in **Learn** groups 30 lessons into six stages. Stage shortcuts move to a group without changing your current lesson. Select any title, try the worked example, open the self-check answer, and mark the lesson complete when ready. Use **Back to contents** or continue with the previous and next buttons. Related chords and progressions open directly from a lesson.

| Lessons | Stage | What you practice |
| --- | --- | --- |
| 1–5 | Meet the guitar | Parts, tuning, reading diagrams, clean fretting, muting and pulse |
| 6–10 | Fretboard and keys | Note names, octaves, intervals, scales, chord construction and capo transposition |
| 11–15 | Chord colors | Triads, seventh chords, dominant resolution, suspensions, added notes and extensions |
| 16–20 | Harmony and voice leading | Diatonic functions, inversions, common tones, secondary dominants and borrowing |
| 21–25 | Substitution and arranging | Melody and bass constraints, tritone substitution, vocal range and ensemble roles |
| 26–30 | Ear training and live playing | Finding the key, harmonizing by degree, simplifying, leaving space and recovering from mistakes |

The transposition demonstration moves open C up two frets. Strings 3 and 1 must move from open to fret 2 as well. Later lessons examine when a substitution fails. For instance, replacing F with Fm introduces A♭ against a sustained A. Replacing G7 with D♭7 preserves two pitches enharmonically but changes the bass. Use your instrument to check these examples by ear.

**Progressions** includes 14 common patterns, each with 12 key choices for its mode. Explore the Canon bass pattern and its descending-bass variation, four-chord loops, major and minor 2–5–1 patterns and cadences. Each detail view explains the function of each step, a variation and a practice idea. Select a chord to look up its shapes. Slash chords open the **Inversion** view, which filters shapes by their lowest sounding pitch. Switching between sharps and flats keeps that bass pitch. Choose **All shapes** to clear the filter.

### Two ways to read degrees

- **Progressions** spells out chord qualities relative to the parallel major scale. A plain number means major. In `1–5–6m–4`, the `m` specifies minor. A flat lowers the indicated degree. `5(7)` means a dominant seventh on degree 5. `5/7` means a chord on 5 with degree 7 in the bass.
- **Degree chart** infers a diatonic triad for each bare digit in the selected major or natural minor scale. Degree 1 is always the tonic. In minor, a bare `1` produces a minor triad. An altered root defaults to major unless a quality follows. See [Slash chords and bass practice](#slash-chords-and-bass-practice) for bass notation.

## Slash chords and bass practice

Try **Chords → Chord or degree**, **Play → Degree chart** or **Voice leading**. Use a note name or scale degree on either side. The left side sets the root and quality. The right side pins the lowest sounding pitch class. The bass is checked using the actual octave on every string.

| Input in C major | Result | What to listen for |
| --- | --- | --- |
| `5/7` or `G/B` | G/B | B is the third. The first choice x20003 mutes string 6, puts B2 on string 5 at fret 2, leaves strings 4–2 open and frets string 1 at fret 3. G remains the root. |
| `5(7)/7` or `G7/B` | G7/B | Same bass with an added F in the harmony. |
| `1/3`, `4/6` | C/E, F/A | Both are first inversions. |
| `6m/5`, `1/2` | Am/G, C/D | An added bass outside the named triad. Am/G also sounds like Am7 with G lowest. |
| `5(7sus4)/7` | G7sus4/B | Parenthesize numeric qualities after a degree to keep grouped digits distinct. |
| `C6/9`, `1(6/9)/3` | C6/9, C6/9/E | The slash within 6/9 belongs to the quality. A following slash introduces the bass. |

Enter `5/7 G/B | G7/B 1/2` in C major, then select D major or G major. The first two entries become A/C♯ or D/F♯. Note names transpose chromatically from the key in which each token was entered. Editing a different token preserves the original spelling and source key. Degree spellings follow the selected scale, including mode changes. For example, in A natural minor `5/7` is Em/G and `5(7)/#7` is E7/G♯. Use #, ♯, b or ♭ for accidentals. Lowercase b before a digit lowers a degree. Use uppercase B for B7. Separate entries such as `1 5/7`. A bare `57` still means two degrees. A bass cannot be a chord, a string of digits or degree 9.

In **Analyze voices**, both paths keep the requested bass when you change grips. **Bass filter** is also available in the lab, change practice and arrangement comparisons. If the complete chord and requested bass cannot fit the supported guitar shapes, the app reports that limitation. Try E♭maj9/G♭. No backing track or timed performance is generated.

In **Play**, try the six-question **Slash chord drill**. Feedback advances automatically after 3.6 seconds for a correct answer or 5.2 seconds for a miss. Pressing **Listen** during feedback immediately restarts the countdown, even if audio starts late or fails. **Stop** leaves the countdown unchanged. Choose **Next** to move on sooner. After six questions, the drill shows your final score. Compare the selected bass with the root in lesson 17 of the original course and lessons 10–15 of the arrangement course. For slash answers in **Name the chord**, see [Test your memory](#test-your-memory).

Run `PREVIEW_URL=http://127.0.0.1:5287 npm run test:slash` with the production preview running to check both languages, real oscillator pitches, chord changes, favorites and slash grading.

## Practice a degree chart

Enter degrees, chord names or a mix of both. Spaces around a slash are allowed in a chord such as `G / B`. Otherwise, spaces and hyphens separate entries, `|` marks a group boundary, and each nonempty line starts a new row. Long lines wrap. The chart carries no duration, meter or automatic continuation.

| Input | Key | Result |
| --- | --- | --- |
| `1564` | C major | C G Am F |
| `1564` | D major | D A Bm G |
| `1564` | A natural minor | Am Em F Dm |
| `5(7)` | A natural minor | E7 |
| `57` | C major | G Bdim |

Pure digits are read one at a time. To override a quality, attach it to a single degree and separate that entry from its neighbors. Examples include `6m`, `5(7)`, `1maj7`, `2m7`, `2m7b5`, `4sus4`, `1add9`, `6M` for a major triad on 6 and `2dim` for a diminished triad on 2. The input accepts up to 12,000 characters and 2,048 entries.

Play and Analyze voices each remember up to 32 edit groups for restoring grips and original keys during undo and redo. Each editor keeps at most 65,536 units of history, counting each edit, changed character, saved chord, hidden chord and slash boundary once per stored copy. Older edits expire first. The browser can still restore older text, but its original keys and grips may be lost.

Select a small diagram to enlarge, hear or save the grip, or change it for just that occurrence. Repeated chords can use different positions. Closing the dialog returns you to the same place. The grid updates as you type, paste, undo or change key. Clearing the field removes the diagrams. A partial entry such as `5/` shows an inline hint while valid neighbors stay visible. Finish the entry to enable voice analysis. Choices stay with unchanged occurrences, separately for each key. **Reset shapes** clears those choices and starts with easier shapes, preferring lower positions at equal difficulty. Slash chords use the first suggested grip with the requested bass.

Try `1maj7 6m7 5/7 3m 4 3m 2m7 1` in C major. Check the third diagram for G/B, then change only the second Em and edit the last chord. Run `PREVIEW_URL=http://127.0.0.1:5287 npm run test:live` to check live updates on desktop and mobile layouts in both languages.

## Test your memory

The three quizzes start in **Free practice** with unlimited questions. Use **Next** to move on, including after a reveal. Only a correct fretboard answer advances automatically.

Select **Six-question round** to play a game or **Free practice** to switch back. Switching starts a fresh question. In a game, a correct answer, miss or reveal starts a short delay before automatic advancement. Use **Next** to advance sooner or **Practice again** after the sixth question to restart.

| Quiz | How it works |
| --- | --- |
| Fretboard notes | Find the highlighted note with the three-row pad. Switch between note names and scale degrees. Select a position manually or narrow the random fret range. |
| Name the chord | Type a chord name for an unlabeled shape. Enharmonic spellings and equivalent pitch sets are accepted, such as C6 and Am7. When the lowest note differs from the target root, include it after a slash. Any stated bass must match the lowest sounding note. Degree answers use C major. Submitting or revealing the answer ends the question and shows the labeled diagram. |
| Find the shape | Choose one of four anonymous diagrams for the named chord. After a miss, choose again. The answer compares the strings, frets and notes that differ. |

The board starts at the open strings and ends at fret 5 by default. **Last fret** has shortcuts for 5, 12, 15 and 20 and a selector for every integer from 5 through 20. This browser remembers one limit across Fretboard notes, the optional reference in [Ear Training](#train-your-ear), and quest boards. **Random from** raises the lowest random fret in Fretboard notes without hiding the lower positions. In a six-question round, changing the range after answering advances once, even if you changed it in another tool. After question six, choose **Practice again** to restart. Chord lookup and the voicing library are independent. String 1 starts at the top. **Flip strings** reverses the rows without changing the question. Scroll horizontally on narrow screens. Fret spacing is adapted for touch.

The default key is C major. Scale degrees follow the chosen major or natural minor scale. Each fret adds one semitone. String 6 at fret 2 is F♯ or G♭, degree ♯4 or ♭5 in C major and degree 3 in D major. Using **Show all degrees** before your first attempt makes the question unscored, even if you hide the overlay again. Hide it and start a fresh question to resume scoring. Showing degrees after your first attempt preserves the recorded result.

Only the first attempt on a scored question counts toward accuracy and average response time. A miss or a reveal on that attempt adds the question to **Review mistakes**. Correcting a missed tap keeps it there until you answer it correctly on a future scored first attempt. Skipping an unanswered question does not score. Each quiz keeps one score and review queue across both modes. In Fretboard notes, **Review mistakes** counts and offers only positions on the visible board. Raise **Last fret** to bring higher missed notes back into review.

## Browser storage

The browser stores **Last fret** under `anychord-fret-limit`. The old value of 24 resets to 5 without changing quest history, XP or review schedules.

Favorites, lesson progress and current lesson, language and string orientation keep their existing local storage keys. When you return to **Learn** or **Chord changes**, completion marks or session records refresh to include changes from other tabs. The open lesson and practice controls stay in place. Memory quizzes, degree charts and chord changes use `anychord-activity-v1` for cumulative counts, scored response time and the last activity timestamp per tool. These summaries omit chart text and individual answers. Timed change details use `anychord-switch-v1`. Earlier sessions without saved summaries cannot be reconstructed.

Ear Training saves totals, the last practice date and missed questions under one `anychord-ear-v1-` key per drill. Each missed question retains its key or starting pitch, difficulty and correct answer for review after reloading. The active chart, shape overrides, current memory quiz score and memory quiz missed-question queue stay in memory while navigating. Reloading clears these temporary details, while the saved summaries remain. If browser storage is blocked, full or malformed, affected changes stay in memory for this page only. Each hostname and port has separate storage. Clearing site data removes these records. There is no cross-device sync.

## Development and verification

The app uses JavaScript modules, Vite and Playwright. Run the data tests and production build without a server.

```sh
npm test
npm run build
```

The build writes to `dist/`. Browser tests require Google Chrome installed locally. Use port 5191 for the user preview. Leave ports 5186–5188 untouched.

```sh
npm run dev -- --port 5191
```

The seven browser suites below default to `http://127.0.0.1:5191`. Keep the user preview running and run the tests in a second terminal in the project root. If you choose another independent port, set `PREVIEW_URL` to its matching loopback URL.

```sh
npm run test:browser
npm run test:extended
npm run test:bilingual
npm run test:phase-one
npm run test:phase-two
npm run test:phase-three
npm run test:phase-four
```

To save local screenshots of the chord lookup, high-fret diagrams and progressions, run `SCREENSHOTS=1 npm run test:browser`. The suite writes PNGs to `.tools/screenshots/`, which Git ignores. Leave `SCREENSHOTS` unset to skip capture.

- `ear.js` builds ear training questions and tracks reviews. The phase-four suite checks all 24 keys, Web Audio pitches, cleanup, first attempts and saved mistakes.
- `studio.js` and `sound.js` implement comparisons, changes and Web Audio. The phase-two suite checks oscillator pitches, beat scheduling, playback cleanup, shape comparisons and time logs.
- `navigation.js` manages navigation, Home and Profile. `activity.js` stores local practice summaries. The phase-one suite checks navigation, existing storage, language switching, touch access, linked pages and refresh behavior.
- `music.js` handles spelling, fret labels and enumeration. `shapes.js` supplies fixed open and movable grips. `app.js` renders diagrams and manages lookup and favorites.
- `course.js`, `harmony.js` and `study.js` contain the lesson and progression data and navigation. `practice.js` splits charts into entries. `slash.js` parses chord symbols, transposes them and selects bass-specific grips. `memory.js` handles the quizzes.
- `i18n.js` switches interface text in place. Keep `lessons.en.js` and `progressions.en.js` in the same order as their source data. Update `guides.en.js` when changing explanatory text.
- Checks cover every root and quality pair in `music.js`, chord spellings, fingering and barre constraints, 168 progression transpositions, 24 keys across the full fretboard, reverse-quiz uniqueness, course navigation, saved progress and language switching. The long-chart test uses 320 entries. At the tested widths of 1360, 390 and 320 CSS pixels, it showed 12, 4 and 3 diagrams per row. Browser tests emulate narrow screens and touch. They do not cover every physical device.

## Voicing rules and limitations

The library uses standard E2 A2 D3 G3 B3 E4 tuning. Each string can be muted, open or fretted up to fret 15. The search allows four consecutive frets, four fingers and one barre. At least three strings must sound, or two for power chords. Four or more sounding strings can skip one inside string. Inversions and doubled tones are allowed.

A specified bass requires a complete voicing. Without a bass filter, the shortlist can also include explicitly marked seventh and ninth shapes that omit the perfect fifth. For current totals of complete voicings, selected shapes and reverse-quiz targets, see the output of `npm test`. Movable grips use the bass string as the root reference. The shortlist favors different string sets, registers and top notes, removing duplicate starting positions and direct octave copies of open grips. Diminished, augmented and minor add9 shapes are marked as alternatives because usage frequency has not been established.

Difficulty is an estimate based on position, reach, gaps and fingering. The model does not account for individual hands, thumb fretting, multiple barres or alternate tunings. Shapes have not all been played by a human. The reverse quiz uses complete target shapes with unique interpretations within the supported chord dictionary. The naming quiz accepts a defined set of aliases. Neither quiz can infer a unique harmonic function from pitches alone.

## Teaching references

- Guitar Chord covers [open G](https://www.guitar-chord.org/g.html), [movable barres](https://www.guitar-chord.org/chart-barre-chords.html), [sevenths](https://www.guitar-chord.org/7.html) and [sixths](https://www.guitar-chord.org/6.html). Compare its diagrams for [C7](https://www.guitar-chord.org/c7.html), [C9](https://www.guitar-chord.org/c9.html), [major ninths](https://www.guitar-chord.org/9maj.html) and [minor ninths](https://www.guitar-chord.org/9-minor.html).
- Fender explains [standard tuning](https://www.fender.com/articles/setup/tuning-tip-standard-tuning) and [capo placement](https://www.fender.com/articles/parts-and-accessories/the-capo-6-things-you-need-to-know). Applied Guitar Theory explains [CAGED shapes](https://appliedguitartheory.com/lessons/caged-guitar-theory-system/). [musictheory.net](https://www.musictheory.net/lessons/) covers intervals, scales and chords.
- Open Music Theory discusses [the Canon pattern](https://openmusictheory.github.io/popRockHarmony-pachelbel.html), [four-chord loops](https://openmusictheory.github.io/popRockHarmony-sscp.html), [the 1950s progression](https://openmusictheory.github.io/popRockHarmony-dooWop.html) and [minor-key functions](https://openmusictheory.github.io/popRockHarmony-minor.html).
- The University of Puget Sound textbook covers [standard progressions](https://musictheory.pugetsound.edu/mt21c/StandardChordProgressions.html), [minor harmony](https://musictheory.pugetsound.edu/mt21c/DiatonicChordsInMinor.html), [voice leading](https://musictheory.pugetsound.edu/mt21c/VoiceLeading.html), [tonicization](https://musictheory.pugetsound.edu/mt21c/Tonicization.html), [mode mixture](https://musictheory.pugetsound.edu/mt21c/ModeMixtureSection.html) and [cadences and the circle of fifths](https://musictheory.pugetsound.edu/hw/MusicTheory-May-2022.pdf).
- Jazz Guitar Online illustrates [voicings by root string](https://www.jazzguitar.be/blog/wp-content/uploads/2025/12/beginners-guide-to-jazz-guitar.pdf#page=9) and [tritone substitution](https://www.jazzguitar.be/files/courses/complete-chord-melody/Complete-Chord-Melody.pdf#page=214).

## Ear quests

Open **Ear quests** from Home or Ear Training. The original four free drills remain available without unlocking anything. Both sections share a saved listening volume (default 80%, zero mutes). Playback uses synthesized isolated tones and chords. Stop or replay fades the previous sound first.

The map has eight stages with three levels each. Each round has **three targets**, except **Find every match** (two complete sets) and **Review** (one selected question). The meter tracks completed targets and how many remain. Each target plays automatically. Tap a position to hear it. Ask for a hint before answering or choose **Reveal & skip**. Correct answers get a brief highlight. Misses show the correct answer for longer. Replaying any sound restarts the feedback delay without changing your answer, including on the final target. The next target plays automatically after feedback.

In **Find every match**, tap each matching position once. A miss or skip ends the set, lists the remaining positions and scrolls to the first one. In **Build chords**, each answer places the correct note before you move to the next string. If you select a **Build chords** question in **Review**, you practice only that string.

After the final feedback, the round stops on the results screen with your collection, practice suggestions and rewards. You can still replay sounds for comparison without changing your score. Choose the next challenge if unlocked, replay the round or return to the map. After a review, you can select another question or return to the map. No round starts automatically.

In scored stages, solve one target on the first try without help to earn a star. Solve at least 60% this way for two stars or all targets for three. A matching set counts as one target for stars, with XP and history for individual positions. A skip gives no credit for the target. Clear level 1 to open the next stage. Clear each difficulty to unlock the next one. The map suggests an unlocked level based on recent accuracy, response time, hint use and attempt count for that stage. Each unaided first-try success earns 10 XP and a consecutive-hit bonus of up to 5 XP. Misses and hints break the streak. Explore, Heatmap and Review are always available.

The browser keeps your best stars, XP and up to 2,000 recent quest attempts locally. Each record stores the mode, level, original target, selected string and fret where applicable, correctness, hint use, elapsed milliseconds and timestamp. Pending reviews retain their target, last scheduling attempt, stage and due date separately from the 2,000-attempt limit. Older saves rebuild schedules from the attempts still available. Quest saves use local storage and, when available, an IndexedDB transaction to keep the latest progress across tabs. Web Locks also order saves when supported. If both mechanisms are unavailable, simultaneous saves in different tabs can overwrite each other. If storage is unavailable, progress lasts only in the current tab until reload.

Switching language during a quest returns to the map. Recorded attempts and XP remain, while stars require finishing the round.

Read the neck like a guitar. The nut separates the open strings from fret 1. Metal frets get closer together up the neck, with a minimum touch width. Single dots mark frets 3, 5, 7, 9, 15, 17, and 19. Double dots mark fret 12. Scroll horizontally to reach high frets. Follow the line from the starting note to the octave, collect matching positions or assemble one chord over three strings. In Explore, tapping a note lights up its pitch class and shows a nearby octave when one is visible.

The quest board uses C major. **Flip strings** reverses the row order without changing the target or your progress. Match a degree across octaves or select exact pitch. Try finding all matching positions, navigating by intervals or octaves and limiting the fret range. **Explore** lets you hear individual positions without scoring. In chord stages, compare colors, fill in missing chord tones and change the indicated string to form the target open chord. The heatmap groups accuracy, response time, hints and sample count by the position you tapped, including wrong answers. **Chord colors** attempts appear only in the heatmap’s overall statistics because they have no position. **All practice** counts every attempt, including older records beyond the selected limit. The limit applies only to the grid. In note drills, set the limit before requesting a hint or making your first attempt. Zone practice spans five consecutive fret numbers within that limit. In Review, set the limit before choosing a question. Review keeps the original target and scheduling identity regardless of where you tapped, recalculating playable matches on the current neck. Unplayable targets stay saved but hidden, including legacy positions beyond fret 20. A missed or hinted target enters Review immediately. Unaided first-try successes reschedule that target for 10 minutes, one day, three days and then seven days. In **Find every match**, each position keeps its own first attempt. Completing a set without misses or hints advances its review schedule once, on the last match. You can review early.

For isolated quest verification with Chrome, leave the user preview on 5191 untouched. Start a dedicated loopback server with `npm run dev -- --port 5298`. In a second terminal, run the fret range, board, harmony and bilingual desktop and phone checks.

```sh
PREVIEW_URL=http://127.0.0.1:5298 npm run test:quests
```

Stop only the dedicated 5298 server when finished.

## Chord Colors & Arrangement

Open **Learn → Chord Colors & Arrangement** at `#/arrange`, or follow the link from **Chords → Chord colors**. Progress is tracked separately from the [original course](#learn-and-explore-harmony). The ten-stage directory lets you jump between 40 bilingual lessons. Mark each lesson complete when ready.

| Lessons | Try this |
| --- | --- |
| 1–5 | Compare fixed-root chords, match X to A or B and open the debrief. In the lab, try sus2 against add9 and check which retains the third. |
| 6–9 | Change the grip while keeping C major. Check register, doubled notes, string count and omitted fifths. |
| 10–12 | Compare C/E with Am/E. The same bass can support different roots. |
| 13–15 | In **Voice leading**, compare the two paths through 1 5 6m 4. Listen to one grip at a time. On route B the first bass falls E3 to D3 while the top rises E4 to G4. |
| 16–18 | Trace the third and seventh of a dominant chord to possible resolutions. |
| 19–23 | Test common-tone substitutions, modal mixture, secondary dominants and tritone substitution. |
| 24–31 | Compare folk, pop, rock, R&B, jazz, blues, funk and bossa nova decisions under different vocal and ensemble constraints. |
| 32–35 | Try strum width, picking, contact point and damping on a real instrument. |
| 36–38 | Check register conflicts, verse and chorus contrast, and solo versus band texture. |
| 39–40 | In **Challenge**, keep one C as the reference. Try a different C inversion, then a suspended chord. Select an intent, describe your trade-off, check it and save both versions. |

**Blind comparison** imports the lab pair or copies A to a different grip. Play X to start three trials. The next trial starts automatically after 0.8 seconds for a hit or 1.6 seconds for a miss. Pressing A, B or X during feedback restarts that delay. The last answer ends the round immediately. If both grips sound the same notes with the same doublings, choose another grip before starting. Audio uses simultaneous triangle waves with level compensation for voice count and coherent unisons. Perceived loudness varies with register and playback equipment. String material, open-string resonance, dynamics and touch require a real guitar.

For your own chart, use **Play**, enter your degrees, change individual grips, then choose **Analyze voices**. A starts with those grips. Edit either path independently using the [bass constraints](#slash-chords-and-bass-practice). The chart uses the same major and natural minor conventions as Play, in groups of eight for display. The root row tracks the lowest sounding instance of the root. Bass and top use actual pitches. Inner voices match by rank, leaving blanks where voices disappear. This is one possible correspondence. It cannot identify voice crossings. No chart playback, rhythm, song or backing track is generated.

**Arrangement choices** combines intent, style, voice, section, ensemble and right hand. Vocal examples use reference pitches, not a microphone. **My arrangements** stores pairs, context and notes on this browser under `anychord-arrangements-v1`. Course state uses `anychord-colors-course-v1`. Reopen to edit a copy. Clearing browser data removes these records.

Theory references include the [Open Music Theory extension exercises](https://viva.pressbooks.pub/app/uploads/sites/12/2021/07/WK-Chord-Symbols-with-Extensions.pdf) for chord symbols and Puget Sound’s [Voice Leading Seventh Chords](https://musictheory.pugetsound.edu/mt21c/VoiceLeadingSeventhChordsIntro.html) and [Successive Seventh Chords](https://musictheory.pugetsound.edu/mt21c/SuccessiveSeventhChords.html) for resolution and common tones. Style choices are listening prompts. A chord has no fixed emotional meaning.

Run `PREVIEW_URL=http://127.0.0.1:5292 npm run test:colors` against a running preview with Chrome installed. The suite checks grip pitches, octave spelling, the full course, both languages, phone and desktop layouts, isolated Web Audio events, blind trials, chart import and saved comparisons.
