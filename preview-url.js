const base = process.env.PREVIEW_URL || "http://127.0.0.1:5191";

export function previewUrl(page) {
  return page ? base.replace(/\/$/, "") + "/#/" + page : base;
}
