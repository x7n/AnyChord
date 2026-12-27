import { readFile } from "node:fs/promises";
import { previewUrl } from "./preview-url.js";

export async function routeFixture(page) {
  const origin = new URL(previewUrl()).origin;
  await page.route(origin + "/**", async (route) => {
    const path = new URL(route.request().url()).pathname.slice(1);
    if (path === "quest-board.test.html") return route.fulfill({ path });
    if (!/^[a-z0-9-]+(?:\.en)?\.(js|css|svg)$/.test(path)) return route.abort();
    if (path !== "quest-board.js") return route.fulfill({ path });
    const source = await readFile(path, "utf8");
    return route.fulfill({
      contentType: "text/javascript",
      body: source.replace('import "./quest-board.css";', ""),
    });
  });
  return origin;
}
