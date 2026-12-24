# AnyChord

AnyChord is a bilingual guitar reference and practice app for standard tuning. Compare ways to play a chord, work through 30 lessons, explore common progressions, turn your own scale degrees into a chord chart, or practice recognizing notes and shapes. Everything runs in the browser. There is no account, audio playback or backing track.

## Quick start

Use Node.js 22 and npm. From the project root, run

```sh
npm ci
npm run dev
```

Open [AnyChord on the local development server](http://127.0.0.1:5186). Select **EN** in the header for English or **中文** for Simplified Chinese. Chinese is the initial default. Switching languages keeps the active page, lesson, chart, selected shapes and quiz question in place.

For a quick tour, open **Chords** and compare the four C major diagrams. Then open **Degree chart**, select C major, enter `1564` and choose **Preview**. Change to D major and watch the chord names and shapes update.

Vite listens on the loopback interface and uses a strict port. If 5186 is busy, choose another port with `npm run dev -- --port 5187` and open [the alternate local address](http://127.0.0.1:5187).

## Find and save a chord

Select a key to see its seven diatonic triads, or select a root and quality directly. Use **More** for additional qualities. **Shortlist** shows two to four representative grips. **All shapes** adds difficulty filters and a broader set of voicings, including inversions. Sort by difficulty or fret. Select a diagram to enlarge it, or use the heart to save it in **Favorites**.

Read diagrams from the low E string on the left to the high E on the right. A circle means open, × means silent, and numbers 1–4 indicate index through little finger. A connecting line is a barre. Orange marks the root. The left label identifies the first fret drawn. The bottom row lists the actual sounding notes.

For C, compare open C with the A shape at fret 3, the E shape at fret 8 and the D shape at fret 10. The first three have the same bass pitch but different top notes. Other useful comparisons include open G and its fret 3 barre, F at fret 1, open Am and its fret 5 barre, and Bm at frets 2 and 7.

## Learn and explore harmony

**Lessons** displays the full directory in six stages. Stage shortcuts move to a group without changing your current lesson. Select any title, try the worked example, open the self-check answer, and mark the lesson complete when ready. Use **Back to contents** or continue with the previous and next buttons. Related chords and progressions open directly from a lesson.

| Lessons | Stage | What you practice |
| --- | --- | --- |
| 1–5 | Meet the guitar | Parts, tuning, reading diagrams, clean fretting, muting and pulse |
| 6–10 | Fretboard and keys | Note names, octaves, intervals, scales, chord construction and capo transposition |
| 11–15 | Chord colors | Triads, seventh chords, dominant resolution, suspensions, added notes and extensions |
| 16–20 | Harmony and voice leading | Diatonic functions, inversions, common tones, secondary dominants and borrowing |
| 21–25 | Substitution and arranging | Melody and bass constraints, tritone substitution, vocal range and ensemble roles |
| 26–30 | Ear training and live playing | Finding the key, harmonizing by degree, simplifying, leaving space and recovering from mistakes |

The transposition demonstration moves open C up two frets. Strings 3 and 1 must move from open to fret 2 as well. Later lessons examine when a substitution fails. For instance, replacing F with Fm introduces A♭ against a sustained A. Replacing G7 with D♭7 preserves two pitches enharmonically but changes the bass. Use your instrument to check these examples by ear.

**Progressions** includes 14 common patterns, each with 12 key choices for its mode. Explore the Canon bass pattern and its descending-bass variation, four-chord loops, major and minor 2–5–1 patterns and cadences. Each detail view explains the function of each step, a variation and a practice idea. Select a chord to look up its shapes. Slash chords filter by the actual lowest pitch.

### Two ways to read degrees

- **Progressions** spells out chord qualities relative to the parallel major scale. A plain number means major. In `1–5–6m–4`, the `m` specifies minor. A flat lowers the indicated degree. `5(7)` means a dominant seventh on degree 5. `5/7` means a chord on 5 with degree 7 in the bass.
- **Degree chart** infers a diatonic triad for each bare digit in the selected major or natural minor scale. Degree 1 is always the tonic. In minor, a bare `1` produces a minor triad. Slash bass notation from the progression viewer is not part of the chart input syntax.

## Practice a degree chart

Enter your own degrees. Spaces and hyphens separate entries, `|` marks a group boundary, and each nonempty line starts a new row. Long lines wrap. The chart carries no duration, meter or automatic continuation.

| Input | Key | Result |
| --- | --- | --- |
| `1564` | C major | C G Am F |
| `1564` | D major | D A Bm G |
| `1564` | A natural minor | Am Em F Dm |
| `5(7)` | A natural minor | E7 |
| `57` | C major | G Bdim |

Pure digits are read one at a time. To override a quality, attach it to a single degree and separate that entry from its neighbors. Examples include `6m`, `5(7)`, `1maj7`, `2m7`, `2m7b5`, `4sus4`, `1add9`, `6M` for a major triad on 6 and `2dim` for a diminished triad on 2. The input accepts up to 12,000 characters and 2,048 entries.

Select a small diagram to enlarge it and change only that occurrence. Repeated chords can use different positions. Closing the dialog returns you to the same place. **Reset shapes**, previewing again or changing key selects easier shapes first, preferring lower positions when difficulty is equal. Transposition keeps the degrees and grouping. Editing the input clears the previous preview.

## Test your memory

| Quiz | How it works |
| --- | --- |
| Fretboard notes | Find the highlighted note with the three-row pad. Switch between note names and scale degrees. Select a position manually or narrow the random fret range. |
| Name the chord | Type a chord name for an unlabeled shape. Enharmonic spellings and equivalent pitch sets are accepted, such as C6 and Am7. A slash bass must match the lowest pitch. |
| Find the shape | Choose one of four anonymous diagrams for the named chord. After a miss, choose again. The answer compares the strings, frets and notes that differ. Use Next to continue. |

The fretboard covers all 150 positions from open through fret 24. String 1 starts at the top. **Flip strings** reverses the rows without changing the question. Scroll horizontally on narrow screens. Fret spacing is adapted for touch.

The default key is C major. Scale degrees follow the chosen major or natural minor scale. Each fret adds one semitone. String 6 at fret 2 is F♯ or G♭, degree ♯4 or ♭5 in C major and degree 3 in D major. **Show all degrees** displays a reference overlay. Hiding it again leaves the current question unscored. Independent scoring resumes with a fresh question.

Only the first attempt counts toward accuracy and average response time. Correcting a missed tap leaves the first result in review. Revealing an answer adds it to review and skipping does not score. The fretboard advances automatically after a correct choice. Each mode tracks its own results.

## Browser storage

Favorites, lesson progress and current lesson, language and string orientation are saved in local storage for the current browser origin. Changing the hostname or port gives you a different store. Clearing site data removes these preferences. There is no cross-device sync. The chart, position overrides, quiz results and missed questions are temporary and clear on reload.

## Development and verification

The app uses JavaScript modules, Vite and Playwright. Run the data tests and production build without a server.

```sh
npm test
npm run build
```

The build writes to `dist/`. Browser tests require Google Chrome installed locally. Keep `npm run dev` running and use a second terminal in the project root.

```sh
npm run test:browser
npm run test:extended
npm run test:bilingual
```

All browser suites default to port 5186. To test an existing server at another address, set `PREVIEW_URL` in the test terminal, for example `export PREVIEW_URL=http://127.0.0.1:5187` in a POSIX shell.

- `music.js` handles spelling, fret labels and enumeration. `shapes.js` supplies fixed open and movable grips. `app.js` renders diagrams and manages lookup and favorites.
- `course.js`, `harmony.js` and `study.js` contain the lesson and progression data and navigation. `practice.js` parses charts. `memory.js` handles the quizzes.
- `i18n.js` switches interface text in place. Keep `lessons.en.js` and `progressions.en.js` in the same order as their source data. Update `guides.en.js` when changing explanatory text.
- Checks cover 252 root and quality pairs, chord spellings, fingering and barre constraints, 168 progression transpositions, 24 keys across the full fretboard, reverse-quiz uniqueness, course navigation, saved progress and language switching. The long-chart test uses 320 entries. At the tested widths of 1360, 390 and 320 CSS pixels, it showed 12, 4 and 3 diagrams per row. Browser tests emulate narrow screens and touch. They do not cover every physical device.

## Voicing rules and limitations

The library uses standard E2 A2 D3 G3 B3 E4 tuning. Each string can be muted, open or fretted up to fret 15. The search allows four consecutive frets, four fingers and one barre. At least three strings must sound, or two for power chords. Four or more sounding strings can skip one inside string. Inversions and doubled tones are allowed.

The current search returns 66,873 complete voicings. The library also includes 60 marked seventh or ninth voicings without the perfect fifth. The shortlist and alternatives contain 576 shapes across 12 roots and 21 qualities. Movable grips use the bass string as the root reference. The shortlist favors different string sets, registers and top notes, removing duplicate starting positions and direct octave copies of open grips. Diminished, augmented and minor add9 shapes are marked as alternatives because usage frequency has not been established.

Difficulty is an estimate based on position, reach, gaps and fingering. The model does not account for individual hands, thumb fretting, multiple barres or alternate tunings. Shapes have not all been played by a human. The reverse quiz uses 175 complete target shapes with unique interpretations within the supported chord dictionary. The naming quiz accepts a defined set of aliases. Neither quiz can infer a unique harmonic function from pitches alone.

## Teaching references

- Guitar Chord covers [open G](https://www.guitar-chord.org/g.html), [movable barres](https://www.guitar-chord.org/chart-barre-chords.html), [sevenths](https://www.guitar-chord.org/7.html) and [sixths](https://www.guitar-chord.org/6.html). Compare its diagrams for [C7](https://www.guitar-chord.org/c7.html), [C9](https://www.guitar-chord.org/c9.html), [major ninths](https://www.guitar-chord.org/9maj.html) and [minor ninths](https://www.guitar-chord.org/9-minor.html).
- Fender explains [standard tuning](https://www.fender.com/articles/setup/tuning-tip-standard-tuning) and [capo placement](https://www.fender.com/articles/parts-and-accessories/the-capo-6-things-you-need-to-know). Applied Guitar Theory explains [CAGED shapes](https://appliedguitartheory.com/lessons/caged-guitar-theory-system/). [musictheory.net](https://www.musictheory.net/lessons/) covers intervals, scales and chords.
- Open Music Theory discusses [the Canon pattern](https://openmusictheory.github.io/popRockHarmony-pachelbel.html), [four-chord loops](https://openmusictheory.github.io/popRockHarmony-sscp.html), [the 1950s progression](https://openmusictheory.github.io/popRockHarmony-dooWop.html) and [minor-key functions](https://openmusictheory.github.io/popRockHarmony-minor.html).
- The University of Puget Sound textbook covers [standard progressions](https://musictheory.pugetsound.edu/mt21c/StandardChordProgressions.html), [minor harmony](https://musictheory.pugetsound.edu/mt21c/DiatonicChordsInMinor.html), [voice leading](https://musictheory.pugetsound.edu/mt21c/VoiceLeading.html), [tonicization](https://musictheory.pugetsound.edu/mt21c/Tonicization.html), [mode mixture](https://musictheory.pugetsound.edu/mt21c/ModeMixtureSection.html) and [cadences and the circle of fifths](https://musictheory.pugetsound.edu/hw/MusicTheory-May-2022.pdf).
- Jazz Guitar Online illustrates [voicings by root string](https://www.jazzguitar.be/blog/wp-content/uploads/2025/12/beginners-guide-to-jazz-guitar.pdf#page=9) and [tritone substitution](https://www.jazzguitar.be/files/courses/complete-chord-melody/Complete-Chord-Melody.pdf#page=214).
