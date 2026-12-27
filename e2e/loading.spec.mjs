// How the game starts, whatever mix of old and new files the browser has cached.
// (The same in every game.)
import { readFile } from "node:fs/promises";
import { test, expect, open, expectFits } from "./helpers.mjs";
import { VERSION } from "../src/version.js";

const NOON = "2026-12-28T12:00:00Z";
const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");
const loads = (page) => {
  const seen = [];
  page.on("request", (r) => { if (r.isNavigationRequest()) seen.push(new URL(r.url()).search); });
  return seen;
};
const ready = (page) => expect(page.locator("#puzzle-label")).toHaveText(/#\d+/);

test("starts without reloading, and every file it asks for exists", async ({ page }) => {
  const seen = loads(page);
  const missing = [];
  page.on("response", (r) => { if (r.status() >= 400) missing.push(r.url()); });
  await open(page, NOON);
  await ready(page);
  expect(seen).toEqual([""]);
  expect(missing).toEqual([]);
  await expectFits(page);
});

test("an old cached page reloads once and then starts", async ({ page }) => {
  const seen = loads(page);
  const old = (await read("index.html")).replace(/data-v="[^"]*"/, 'data-v="0000000000"');
  await page.route(/\/(\?.*)?$/, (route) => (seen.length > 1 ? route.fallback() : route.fulfill({ contentType: "text/html", body: old })));
  await open(page, NOON);
  await expect.poll(() => seen).toEqual(["", `?fresh=${VERSION}`]);
  await ready(page);
  await expect(page).toHaveURL(/\/$|\?g=/); // the ?fresh= is tidied away
});

test("an old cached stylesheet is fetched again and the page reloads once", async ({ page }) => {
  const seen = loads(page);
  const old = (await read("style.css")).replace(/--release: "[^"]*"/, '--release: "0000000000"');
  await page.route(/\/style\.css/, (route) => (seen.length > 1 ? route.fallback() : route.fulfill({ contentType: "text/css", body: old })));
  await open(page, NOON);
  await expect.poll(() => seen.length).toBe(2);
  await ready(page);
  expect(seen).toHaveLength(2);
});

test("an old page that stays cached still starts, without reloading for ever", async ({ page }) => {
  const seen = loads(page);
  const old = (await read("index.html")).replace(/data-v="[^"]*"/, 'data-v="0000000000"');
  await page.route(/\/(\?.*)?$/, (route) => route.fulfill({ contentType: "text/html", body: old }));
  await open(page, NOON);
  await ready(page);
  expect(seen).toHaveLength(2);
});
