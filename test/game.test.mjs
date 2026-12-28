import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  buildGraph, distances, shortestRoute, newGame, playFilm, pending, reached, coStars, pickCoStar, stepBack,
  giveUp, chain, shareText, dayNumber, dateOfPuzzle, puzzleDateKey, suggestFilms, LAUNCH, MAX_TAKES,
} from "../src/core.js";
import { stars, extendPuzzles, isHard, waysThrough, ACTOR_GAP, MIN_WAYS } from "../src/generate.js";
import { slimGraph } from "../scripts/build-puzzles.mjs";
import { entryFor, starsFrom, starFilms, useBritishTitle } from "../scripts/fetch-casts.mjs";
import { currentVersion, computeVersion } from "../scripts/stamp.mjs";
import { wrapText } from "../src/picture.js";
import { PUZZLES } from "../src/puzzles.js";
import { PREVIEWS } from "../src/previews.js";
import { FILMS, ACTORS } from "../src/graph.js";

const names = { 1: ["Ann"], 2: ["Bob"], 3: ["Cat"], 4: ["Dan"], 5: ["Eve"] };
const small = buildGraph([
  { tmdb: 10, title: "The Heist", year: 1999, cast: [1, 2] },
  { tmdb: 11, title: "Homecoming", year: 2005, cast: [2, 3] },
  { tmdb: 12, title: "Homecoming", year: 1950, cast: [4, 5] },
  { tmdb: 13, title: "Night Train", year: 2010, cast: [3, 4, 2] },
  { tmdb: 14, title: "Lonely Road", year: 2011, cast: [1, 5] },
], names);
const puzzle = { n: 1, a: 1, b: 4, par: 2 };
const film = (g, t) => playFilm(small, puzzle, g, t);
const pick = (g, id) => pickCoStar(small, puzzle, g, id);

test("distances and routes count films", () => {
  assert.equal(distances(small, 1).get(4), 2);
  const r = shortestRoute(small, 1, 4);
  assert.equal(r.length, 2);
  assert.equal(r[0].from, 1);
  assert.equal(r[1].to, 4);
  assert.equal(shortestRoute(small, 1, 99), null);
});

test("the sample route goes through well-billed actors", () => {
  const extras = Array.from({ length: 20 }, (_, i) => 100 + i);
  const g = buildGraph([
    { tmdb: 1, title: "Big", year: 2000, cast: [1, 3, ...extras, 2] },
    { tmdb: 2, title: "Bigger", year: 2001, cast: [4, 3, ...extras, 2] },
  ], {});
  assert.equal(shortestRoute(g, 1, 4)[0].to, 3);
});

test("name a film, pick a co-star, reach the last actor", () => {
  let r = film(newGame(), "the heist");
  assert.equal(r.result, "link");
  assert.equal(pending(r.game).film, 10);
  assert.deepEqual(coStars(small, puzzle, r.game), [2]);
  assert.equal(film(r.game, "night train").result, "ignored"); // must pick first
  const g = pick(r.game, 2);
  assert.equal(reached(g, puzzle), 2);
  r = film(g, "Night Train");
  assert.equal(r.result, "solved");
  assert.ok(r.game.solved && r.game.finished);
  assert.equal(r.game.takes.length, 2);
});

test("a wrong film uses a take; unknown films and repeats don't", () => {
  const r = film(newGame(), "night train");
  assert.equal(r.result, "wrong");
  assert.equal(r.game.takes.length, 1);
  assert.equal(film(r.game, "night train").result, "repeat");
  assert.equal(film(r.game, "a film nobody made").result, "unknown");
});

test("when two films share a title, the one with the actor counts", () => {
  const g = pick(film(newGame(), "the heist").game, 2);
  const r = film(g, "homecoming");
  assert.equal(r.film.tmdb, 11);
  const h = pick(film(newGame(), "lonely road").game, 5);
  assert.equal(film(h, "homecoming").film.tmdb, 12);
});

test("the last actor can't be picked early, nor can anyone already in the chain", () => {
  const g = film(newGame(), "the heist").game;
  assert.equal(pick(g, 1), g);
  assert.equal(pick(g, 3), g);
});

test("stepping back goes to the cast, then before the film, and never refunds a take", () => {
  let g = pick(film(newGame(), "the heist").game, 2);
  g = stepBack(g);
  assert.equal(pending(g).film, 10);
  g = stepBack(g);
  assert.equal(chain(g).length, 0);
  assert.equal(g.takes.length, 1);
  assert.equal(reached(g, puzzle), 1);
  assert.equal(stepBack(g), g);
  assert.equal(film(g, "the heist").result, "link"); // may be played again, for another take
});

test("the last take ends the game", () => {
  let g = newGame();
  for (let i = 0; i < MAX_TAKES / 2; i++) g = i ? stepBack(film(g, "lonely road").game) : stepBack(film(g, "the heist").game);
  for (let i = 0; !g.finished; i++) { assert.ok(i < MAX_TAKES); const r = film(g, "the heist"); g = r.game.finished ? r.game : stepBack(r.game); }
  assert.equal(g.takes.length, MAX_TAKES);
  assert.ok(!g.solved);
  assert.equal(film(g, "the heist").result, "ignored");
  assert.ok(giveUp(newGame()).finished);
});

test("share text names both actors and gives nothing else away", () => {
  let g = film(newGame(), "night train").game;
  g = pick(film(g, "the heist").game, 2);
  g = film(g, "night train").game;
  assert.equal(shareText(small, puzzle, g, "#1", 2, "https://x/"),
    "Co-Star Chain #1  3 takes (shortest 2)\nAnn to Dan\n🔗 🟥🟩🟩\nhttps://x/");
  assert.match(shareText(small, puzzle, giveUp(newGame()), "#1", 2), /X \(shortest 2\)/);
});

test("long names and titles wrap onto two lines in the shared picture", () => {
  const fits = (s) => s.length <= 12;
  assert.deepEqual(wrapText("Night Train", fits), ["Night Train"]);
  assert.deepEqual(wrapText("The Long Lonely Road", fits), ["The Long", "Lonely Road"]);
  assert.deepEqual(wrapText("The Long Lonely Road to Nowhere", fits), ["The Long", "Lonely Road…"]);
  assert.deepEqual(wrapText("Supercalifragilistic", fits), ["Supercalifr…"]);
});

test("fetched casts are in billing order with each person once", () => {
  const e = entryFor({ tmdb: 1, title: "T", year: 2000 }, {
    genres: [{ id: 16 }],
    credits: { cast: [{ id: 2, name: "B", order: 1 }, { id: 1, name: "A", order: 0, profile_path: "/a.jpg" }, { id: 2, name: "B", order: 5 }] },
  }, true);
  assert.deepEqual(e.cast, [[1, "A", "/a.jpg"], [2, "B", null]]);
  assert.ok(e.animated && e.core && e.full);
});

test("the stars' other films need fewer votes if they're recent", () => {
  const now = new Date("2026-12-25T12:00:00Z");
  const c = (id, release_date, vote_count, more = {}) => ({ id, title: `F${id}`, release_date, vote_count, vote_average: 7, genre_ids: [18], character: "Mike", ...more });
  const kept = starFilms([
    c(1, "2025-12-25", 60), c(2, "2025-12-25", 40), c(3, "2005-01-01", 60), c(4, "2005-01-01", 900),
    c(5, "2005-01-01", 900, { character: "Self" }), c(6, "2005-01-01", 900, { genre_ids: [99] }), c(7, "2027-06-01", 900), c(8, "", 900),
    c(9, "2005-01-01", 900, { character: "Himself (archive footage)" }),
  ], now);
  assert.deepEqual(kept.map((f) => f.tmdb), [1, 4]);
});

test("ratings are stars out of 5", () => {
  assert.equal(starsFrom(8.4), 4.2);
  assert.equal(starsFrom(7.253), 3.6);
});

test("dates: 9pm switches to the next puzzle", () => {
  assert.equal(dayNumber(LAUNCH), 1);
  assert.equal(dateOfPuzzle(1), LAUNCH);
  assert.equal(puzzleDateKey(new Date(2026, 11, 27, 20, 59)), "2026-12-27");
  assert.equal(puzzleDateKey(new Date(2026, 11, 27, 21, 0)), "2026-12-28");
});

// ---- the real data ----
const casts = JSON.parse(await readFile(new URL("../data/casts.json", import.meta.url), "utf8"));
const graph = buildGraph(FILMS, ACTORS);
const pool = stars(casts);

test("src/graph.js matches data/casts.json, and every cast member has a name", () => {
  const slim = slimGraph(casts);
  assert.deepEqual(FILMS, slim.FILMS);
  assert.deepEqual(ACTORS, slim.ACTORS);
  for (const f of FILMS) for (const id of f.cast) assert.ok(ACTORS[id]?.[0], `${f.title}: ${id}`);
});

test("puzzles are numbered in order and can be solved within the takes", () => {
  PUZZLES.forEach((p, i) => assert.equal(p.n, i + 1));
  // A newly added film can turn out to join a pair that's already been played, and published
  // puzzles never change, so only upcoming ones must need at least 2 films.
  const upcoming = dayNumber(new Date().toISOString().slice(0, 10)) + 2;
  for (const p of [...PUZZLES, ...PREVIEWS]) {
    const n = shortestRoute(graph, p.a, p.b)?.length;
    assert.ok(n >= (p.n > 0 && p.n < upcoming ? 1 : 2) && n <= 4, `${p.n}: ${n}`);
  }
});

test("new puzzles take 2 films, have several ways through and rest their actors", () => {
  const dealt = extendPuzzles([], graph, pool, 60);
  for (const p of dealt) {
    assert.equal(shortestRoute(graph, p.a, p.b).length, 2);
    assert.ok(waysThrough(graph, p.a, p.b) >= MIN_WAYS);
    for (const q of dealt) if (q.n > p.n && q.n - p.n <= ACTOR_GAP) {
      assert.ok(![q.a, q.b].some((id) => id === p.a || id === p.b), `${p.n} and ${q.n} share an actor`);
    }
  }
});

test("every third puzzle has fewer ways through", () => {
  const dealt = extendPuzzles([], graph, pool, 60);
  const mean = (list) => list.reduce((t, p) => t + waysThrough(graph, p.a, p.b), 0) / list.length;
  assert.ok(mean(dealt.filter((p) => isHard(p.n))) < mean(dealt.filter((p) => !isHard(p.n))));
});

test("puzzles can still be dealt when nearly every pair links in 2 films", () => {
  // One big party: every star shares a film with each of four well-billed hosts.
  const hosts = [-1, -2, -3, -4];
  const party = pool.flatMap((id) => hosts.map((h, i) => ({ tmdb: id * 10 + i, title: "Party", year: 2000, cast: [id, h] })));
  const dense = buildGraph([...FILMS, ...party], ACTORS);
  for (const p of extendPuzzles([], dense, pool, 30)) assert.equal(shortestRoute(dense, p.a, p.b).length, 2);
});

test("rebuilding keeps published puzzles, and replaces skipped or changed upcoming ones", () => {
  const built = extendPuzzles([], graph, pool, 12);
  const edited = built.map((p) => (p.n === 2 || p.n === 8 ? { ...p, skip: true } : p.n === 9 ? { ...p, par: 7 } : p));
  const again = extendPuzzles(edited, graph, pool, 12, { firstEditable: 5 });
  assert.deepEqual(again.slice(0, 7), edited.slice(0, 7));
  assert.ok(!again[7].skip && again[7].a !== built[7].a);
  assert.equal(again[8].par, 2);
});

test("suggestions come from every film", () => {
  assert.equal(suggestFilms("incep", FILMS)[0].title, "Inception");
});

test("the release version is stamped (run `npm run stamp`)", async () => {
  const version = await computeVersion();
  assert.deepEqual(await currentVersion(), { html: version, js: version, css: version });
});

test("suggestions: British and American spellings find the same film, even half typed", () => {
  const list = [{ tmdb: 1, title: "The Color Purple", year: 1985 }, { tmdb: 2, title: "The Favourite", year: 2018 }, { tmdb: 3, title: "The Equalizer", year: 2014 }];
  for (const q of ["the colo", "the colou", "the colour", "the colour pur", "the color pur"]) assert.deepEqual(suggestFilms(q, list).map((s) => s.title), ["The Color Purple"], q);
  assert.equal(suggestFilms("the favorite", list)[0].title, "The Favourite");
  assert.equal(suggestFilms("the equaliser", list)[0].title, "The Equalizer");
  const totoro = FILMS.find((f) => f.tmdb === 8392);
  assert.equal(totoro.title, "My Neighbour Totoro");
  assert.equal(suggestFilms("my neighbour", FILMS)[0].title, "My Neighbour Totoro");
});

test("films get their British titles, with the American one still accepted", () => {
  const e = entryFor({ tmdb: 1, title: "Licence to Wed", year: 2007 }, { title: "License to Wed", credits: { cast: [] } }, false);
  assert.deepEqual([e.title, e.alts], ["Licence to Wed", ["License to Wed"]]);
  const stored = { tmdb: 2, title: "Neighbors", year: 2014 };
  useBritishTitle(stored, "Bad Neighbours");
  useBritishTitle(stored, "Bad Neighbours"); // every week, with nothing new to do
  assert.deepEqual(stored, { tmdb: 2, title: "Bad Neighbours", year: 2014, alts: ["Neighbors"] });
  const core = { tmdb: 3, title: "Se7en", core: true };
  useBritishTitle(core, "Seven");
  assert.equal(core.title, "Se7en");
});
