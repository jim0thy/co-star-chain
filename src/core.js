// Pure game logic shared by the browser app, the scripts and the tests.

/** Puzzle #1. Puzzles are built ahead from this date; change it only before launch. */
export const LAUNCH = "2026-12-26";

/** Each day's puzzle starts at 9pm the evening before, in the player's local time. */
export const RESET_HOUR = 21;

const DAY_MS = 86400000;

/** Strip accents: "Léon" -> "Leon". */
export function stripAccents(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Local calendar date as "YYYY-MM-DD". */
export function dateKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** The date of the puzzle being played at a given moment: from 9pm onwards, it's tomorrow's. */
export function puzzleDateKey(now = new Date()) {
  if (now.getHours() < RESET_HOUR) return dateKey(now);
  return dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
}

/** Milliseconds until the next puzzle starts (the next local 9pm). */
export function msUntilNextPuzzle(now = new Date()) {
  let next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), RESET_HOUR);
  if (next <= now) next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, RESET_HOUR);
  return next - now;
}

const utc = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Puzzle number for a "YYYY-MM-DD" date: 1 on launch day, increasing by one each day. */
export function dayNumber(key, launch = LAUNCH) {
  return Math.round((utc(key) - utc(launch)) / DAY_MS) + 1;
}

/** The "YYYY-MM-DD" date of puzzle n. */
export function dateOfPuzzle(n, launch = LAUNCH) {
  return new Date(utc(launch) + (n - 1) * DAY_MS).toISOString().slice(0, 10);
}

/** Small seeded PRNG (mulberry32), so everyone gets the same puzzle on the same day. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// ---------- film titles ----------

/**
 * Canonical forms for comparing film titles (as in Missing Vowels and Cast Wall): capitals,
 * accents and punctuation don't matter, "&" reads as "and", hyphens and slashes may be
 * typed as nothing or as a space, a leading "The" is optional and Roman numerals read as
 * numbers ("Rocky II" = "rocky 2").
 */
const ROMAN = { ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
export function answerForms(s) {
  const base = stripAccents(s).toLowerCase().replace(/\s*[&+]\s*/g, " and ");
  const tidy = (t) => t.replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim()
    .replace(/^the /, "")
    .split(" ").map((w) => ROMAN[w] ?? w).join(" ");
  return [...new Set([tidy(base.replace(/[-\/]/g, "")), tidy(base.replace(/[-\/]/g, " "))])];
}

function levenshtein(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/** Typos allowed for a title of this length (spaces ignored): none for short titles. */
const slack = (len) => (len < 5 ? 0 : len < 10 ? 1 : 2);
const digits = (s) => s.replace(/\D/g, "");

/** Whether a typed guess names this film (its title or any alternative title). */
export function titleMatches(guess, film, { exact = false } = {}) {
  const gs = answerForms(guess).filter(Boolean);
  if (!gs.length) return false;
  for (const t of [film.title, ...(film.alts ?? [])]) for (const a of answerForms(t)) for (const g of gs) {
    if (a === g) return true;
    if (exact) continue;
    const [x, y] = [a.replace(/ /g, ""), g.replace(/ /g, "")];
    if (digits(x) !== digits(y)) continue; // "Rocky 2" is never "Rocky 4"
    if (levenshtein(x, y) <= slack(x.length)) return true;
  }
  return false;
}

/**
 * The film a typed title names, or null. An exact title beats a typo. When several films
 * share the name (remakes), the one `prefer` accepts wins, so the player gets the benefit
 * of the doubt.
 */
export function findFilm(text, films, prefer = () => false) {
  if (!text.trim()) return null;
  for (const exact of [true, false]) {
    const found = films.filter((f) => titleMatches(text, f, { exact }));
    if (found.length) return found.find(prefer) ?? found[0];
  }
  return null;
}

// ---------- the cast graph ----------

/** Look-ups over src/graph.js. FILMS are in rough order of fame, most famous first. */
export function buildGraph(FILMS, ACTORS) {
  const films = new Map(FILMS.map((f, i) => [f.tmdb, { ...f, rank: i }]));
  const filmsOf = new Map();
  for (const f of films.values()) for (const id of f.cast) {
    if (!filmsOf.has(id)) filmsOf.set(id, []);
    filmsOf.get(id).push(f);
  }
  return { list: [...films.values()], films, filmsOf, name: (id) => ACTORS[id]?.[0] ?? "", photo: (id) => ACTORS[id]?.[1] ?? null };
}

/** Films needed to get from actor `from` to every actor within `max` films. */
export function distances(graph, from, max = Infinity) {
  const dist = new Map([[from, 0]]);
  let edge = [from];
  for (let d = 1; edge.length && d <= max; d++) {
    const next = [];
    for (const a of edge) for (const f of graph.filmsOf.get(a) ?? []) for (const b of f.cast) {
      if (!dist.has(b)) { dist.set(b, d); next.push(b); }
    }
    edge = next;
  }
  return dist;
}

/**
 * The best-known shortest route from a to b: [{ film, from, to }], or null if there isn't
 * one. Each step costs more the more obscure the film and the further down its cast the
 * two actors are, and the route's worst step is kept as cheap as possible. Cartoons come
 * last: voice parts make a dull answer.
 */
export function shortestRoute(graph, a, b) {
  const dist = distances(graph, b);
  if (!dist.has(a)) return null;
  const BILLING = 60; // one place down the cast list is as bad as this many films down the list
  const cost = (f, x, y) => f.rank + BILLING * Math.max(f.cast.indexOf(x), f.cast.indexOf(y)) + (f.animated ? 2 * graph.list.length : 0);
  const memo = new Map([[b, { worst: -1, steps: [] }]]);
  const best = (id) => {
    if (memo.has(id)) return memo.get(id);
    let out = null;
    for (const f of graph.filmsOf.get(id)) for (const next of f.cast) {
      if (dist.get(next) !== dist.get(id) - 1) continue;
      const rest = best(next);
      const worst = Math.max(cost(f, id, next), rest.worst);
      if (!out || worst < out.worst) out = { worst, steps: [{ film: f.tmdb, from: id, to: next }, ...rest.steps] };
    }
    memo.set(id, out);
    return out;
  };
  return best(a).steps;
}

// ---------- the game ----------

/** Every film played uses a take, whether or not the actor is in it. */
export const MAX_TAKES = 8;

/**
 * A game is { takes, finished, solved, gaveUp }. Each take is { film, from, result, to?,
 * undone? }: result is "link" (the actor is in the film) or "wrong"; `to` is the co-star
 * the player went on to; `undone` marks a link they stepped back from.
 */
export const newGame = () => ({ takes: [], finished: false, solved: false });

/** The links that make up the chain so far. */
export const chain = (game) => game.takes.filter((t) => t.result === "link" && !t.undone);

/** The film whose cast the player is choosing from, or null if they need to name a film. */
export function pending(game) {
  const last = chain(game).at(-1);
  return !game.finished && last && last.to == null ? last : null;
}

/** The actor the chain has reached. */
export const reached = (game, puzzle) => chain(game).filter((t) => t.to != null).at(-1)?.to ?? puzzle.a;

/**
 * Play a film. Returns { game, result, film }, where result is "solved", "link", "wrong",
 * or one of these, which cost nothing: "unknown" (not a film in the game), "repeat"
 * (already in the chain, or already tried from this actor) or "ignored".
 */
export function playFilm(graph, puzzle, game, text) {
  if (game.finished || pending(game) || !text.trim()) return { game, result: "ignored", film: null };
  const from = reached(game, puzzle);
  const spent = (f) => chain(game).some((t) => t.film === f.tmdb)
    || game.takes.some((t) => t.result === "wrong" && t.from === from && t.film === f.tmdb);
  const film = findFilm(text, graph.list, (f) => f.cast.includes(from) && !spent(f));
  if (!film) return { game, result: "unknown", film: null };
  if (spent(film)) return { game, result: "repeat", film };

  const take = { film: film.tmdb, from, result: film.cast.includes(from) ? "link" : "wrong" };
  const g = { ...game, takes: [...game.takes, take] };
  let result = take.result;
  if (result === "link" && film.cast.includes(puzzle.b)) {
    take.to = puzzle.b;
    g.solved = true;
    result = "solved";
  }
  if (g.solved || g.takes.length >= MAX_TAKES) g.finished = true;
  return { game: g, result, film };
}

/** Co-stars the player can go on to from the film they've just played, in billing order. */
export function coStars(graph, puzzle, game) {
  const p = pending(game);
  if (!p) return [];
  const used = new Set([puzzle.a, ...chain(game).map((t) => t.from)]);
  return graph.films.get(p.film).cast.filter((id) => !used.has(id));
}

const editLast = (game, change) => {
  const last = chain(game).at(-1);
  return { ...game, takes: game.takes.map((t) => (t === last ? { ...t, ...change } : t)) };
};

/** Go on to a co-star from the film just played. */
export function pickCoStar(graph, puzzle, game, id) {
  return coStars(graph, puzzle, game).includes(id) ? editLast(game, { to: id }) : game;
}

/**
 * Step back once: from an actor to the cast they were picked from, or from a cast to
 * before that film was played. The take stays spent.
 */
export function stepBack(game) {
  if (game.finished || !chain(game).length) return game;
  return editLast(game, pending(game) ? { undone: true } : { to: null });
}

export const giveUp = (game) => (game.finished ? game : { ...game, finished: true, gaveUp: true });

/** One square per take, for the share text and the pips. */
export const MARK = { link: "🟩", undone: "🟨", wrong: "🟥" };
export const markOf = (t) => (t.undone ? "undone" : t.result);

export function shareText(graph, puzzle, game, label, best, url = "") {
  const n = game.takes.length;
  const score = game.solved ? `${n} ${n === 1 ? "take" : "takes"} (shortest ${best})` : `X (shortest ${best})`;
  return [
    `Co-Star Chain ${label}  ${score}`,
    `${graph.name(puzzle.a)} to ${graph.name(puzzle.b)}`,
    n ? `🔗 ${game.takes.map((t) => MARK[markOf(t)]).join("")}` : "",
    url,
  ].filter(Boolean).join("\n");
}

// ---------- autocomplete ----------

/**
 * British and American spellings read as the same word, so "colour" matches "color" and
 * "licence" matches "license", whichever the title uses. Only for comparing, never shown.
 * An unfinished "colou" works too, for suggestions as you type. (Same in every game.)
 */
const SPELLINGS = [
  [/(colo|favo|neighbo|hono|humo|rumo|labo|harbo|armo|savio|behavio|flavo|glamo|vapo|parlo|endeavo|odo|vigo|valo|splendo|savo|clamo|tumo)u(?=r|$)/g, "$1"],
  [/\b(theat|cent|fib|lit|(?:kilo|centi|milli)?met|somb|spect|calib|sab|lust)re(s?)\b/g, "$1er$2"],
  [/crystall?i[sz](?=e|i|a)/g, "crystaliz"],
  [/(apolog|real|organ|recogn|critic|equal|galvan|hypnot|mesmer|woman|civil|terror|vandal|normal|special|memor|fantas|idol|immortal|agon|sympath|harmon|modern|polar|pulver|demon|author|final|summar|emphas|monopol|victim|scandal|visual|global|legal|optim|minim|maxim|util|social|energ|colon|traumat|tantal|neutral|mobil|patron|revolution)is(?=e|i|a)/g, "$1iz"],
  [/(anal|paral|catal)ys(?=e|i)/g, "$1yz"],
  [/jewellery/g, "jewelry"],
  [/(travel|cancel|marvel|level|label|model|signal|rival|duel|fuel|jewel|tunnel|counsel|quarrel|total|shovel|channel|panel)l(?=ed|ing|er|or|ous)/g, "$1"],
  [/\b(lic|def|off|pret)ence/g, "$1ense"],
  [/\bpractis/g, "practic"], [/fulfill?/g, "fulfil"], [/skillful/g, "skilful"], [/judgement/g, "judgment"],
  [/\bgrey/g, "gray"], [/\bmum(s?)\b/g, "mom$1"], [/pyjama/g, "pajama"], [/\btyre/g, "tire"],
  [/\bcos(?=y|ie)/g, "coz"], [/\bcheque/g, "check"], [/\bkerb/g, "curb"], [/plough/g, "plow"],
  [/aluminium/g, "aluminum"], [/aeroplane/g, "airplane"], [/moustache/g, "mustache"],
  [/doughnut/g, "donut"], [/sulph/g, "sulf"], [/\bsceptic/g, "skeptic"], [/manoeuvre/g, "maneuver"],
  [/catalogue/g, "catalog"], [/\bprogramme(s?)\b/g, "program$1"], [/\baxe\b/g, "ax"], [/\bwhisky/g, "whiskey"],
];
export const oneSpelling = (s) => SPELLINGS.reduce((t, [from, to]) => t.replace(from, to), s.toLowerCase());

const plain = (s) => oneSpelling(stripAccents(s).toLowerCase().replace(/\s*[&+]\s*/g, " and ").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim());

/**
 * Titles to suggest while typing a film name, from every film in the list (so the list
 * itself gives nothing away). Best first: titles that start with what's typed (with or
 * without "The"), then a word that starts with it, then anywhere in the title.
 * Returns [{ tmdb, title, year }], where title is the name that matched (an alternative
 * title if that's what was typed). (Same as Cast Wall.)
 */
export function suggestFilms(query, films, limit = 6) {
  const q = plain(query);
  if (q.length < 2) return [];
  const best = new Map();
  for (const f of films) {
    for (const name of [f.title, ...(f.alts ?? [])]) {
      const p = plain(name);
      const rank = p.startsWith(q) || p.replace(/^the /, "").startsWith(q) ? 0
        : p.split(" ").some((w) => w.startsWith(q)) ? 1
        : q.length >= 3 && p.includes(q) ? 2 : -1;
      if (rank < 0) continue;
      const cur = best.get(f.tmdb);
      if (!cur || rank < cur.rank) best.set(f.tmdb, { rank, tmdb: f.tmdb, title: name, year: f.year });
    }
  }
  return [...best.values()]
    .sort((a, b) => a.rank - b.rank || a.title.length - b.title.length || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map(({ rank, ...s }) => s);
}
