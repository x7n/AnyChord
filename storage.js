// Keep the current tab usable when the browser blocks storage or fills its quota.
const temporary = new Map();
function warn() {
  const note = document.getElementById("storageWarning");
  if (note) note.hidden = false;
}
export const storage = {
  getItem(key, allowed) {
    if (temporary.has(key)) return temporary.get(key);
    try {
      const value = localStorage.getItem(key);
      if (value !== null && allowed && !allowed.includes(value)) {
        warn();
        temporary.set(key, null);
        return null;
      }
      return value;
    } catch {
      warn();
      return null;
    }
  },
  read(key, fallback, validate) {
    const raw = this.getItem(key);
    if (raw === null) return fallback;
    try {
      const data = JSON.parse(raw);
      const clean = validate(data);
      const encoded = JSON.stringify(clean);
      if (encoded !== JSON.stringify(data)) {
        warn();
        temporary.set(key, encoded);
      }
      return clean;
    } catch {
      warn();
      temporary.set(key, JSON.stringify(fallback));
      return fallback;
    }
  },
  setItem(key, value) {
    if (!temporary.has(key)) {
      try {
        localStorage.setItem(key, value);
        return true;
      } catch {
        warn();
      }
    }
    temporary.set(key, value);
    return false;
  },
};

export const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
export const validDate = (at) =>
  Number.isFinite(at) && Number.isFinite(new Date(at).getTime());
