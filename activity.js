import { storage } from "./storage.js";
const key = "anychord-activity-v1";
export const activities = ["notes", "name", "shape", "play", "changes"];
export function historyRows() {
  const data = JSON.parse(storage.getItem(key) || "{}");
  return activities
    .filter((id) => data[id])
    .map((id) => ({ ...data[id], id }))
    .sort((a, b) => b.at - a.at);
}
export function record(id, correct, ms = 0) {
  const data = JSON.parse(storage.getItem(key) || "{}");
  const row = (data[id] ??= { total: 0, correct: 0, ms: 0 });
  row.total++;
  if (correct) row.correct++;
  row.ms += ms;
  row.at = Date.now();
  storage.setItem(key, JSON.stringify(data));
}
