import { strings } from "./music.js";

const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function frequencies(frets) {
  return frets.flatMap((f, i) =>
    f < 0 ? [] : [frequency(strings[i] + f)],
  );
}

let ctx,
  generation = 0;
const active = new Set();
export function silence() {
  generation++;
  for (const o of active) {
    o.disconnect();
    o.stop();
  }
  active.clear();
}

export async function unlock(ready, fail) {
  silence();
  const token = generation;
  try {
    ctx ??= new AudioContext();
    await ctx.resume();
    if (token === generation) ready(ctx);
  } catch {
    if (token === generation) fail();
  }
}
function voice(hz, start, duration, level, type) {
  const o = ctx.createOscillator(),
    env = ctx.createGain();
  o.type = type;
  o.frequency.value = hz;
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(level, start + 0.004);
  env.gain.exponentialRampToValueAtTime(0.00001, start + duration);
  o.connect(env).connect(ctx.destination);
  active.add(o);
  o.onended = () => {
    active.delete(o);
    o.disconnect();
    env.disconnect();
  };
  o.start(start);
  o.stop(start + duration);
}
export function chord(frets) {
  const start = ctx.currentTime + 0.012;
  for (const hz of frequencies(frets)) voice(hz, start, 2.4, 0.097, "triangle");
}
export function click(at, strong, volume) {
  if (volume > 0)
    voice(
      strong ? 1400 : 880,
      at,
      0.065,
      (strong ? 0.32 : 0.17) * volume,
      "sine",
    );
}

export function exercise(context, attacks) {
  const start = context.currentTime + 0.015;
  attacks.forEach((notes, i) => {
    for (const midi of notes)
      voice(
        frequency(midi),
        start + i * 0.85,
        0.8,
        0.21 / Math.sqrt(notes.length),
        "triangle",
      );
  });
}
