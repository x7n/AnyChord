import { storage } from "./storage.js";
import { strings } from "./music.js";

const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function frequencies(frets) {
  return frets.flatMap((f, i) => (f < 0 ? [] : [frequency(strings[i] + f)]));
}

let audioContext,
  generation = 0;
const active = new Map();
const volumeKey = "anychord-listening-volume";
const validVolume = (value) =>
  Number.isInteger(value) && value >= 0 && value <= 100;
let volume;
export function listeningVolume() {
  return (volume ??= storage.read(volumeKey, 80, (n) =>
    validVolume(n) ? n : 80,
  ));
}
export function setListeningVolume(n) {
  if (!validVolume(n)) return;
  volume = n;
  storage.setItem(volumeKey, String(n));
  for (const bus of new Set(active.values())) {
    if (!bus) continue;
    const now = bus.context.currentTime;
    bus.gain.cancelAndHoldAtTime(now);
    bus.gain.linearRampToValueAtTime(n / 100, now + 0.008);
  }
}
export function silence() {
  generation++;
  for (const [o, bus] of active) {
    if (bus) {
      const now = bus.context.currentTime;
      bus.gain.cancelAndHoldAtTime(now);
      bus.gain.linearRampToValueAtTime(0, now + 0.008);
      o.stop(now + 0.009);
      continue;
    }
    o.disconnect();
    o.stop();
  }
  active.clear();
}

export async function unlock(ready, fail) {
  silence();
  const token = generation;
  try {
    audioContext ??= new AudioContext();
    await audioContext.resume();
    if (token === generation) ready(audioContext);
  } catch {
    if (token === generation) fail();
  }
}
function voice(hz, start, duration, level, type, bus) {
  const ctx = bus?.context ?? audioContext;
  const o = ctx.createOscillator(),
    env = ctx.createGain();
  o.type = type;
  o.frequency.value = hz;
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(level, start + 0.004);
  if (bus) env.gain.linearRampToValueAtTime(level * 0.65, start + 0.24);
  env.gain.exponentialRampToValueAtTime(0.00001, start + duration);
  o.connect(env).connect(bus ?? ctx.destination);
  active.set(o, bus);
  o.onended = () => {
    active.delete(o);
    o.disconnect();
    env.disconnect();
  };
  o.start(start);
  o.stop(start + duration);
}
export function chord(frets) {
  const start = audioContext.currentTime + 0.012;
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
  const bus = context.createGain();
  bus.gain.value = listeningVolume() / 100;
  bus.connect(context.destination);
  const start = context.currentTime + 0.015;
  attacks.forEach((notes, i) => {
    for (const midi of notes)
      voice(
        frequency(midi),
        start + i * 0.85,
        0.8,
        // Bound even phase-aligned peaks and gently lift the low register.
        Math.min(
          0.92 / notes.length,
          (0.46 + Math.max(0, 64 - midi) * 0.005) / Math.sqrt(notes.length),
        ),
        "triangle",
        bus,
      );
  });
}
