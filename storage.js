// Keep the current tab usable when the browser blocks storage or fills its quota.
const temporary = new Map();
function warn() {
  const note = document.getElementById("storageWarning");
  if (note) note.hidden = false;
}
export const storage = {
  getItem(key) {
    if (temporary.has(key)) return temporary.get(key);
    try {
      const value = localStorage.getItem(key);
      if (value !== null && key !== "anychord-language") JSON.parse(value);
      return value;
    } catch {
      warn();
      return null;
    }
  },
  setItem(key, value) {
    if (!temporary.has(key)) {
      try {
        localStorage.setItem(key, value);
        return;
      } catch {
        warn();
      }
    }
    temporary.set(key, value);
  },
};
