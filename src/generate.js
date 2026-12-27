// Builds daily puzzles from the cast data. Used by scripts/build-puzzles.mjs and the
// tests; the browser never runs this, it only reads the finished puzzles.
//
// A puzzle is two well-known actors who have never shared a film. It's only accepted if:
//   - they can be linked in 2 films (with thousands of films, nearly every pair can)
//   - there are at least MIN_WAYS well-billed actors to go through, so it never hangs on
//     one obscure link; every third day is harder, with fewer of them than most pairs have
//   - neither actor was in a puzzle in the last ACTOR_GAP days

import { mulberry32, distances } from "./core.js";

export const ACTOR_GAP = 40;
export const MIN_WAYS = 3;
const BILLED = 10; // cast places that count towards MIN_WAYS
export const PREVIEW_COUNT = 7;

const TOP = 4; // billing that counts as a leading part
const MIN_LEADS = 4; // leading parts an actor needs, in live-action core films

/** Famous actors: enough leading live-action parts in the Missing Vowels films. */
export function stars(casts) {
  const leads = new Map();
  for (const f of casts) if (f.core && !f.animated) {
    for (const [id] of f.cast.slice(0, TOP)) leads.set(id, (leads.get(id) ?? 0) + 1);
  }
  return [...leads].filter(([, n]) => n >= MIN_LEADS).map(([id]) => id).sort((a, b) => a - b);
}

const PAR = 2;

/** Every third day is a harder one. */
export const isHard = (n) => n % 3 === 0;

/** How many different actors link a and b in two films, counting only well-billed parts. */
export function waysThrough(graph, a, b) {
  const near = (id) => new Set(graph.filmsOf.get(id).flatMap((f) => f.cast.slice(0, BILLED)));
  const nb = near(b);
  return [...near(a)].filter((id) => id !== a && id !== b && nb.has(id)).length;
}

/** Deal puzzle n, avoiding the actors in `avoid`. */
export function dealPuzzle(graph, pool, n, avoid = new Set()) {
  const rand = mulberry32(0xc057a2 + n * 7919);
  const free = pool.filter((id) => !avoid.has(id) && graph.filmsOf.has(id));
  for (let tries = 0; tries < 400; tries++) {
    const a = free[Math.floor(rand() * free.length)];
    const dist = distances(graph, a, PAR);
    const options = free.filter((b) => dist.get(b) === PAR)
      .map((b) => ({ b, ways: waysThrough(graph, a, b) }))
      .filter((o) => o.ways >= MIN_WAYS)
      .sort((x, y) => x.ways - y.ways || x.b - y.b);
    // The third of the pairs with the fewest ways through are the hard ones.
    const third = Math.ceil(options.length / 3);
    const choice = isHard(n) ? options.slice(0, third) : options.slice(third);
    if (choice.length) return { n, a, b: choice[Math.floor(rand() * choice.length)].b, par: PAR };
  }
  throw new Error(`Couldn't build puzzle ${n}`);
}

const nearby = (puzzles, n) => new Set(puzzles.filter((p) => p.n !== n && Math.abs(p.n - n) <= ACTOR_GAP).flatMap((p) => [p.a, p.b]));

/**
 * The puzzle list, extended to `count`. Existing puzzles never change, except ones from
 * firstEditable on that are marked "skip" or whose shortest route has changed because
 * new films arrived.
 */
export function extendPuzzles(puzzles, graph, pool, count, { firstEditable = 1 } = {}) {
  const out = puzzles.slice();
  const stale = (p) => p.skip || distances(graph, p.a).get(p.b) !== p.par;
  for (let i = 0; i < out.length; i++) {
    const p = out[i];
    if (p.n < firstEditable || !stale(p)) continue;
    const avoid = nearby(out, p.n);
    if (p.skip) avoid.add(p.a).add(p.b);
    out[i] = dealPuzzle(graph, pool, p.n, avoid);
  }
  for (let n = out.length + 1; n <= count; n++) out.push(dealPuzzle(graph, pool, n, nearby(out, n)));
  return out;
}

/** Practice puzzles for before launch, using pairs no early daily puzzle uses. */
export function buildPreviews(puzzles, graph, pool) {
  const avoid = new Set(puzzles.slice(0, 30).flatMap((p) => [p.a, p.b]));
  const out = [];
  for (let k = 1; k <= PREVIEW_COUNT; k++) {
    const p = dealPuzzle(graph, pool, -k, avoid);
    avoid.add(p.a).add(p.b);
    out.push(p);
  }
  return out;
}
