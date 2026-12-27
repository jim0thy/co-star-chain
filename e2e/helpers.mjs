// Shared by the browser tests. (The same in every game.)
import { test as base, expect } from "playwright/test";

export { expect };

const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const CORS = { "access-control-allow-origin": "*" };

/**
 * A page that never touches the internet (pictures are a single pixel, web fonts are
 * empty), records what the Share button copies or shares, and fails the test if the game
 * logs an error. Set `allowErrors` for a test that breaks something on purpose.
 */
export const test = base.extend({
  allowErrors: [false, { option: true }],
  page: async ({ page, allowErrors }, use) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.stack ?? String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.route((url) => url.hostname !== "localhost", (route) => {
      if (route.request().resourceType() === "stylesheet") return route.fulfill({ contentType: "text/css", body: "", headers: CORS });
      return route.fulfill({ contentType: "image/png", body: PIXEL, headers: CORS });
    });
    await page.addInitScript(() => {
      window.shared = [];
      const define = (name, value) => Object.defineProperty(navigator, name, { configurable: true, value });
      define("clipboard", { writeText: async (text) => { window.shared.push(text); } });
      define("share", async ({ text, files }) => { window.shared.push(text ?? files.map((f) => f.name).join()); });
      define("canShare", () => true);
    });
    await use(page);
    if (!allowErrors) expect(errors, "errors logged by the page").toEqual([]);
  },
});

/** Open the game at a moment in the player's (London) time. The clock then runs normally. */
export async function open(page, when, path = "./") {
  await page.clock.install({ time: new Date(when) });
  await page.goto(path);
}

/** What the Share button gave the player. */
export async function share(page) {
  await page.locator("#share-btn").click();
  await expect.poll(() => page.evaluate(() => window.shared.length)).toBeGreaterThan(0);
  return page.evaluate(() => window.shared.at(-1));
}

/** Nothing sticks out sideways (which makes a phone page wobble as you scroll). */
export async function expectFits(page) {
  const { content, screen } = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, screen: document.documentElement.clientWidth }));
  expect(content, "page is wider than the screen").toBeLessThanOrEqual(screen);
}
