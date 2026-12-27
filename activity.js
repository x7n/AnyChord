import { storage, isRecord, validDate } from "./storage.js";
const key = "anychord-activity-v1";
export const activities = ["notes", "name", "shape", "play", "changes"];
function readActivity() {
  return storage.read(key, {}, (data) => {
    if (!isRecord(data)) return {};
    const rows = { ...data };
    for (const id of activities) {
      const row = rows[id];
      if (!(isRecord(row) && validDate(row.at) &&
        Number.isSafeInteger(row.total) && Number.isSafeInteger(row.correct) &&
        row.correct >= 0 && row.correct <= row.total &&
        Number.isFinite(row.ms) && row.ms >= 0)) delete rows[id];
    }
    return rows;
  });
}
export function historyRows() {
  const data = readActivity();
  return activities
    .filter((id) => data[id])
    .map((id) => ({ ...data[id], id }))
    .sort((a, b) => b.at - a.at);
}
export function record(id, correct, ms = 0) {
  const data = readActivity();
  const row = (data[id] ??= { total: 0, correct: 0, ms: 0 });
  row.total++;
  if (correct) row.correct++;
  row.ms += ms;
  row.at = Date.now();
  storage.setItem(key, JSON.stringify(data));
}
