// Fill data/casts.json with film casts from TMDB: every film in the Missing Vowels list,
// plus TMDB's most-voted films, plus the other films of the stars the puzzles are built
// from, so the links players think of are accepted.
//
// Only films not already stored in full are fetched, so a weekly run is quick. Star ratings
// (TMDB's, out of 5) are brought up to date for every film each time.
//
//   TMDB_TOKEN=your_read_access_token node scripts/fetch-casts.mjs [options]
//   (or TMDB_API_KEY=your_v3_api_key)
//
// Options:
//   --films PATH|URL   the core film list (default: Missing Vowels' src/films.js on GitHub)
//   --total N          core and most-voted films to hold (default 2000), before the stars' others
//   --refresh-all      fetch every film again
//
// Behind an HTTPS proxy, run with NODE_USE_ENV_PROXY=1 (Node >= 22.21).

import { readFile, writeFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { stars } from "../src/generate.js";

const FILMS_URL = "https://raw.githubusercontent.com/jim0thy/movie-missing-vowels/main/src/films.js";
const DATA = new URL("../data/casts.json", import.meta.url);
export const DEPTH = 40; // cast members stored per film
const STAR_FILM_DEPTH = 15; // and for the stars' other films, to keep the download small
// Votes one of the stars' other films needs. Recent films haven't had time to collect many.
const STAR_FILM_VOTES = 500, RECENT_VOTES = 50, RECENT_YEARS = 3;
const ANIMATION = 16, DOCUMENTARY = 99; // TMDB genre ids

const token = process.env.TMDB_TOKEN;
const apiKey = process.env.TMDB_API_KEY;
const opt = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};

async function loadFilms(src = FILMS_URL) {
  let text;
  if (/^https?:/.test(src)) {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`Couldn't download the film list (${res.status}) from ${src}`);
    text = await res.text();
  } else text = await readFile(src, "utf8");
  const file = join(await mkdtemp(join(tmpdir(), "films-")), "films.mjs");
  await writeFile(file, text);
  return (await import(pathToFileURL(file).href)).FILMS;
}

async function tmdb(path, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3/${path}`);
  url.search = new URLSearchParams({ ...params, ...(apiKey && !token ? { api_key: apiKey } : {}) });
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, token ? { headers: { Authorization: `Bearer ${token}` } } : {});
    if (res.ok) return res.json();
    if (res.status === 429 && attempt < 5) { await new Promise((r) => setTimeout(r, 1000 * (attempt + 1))); continue; }
    throw new Error(`TMDB ${res.status} for ${path}: ${await res.text()}`);
  }
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: limit }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

/** TMDB's rating out of 10 as stars out of 5, to one decimal place. */
export const starsFrom = (average) => Math.round(average * 5) / 10;

/** TMDB's most-voted films, most votes first, leaving out documentaries. */
async function mostVoted(count) {
  const out = [];
  for (let page = 1; out.length < count && page <= 500; page++) {
    const { results, total_pages } = await tmdb("discover/movie", {
      sort_by: "vote_count.desc", language: "en-GB", include_adult: "false", without_genres: String(DOCUMENTARY), page: String(page),
    });
    out.push(...results.filter((r) => r.release_date).map((r) => ({
      tmdb: r.id, title: r.title, year: Number(r.release_date.slice(0, 4)), poster: r.poster_path, stars: starsFrom(r.vote_average),
    })));
    if (page >= total_pages) break;
  }
  return out;
}

/**
 * The films worth having from a star's TMDB credits: parts they played (not appearances
 * as themselves) in released, feature films with enough votes.
 */
export function starFilms(credits, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const recent = `${now.getFullYear() - RECENT_YEARS}${today.slice(4)}`;
  return credits.filter((c) => c.release_date && c.release_date <= today && !c.adult && !c.video
    && !c.genre_ids?.includes(DOCUMENTARY)
    && !/^(him|her|them)?self\b/i.test(c.character ?? "")
    && c.vote_count >= (c.release_date >= recent ? RECENT_VOTES : STAR_FILM_VOTES))
    .map((c) => ({ tmdb: c.id, title: c.title, year: Number(c.release_date.slice(0, 4)), poster: c.poster_path, stars: starsFrom(c.vote_average), votes: c.vote_count }));
}

/** A film with its cast as [id, name, photo], in billing order, each person once. */
export function entryFor(film, data, core, depth = DEPTH) {
  const seen = new Set();
  const cast = (data.credits?.cast ?? []).slice().sort((a, b) => a.order - b.order)
    .filter((c) => !seen.has(c.id) && seen.add(c.id)).slice(0, depth);
  const entry = { tmdb: film.tmdb, title: film.title, year: film.year };
  // film.title is the British title; TMDB's default (data.title) is the American one.
  const alts = film.alts ?? (data.title && data.title !== film.title ? [data.title] : []);
  if (alts.length) entry.alts = alts;
  if (film.poster) entry.poster = film.poster;
  if (core) entry.core = true;
  if (data.genres?.some((g) => g.id === ANIMATION)) entry.animated = true;
  entry.full = true;
  entry.cast = cast.map((c) => [c.id, c.name, c.profile_path ?? null]);
  return entry;
}

/**
 * Give a stored film its British title, keeping the one it had as another name for it.
 * Core films keep the title Missing Vowels uses.
 */
export function useBritishTitle(entry, title) {
  if (entry.core || !title || title === entry.title) return;
  entry.alts = [...new Set([entry.title, ...(entry.alts ?? [])])].filter((t) => t !== title);
  entry.title = title;
}

/** One film per line, so weekly changes make readable diffs. */
export const serialise = (films) => `[\n${films.map((f) => JSON.stringify(f)).join(",\n")}\n]\n`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!token && !apiKey) {
    console.error("Set TMDB_TOKEN (API Read Access Token) or TMDB_API_KEY (v3 API key).");
    process.exit(1);
  }
  const stored = JSON.parse(await readFile(DATA, "utf8"));
  const have = new Map(stored.map((f) => [f.tmdb, f]));
  const core = (await loadFilms(opt("films"))).filter((f) => f.tmdb && !f.retired);
  const coreIds = new Set(core.map((f) => f.tmdb));
  const total = Number(opt("total") ?? 2000);
  const voted = await mostVoted(total);
  const extra = voted.filter((f) => !coreIds.has(f.tmdb)).slice(0, Math.max(0, total - core.length));
  const all = [...core, ...extra];
  const todo = all.filter((f) => process.argv.includes("--refresh-all") || !have.get(f.tmdb)?.full);
  console.log(`${core.length} core films and ${extra.length} more; ${todo.length} to fetch.`);
  let failed = 0, added = 0;
  const fetchAll = async (films, depth) => {
    const fetched = await mapLimit(films, 8, async (f) => {
      try {
        return entryFor(f, await tmdb(`movie/${f.tmdb}`, { append_to_response: "credits" }), coreIds.has(f.tmdb), depth);
      } catch (e) { failed++; console.warn(`Skipped ${f.title}: ${e.message}`); return null; }
    });
    for (const f of fetched) if (f) { have.set(f.tmdb, f); added++; }
  };
  await fetchAll(todo, DEPTH);

  // The stars' other films, most-voted first (the game takes the list to be in rough order of fame).
  const people = stars([...have.values()]);
  const credits = await mapLimit(people, 8, async (id) => {
    try { return starFilms((await tmdb(`person/${id}/movie_credits`, { language: "en-GB" })).cast ?? []); } catch (e) { failed++; console.warn(`Skipped actor ${id}: ${e.message}`); return []; }
  });
  const others = [...new Map(credits.flat().map((f) => [f.tmdb, f])).values()].sort((a, b) => b.votes - a.votes);
  const missing = others.filter((f) => !have.has(f.tmdb));
  console.log(`${people.length} stars have ${others.length} films; ${missing.length} to fetch.`);
  await fetchAll(missing, STAR_FILM_DEPTH);

  // The core list wins, so a film shows the same rating here as in Missing Vowels.
  for (const f of [...others, ...voted, ...core]) if (f.stars && have.has(f.tmdb)) have.get(f.tmdb).stars = f.stars;
  // A film that joins the core list after being fetched as an extra keeps its cast.
  for (const f of have.values()) if (coreIds.has(f.tmdb)) f.core = true;
  for (const f of [...others, ...voted]) if (have.has(f.tmdb)) useBritishTitle(have.get(f.tmdb), f.title);
  // Films already stored are kept, even if they drop off TMDB's list.
  await writeFile(DATA, serialise([...have.values()]));
  console.log(`Wrote ${have.size} films to data/casts.json (${added} fetched, ${failed} failed).`);
  if (failed > (todo.length + people.length + missing.length) / 10) process.exit(1);
}
