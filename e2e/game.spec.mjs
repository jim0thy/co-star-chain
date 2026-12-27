// Plays the game the way a player does, on the real pair of actors for the day.
import { test, expect, open, share, expectFits } from "./helpers.mjs";
import { PUZZLES } from "../src/puzzles.js";
import { FILMS, ACTORS } from "../src/graph.js";
import { buildGraph, shortestRoute, dayNumber, findFilm } from "../src/core.js";

const DAY = "2026-12-28";
const NOON = `${DAY}T12:00:00Z`;
const n = dayNumber(DAY);
const puzzle = PUZZLES.find((p) => p.n === n);
const graph = buildGraph(FILMS, ACTORS);
const route = shortestRoute(graph, puzzle.a, puzzle.b);
const title = (id) => graph.films.get(id).title;
const [first, last] = [graph.name(puzzle.a), graph.name(puzzle.b)];
// Films without the first actor, by titles that name exactly one film.
const wrong = [];
for (const f of graph.list) {
  if (wrong.length === 8) break;
  if (!f.cast.includes(puzzle.a) && findFilm(f.title, graph.list, (x) => x.cast.includes(puzzle.a)) === f) wrong.push(f.title);
}

const start = (page) => page.getByRole("button", { name: "Start today's chain" }).click();
const play = async (page, text) => {
  await page.locator("#film").fill(text);
  await page.getByRole("button", { name: "Play", exact: true }).click();
};
const pick = (page, id) => page.locator("#cast-list button").getByText(graph.name(id), { exact: true }).click();
const toast = (page) => page.locator("#toast");
const label = (page) => page.locator("#film-label");
const used = (page) => page.locator("#takes li:is(.correct, .near, .wrong)");
const solve = async (page) => {
  for (const [i, step] of route.entries()) {
    await expect(label(page)).toHaveText(`Name a film with ${graph.name(step.from)}`);
    await play(page, title(step.film));
    if (i < route.length - 1) await pick(page, step.to);
  }
};

test("the shortest chain, from the first actor to the last", async ({ page }) => {
  await open(page, NOON);
  await expect(page.locator("#puzzle-label")).toHaveText(`#${n}`);
  await start(page);
  await expect(page.locator("#chain .name")).toHaveText([first, last]);
  await expect(page.locator("#shortest")).toHaveText(`Shortest: ${route.length} films`);
  await expectFits(page);
  await solve(page);
  await expect(page.locator("#verdict")).toHaveText("takes. You can't do it in fewer.");
  await expect(page.locator("#score")).toHaveText(String(route.length));
  await expect(page.locator("#chain .name")).toHaveText([first, ...route.map((s) => graph.name(s.to))]);
  await expect(page.locator("#film-form")).toBeHidden();
  await expectFits(page);
  const lines = (await share(page)).split("\n");
  expect(lines.slice(0, 3)).toEqual([
    `Co-Star Chain #${n}  ${route.length} takes (shortest ${route.length})`, `${first} to ${last}`, `🔗 ${"🟩".repeat(route.length)}`,
  ]);
  expect(lines[3]).toMatch(/\/co-star-chain\/$/);
});

test("the chain can be shared as a picture", async ({ page, isMobile }) => {
  await open(page, NOON);
  await start(page);
  await solve(page);
  const button = page.getByRole("button", { name: "Share your chain as a picture" });
  if (isMobile) {
    await button.click();
    await expect.poll(() => page.evaluate(() => window.shared.at(-1))).toBe(`co-star-chain-${n}.png`);
  } else {
    const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
    expect(download.suggestedFilename()).toBe(`co-star-chain-${n}.png`);
    await expect(page.locator("#share-msg")).toHaveText("Picture downloaded");
  }
});

test("a wrong film uses a take; repeats and unknown films are free", async ({ page }) => {
  await open(page, NOON);
  await start(page);
  await play(page, "zzzz qqqq xxxx");
  await expect(toast(page)).toContainText("That film isn't in the game");
  await expect(used(page)).toHaveCount(0);
  await play(page, wrong[0]);
  await expect(toast(page)).toHaveText(`${first} isn't in ${wrong[0]}. 7 takes left.`);
  await play(page, wrong[0]);
  await expect(toast(page)).toHaveText(`You've already played ${wrong[0]}. Try another.`);
  await expect(used(page)).toHaveCount(1);
});

test("eight wrong films end the game and show a route", async ({ page }) => {
  await open(page, NOON);
  await start(page);
  for (const [i, film] of wrong.entries()) {
    await play(page, film);
    await expect(used(page)).toHaveCount(i + 1);
  }
  await expect(page.locator("#verdict")).toHaveText("Out of takes.");
  await expect(page.locator("#score")).toHaveText("X");
  await expect(page.locator("#route .title")).toHaveText(route.map((s) => title(s.film)));
  await expect(page.locator("#picture-share")).toBeHidden();
  expect(await share(page)).toContain(`🔗 ${"🟥".repeat(8)}`);
});

test("stepping back frees the choice but not the take", async ({ page }) => {
  await open(page, NOON);
  await start(page);
  const back = page.getByRole("button", { name: "Step back" });
  await expect(back).toBeHidden(); // nothing to step back from yet
  await play(page, title(route[0].film));
  await pick(page, route[0].to);
  await expect(label(page)).toHaveText(`Name a film with ${graph.name(route[0].to)}`);
  await back.click(); // to the cast
  await expect(page.locator("#cast")).toBeVisible();
  await back.click(); // to before the film
  await expect(label(page)).toHaveText(`Name a film with ${first}`);
  await expect(page.locator("#takes li").first()).toHaveClass("near");
});

test("the last actor is never offered as a co-star along the way", async ({ page }) => {
  await open(page, NOON);
  await start(page);
  await play(page, title(route[0].film));
  await expect(page.locator("#cast-list button").first()).toBeVisible();
  await expect(page.locator("#cast-list").getByText(first, { exact: true })).toHaveCount(0);
  await expect(page.locator("#cast-list").getByText(last, { exact: true })).toHaveCount(0);
});

test("giving up takes two taps", async ({ page }) => {
  await open(page, NOON);
  await start(page);
  await page.getByRole("button", { name: "Give up" }).click();
  await expect(page.locator("#results")).toBeHidden();
  await page.getByRole("button", { name: "Tap again to give up" }).click();
  await expect(page.locator("#verdict")).toHaveText("You gave up on this one.");
});

test("suggestions fill in a film, by tap or by keyboard", async ({ page, isMobile }) => {
  await open(page, NOON);
  await start(page);
  const input = page.locator("#film");
  const options = page.locator("#suggest").getByRole("option");
  await input.pressSequentially("star");
  await expect(options.first()).toBeVisible();
  const suggested = await options.first().locator(".t").textContent();
  if (isMobile) await options.first().tap();
  else { await input.press("ArrowDown"); await input.press("Enter"); }
  await expect(input).toHaveValue(suggested);
  await expect(page.locator("#suggest")).toBeHidden();
  await expect(used(page)).toHaveCount(0); // filled in, not yet played
});

test("a refresh keeps the chain, and at 9pm a finished one gives way to the next", async ({ page }) => {
  await open(page, `${DAY}T20:55:00Z`);
  await start(page);
  await play(page, title(route[0].film));
  await expect(page.locator("#cast")).toBeVisible();
  await page.reload();
  await expect(page.locator("#cast-label")).toHaveText(`Who from ${title(route[0].film)} next?`);
  await page.getByRole("button", { name: "Give up" }).click();
  await page.getByRole("button", { name: "Tap again to give up" }).click();
  await expect(page.locator("#countdown")).toHaveText(/^\dm \d+s$/);
  await page.clock.fastForward(6 * 60_000);
  await expect(page.locator("#puzzle-label")).toHaveText(`#${n + 1}`);
  await expect(page.locator("#start-btn")).toBeVisible();
});

test("the New Year decorations come and go on time", async ({ page }) => {
  await open(page, "2026-12-31T21:05:00Z");
  await expect(page.locator("#start-btn")).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/festive-newyear/);
  await expectFits(page);
  await page.clock.setSystemTime(new Date("2027-01-02T12:00:00Z"));
  await page.reload();
  await expect(page.locator("#start-btn")).toBeVisible();
  await expect(page.locator("html")).not.toHaveClass(/festive/);
});

test("if the puzzles ever run out, there's a practice one", async ({ page }) => {
  await open(page, "2036-06-01T12:00:00+01:00");
  await expect(page.locator("#puzzle-label")).toHaveText("Preview");
  await expect(page.locator("#preview-note")).toContainText("today's chain isn't ready");
  await start(page);
  await expect(page.locator("#chain .name")).toHaveCount(2);
});
