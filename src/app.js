// Loaded by main.js. Imports carry the same ?v= version so the browser never mixes
// these files with older cached copies.
const v = new URL(import.meta.url).search;
const { PUZZLES } = await import(`./puzzles.js${v}`);
const { PREVIEWS } = await import(`./previews.js${v}`);
const { FILMS, ACTORS } = await import(`./graph.js${v}`);
const {
  puzzleDateKey, dayNumber, LAUNCH, msUntilNextPuzzle, suggestFilms, buildGraph, shortestRoute,
  newGame, chain, pending, reached, playFilm, coStars, pickCoStar, stepBack, giveUp, markOf, shareText, MAX_TAKES,
} = await import(`./core.js${v}`);

const { chainPicture } = await import(`./picture.js${v}`);
const festive = await import(`./festive.js${v}`);

const $ = (id) => document.getElementById(id);
const STORAGE_PREFIX = "co-star-chain:";
const IMG = "https://image.tmdb.org/t/p/";
const graph = buildGraph(FILMS, ACTORS);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// ---- today's puzzle ----
// Before launch (or if the list ever runs out) a practice puzzle is played instead.
const today = puzzleDateKey();
const puzzleNo = dayNumber(today);
let puzzle = PUZZLES.find((p) => p.n === puzzleNo && !p.skip);
let label = `#${puzzleNo}`;
if (!puzzle && PREVIEWS.length) {
  puzzle = PREVIEWS[((puzzleNo % PREVIEWS.length) + PREVIEWS.length) % PREVIEWS.length];
  label = "Preview";
  const launch = new Date(`${LAUNCH}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  $("preview-note").textContent = puzzleNo < 1
    ? `Preview: Co-Star Chain starts properly on ${launch}. Until then there's a practice chain each day.`
    : "Preview: today's chain isn't ready, so here's a practice one.";
  $("preview-note").hidden = false;
}
const route = puzzle && shortestRoute(graph, puzzle.a, puzzle.b);
$("puzzle-label").textContent = puzzle ? label : "";

// ---- Christmas and New Year (?festive or ?festive=newyear previews the decorations) ----
const theme = festive.festiveTheme();
if (theme) festive.decorate({ theme, caps: ["#board", ".btn.primary"], hat: ".wordmark .word" });

// ---- saved progress ----
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_PREFIX + today));
    if (s && s.a === puzzle.a && s.b === puzzle.b) return s;
  } catch {}
  return null;
}
function save() {
  try {
    localStorage.setItem(STORAGE_PREFIX + today, JSON.stringify({ a: puzzle.a, b: puzzle.b, game }));
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith(STORAGE_PREFIX) && k !== STORAGE_PREFIX + today) localStorage.removeItem(k);
    }
  } catch {}
}
const saved = puzzle && load();
let game = saved?.game ?? newGame();

// ---- drawing ----
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
/** An actor's headshot, or their initials until it loads (or if there isn't one). */
function headshot(id) {
  const photo = el("span", "photo", graph.name(id).split(/\s+/).map((w) => w[0]).filter((c, i, a) => i === 0 || i === a.length - 1).join(""));
  photo.setAttribute("aria-hidden", "true");
  if (graph.photo(id)) {
    const im = new Image();
    im.alt = "";
    im.onload = () => photo.replaceChildren(im);
    im.src = `${IMG}w185${graph.photo(id)}`;
  }
  return photo;
}
function actorRow(id) {
  const li = el("li", "actor");
  li.append(headshot(id), el("span", "name", graph.name(id)));
  return li;
}
/**
 * A film as Missing Movie Vowels shows it: title and year, star rating, any extra line;
 * poster on the right. Returns [details, poster]; a poster that doesn't load stays blank.
 */
function filmDetails(film, { linked, detail } = {}) {
  const link = (cls, text) => {
    const e = el(linked ? "a" : "span", cls, text);
    if (linked) { e.href = `https://letterboxd.com/tmdb/${film.tmdb}/`; e.target = "_blank"; e.rel = "noopener"; }
    return e;
  };
  const review = el("div", "review");
  const name = el("p", "film");
  name.append(link("title", film.title), " ", el("span", "year", film.year));
  review.append(name);
  if (film.stars) {
    const rating = el("p", "rating");
    rating.setAttribute("role", "img");
    rating.setAttribute("aria-label", `Rated ${film.stars.toFixed(1)} out of 5 on TMDB`);
    const stars = el("span", "stars", "★★★★★");
    stars.style.setProperty("--fill", `${(film.stars / 5) * 100}%`);
    rating.append(stars, film.stars.toFixed(1));
    review.append(rating);
  }
  if (detail) review.append(el("p", "detail", detail));
  const poster = link("poster-thumb");
  if (linked) poster.tabIndex = -1;
  poster.setAttribute("aria-hidden", "true");
  addPoster(poster, film);
  return [review, poster];
}
function addPoster(box, film) {
  if (!film.poster) return;
  const im = new Image();
  im.alt = "";
  im.onerror = () => im.remove();
  im.src = `${IMG}w185${film.poster}`;
  box.append(im);
}
function linkRow(film, cls = "") {
  const li = el("li", `link ${cls}`);
  li.append(el("span", "line"));
  // Films only link to Letterboxd once the game is over: its cast lists would give answers away.
  if (film) li.append(...filmDetails(film, { linked: game.finished }));
  return li;
}

function renderChain() {
  const rows = [actorRow(puzzle.a)];
  const links = chain(game);
  links.forEach((t, i) => {
    rows.push(linkRow(graph.films.get(t.film), i === links.length - 1 ? "new" : ""));
    if (t.to != null) rows.push(actorRow(t.to));
  });
  if (!game.solved) rows.push(linkRow(null, "gap"), actorRow(puzzle.b));
  $("chain").replaceChildren(...rows);
  $("board").classList.toggle("solved", game.solved);
}

const PIP = { link: "correct", undone: "near", wrong: "wrong" };
const PIP_LABEL = { link: "in the chain", undone: "stepped back", wrong: "not in the film" };
function renderTakes() {
  $("takes").replaceChildren(...Array.from({ length: MAX_TAKES }, (_, i) => {
    const t = game.takes[i];
    const li = el("li", t ? PIP[markOf(t)] : i === game.takes.length && !game.finished ? "current" : "");
    li.setAttribute("aria-label", `Take ${i + 1}: ${t ? PIP_LABEL[markOf(t)] : "not used"}`);
    return li;
  }));
  $("shortest").textContent = `Shortest: ${plural(route.length, "film")}`;
}

function render() {
  renderChain();
  renderTakes();
  const picking = pending(game);
  $("film-form").hidden = game.finished || !!picking;
  $("cast").hidden = !picking;
  $("play-actions").hidden = game.finished;
  $("back-btn").disabled = !chain(game).length;
  armGiveUp(false);
  if (picking) {
    const film = graph.films.get(picking.film);
    const options = coStars(graph, puzzle, game);
    $("cast-label").textContent = options.length ? `Who from ${film.title} next?` : `Nobody new in ${film.title} leads anywhere. Step back and try another film.`;
    $("cast-list").replaceChildren(...options.map((id) => {
      const b = el("button");
      b.type = "button";
      b.append(headshot(id), el("span", "", graph.name(id)));
      b.addEventListener("click", () => pick(id));
      const li = el("li");
      li.append(b);
      return li;
    }));
  } else $("film-label").textContent = `Name a film with ${graph.name(reached(game, puzzle))}`;
  if (game.finished) renderResults();
}

function toast(text, cls = "") {
  $("toast").textContent = text;
  $("toast").className = `feedback ${cls}`;
}

// ---- playing ----
const input = $("film");
const finePointer = () => matchMedia("(pointer: fine)").matches;
const focusInput = () => { if (!$("film-form").hidden && finePointer()) input.focus({ preventScroll: true }); };
const fillHighlighted = autocomplete(input, $("suggest"));

function update(next) {
  game = next;
  save();
  $("chain").classList.add("animate");
  render();
  focusInput();
}

function play(text) {
  const from = graph.name(reached(game, puzzle));
  const { game: next, result, film } = playFilm(graph, puzzle, game, text);
  if (result === "ignored") return;
  if (result === "unknown") return toast("That film isn't in the game, so it's a free go. Pick one from the suggestions.", "bad");
  if (result === "repeat") return toast(`You've already played ${film.title}. Try another.`, "bad");
  input.value = "";
  const left = plural(MAX_TAKES - next.takes.length, "take");
  if (next.finished) toast("");
  else if (result === "wrong") toast(`${from} isn't in ${film.title}. ${left} left.`, "bad");
  else toast(`Yes, ${from} is in ${film.title}. ${left} left.`, "good");
  update(next);
  // Sparkles from the film just linked (only while the decorations are up).
  if (result === "link" || result === "solved") {
    requestAnimationFrame(() => festive.celebrate(result === "solved" ? $("board") : $("chain").querySelector(".new"), { big: result === "solved" }));
  }
  if (result === "wrong") {
    $("board").classList.remove("shake");
    void $("board").offsetWidth;
    $("board").classList.add("shake");
  }
  if (next.finished) endOfGame();
}

function pick(id) {
  toast("");
  update(pickCoStar(graph, puzzle, game, id));
}

function endOfGame() {
  document.activeElement?.blur();
  setTimeout(() => $("results").scrollIntoView({ behavior: "smooth", block: "nearest" }), 700);
}

$("film-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (fillHighlighted()) return; // Enter on a highlighted suggestion fills it in first
  play(input.value);
});
$("back-btn").addEventListener("click", () => { toast(""); update(stepBack(game)); });

// Giving up takes two taps, so it can't happen by accident.
let armed = false;
function armGiveUp(on) {
  armed = on;
  $("give-up-btn").textContent = on ? "Tap again to give up" : "Give up";
}
$("give-up-btn").addEventListener("click", () => {
  if (!armed) return armGiveUp(true);
  toast("");
  update(giveUp(game));
  endOfGame();
});

/**
 * Suggest titles from every film in the list as the player types. Tapping one (or
 * highlighting it with the arrow keys and pressing Enter) fills the box; Play submits.
 * Returns a function that fills in the highlighted suggestion, if there is one.
 * (Same as Cast Wall and Poster Reveal.)
 */
function autocomplete(input, list) {
  let items = [];
  let active = -1;
  const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); active = -1; };
  const fill = (s) => { input.value = s.title; close(); input.focus({ preventScroll: true }); };
  const draw = () => {
    list.replaceChildren(...items.map((s, i) => {
      const li = el("li");
      li.id = `${list.id}-${i}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", i === active);
      li.append(el("span", "t", s.title), " ", el("span", "y", s.year));
      // pointerdown, so the box keeps focus (and the phone keyboard stays up).
      li.addEventListener("pointerdown", (e) => { e.preventDefault(); fill(s); });
      return li;
    }));
    list.hidden = !items.length;
    input.setAttribute("aria-expanded", String(!!items.length));
    if (active > -1) input.setAttribute("aria-activedescendant", `${list.id}-${active}`);
    else input.removeAttribute("aria-activedescendant");
  };
  input.addEventListener("input", () => {
    toast("");
    items = suggestFilms(input.value, FILMS);
    // Already typed in full: nothing left to suggest.
    if (items.length === 1 && items[0].title.toLowerCase() === input.value.trim().toLowerCase()) items = [];
    active = -1;
    draw();
  });
  input.addEventListener("keydown", (e) => {
    if (list.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = items.length;
      active = e.key === "ArrowDown" ? (active + 1) % n : active <= 0 ? n - 1 : active - 1;
      draw();
    } else if (e.key === "Escape") close();
  });
  input.addEventListener("blur", () => setTimeout(close, 100));
  return () => {
    if (list.hidden || active < 0) return false;
    fill(items[active]);
    return true;
  };
}

// ---- results ----
function renderResults() {
  $("results").hidden = false;
  const n = game.takes.length;
  const best = route.length;
  $("score").textContent = game.solved ? n : "X";
  $("verdict").textContent = !game.solved ? (game.gaveUp ? "You gave up on this one." : "Out of takes.")
    : n === best ? "takes. You can't do it in fewer."
    : `takes. It can be done in ${best}.`;
  $("route-title").textContent = game.solved && chain(game).length === best ? "Another way to see it" : "A shortest route";
  const mine = new Set(chain(game).map((t) => t.film));
  // Showing the player their own route back would be no news.
  const same = game.solved && route.every((s) => mine.has(s.film));
  $("route-title").hidden = $("route").hidden = same;
  $("route").replaceChildren(...route.map((s) => {
    const li = el("li");
    li.append(...filmDetails(graph.films.get(s.film), { linked: true, detail: `${graph.name(s.from)} with ${graph.name(s.to)}` }));
    return li;
  }));
  // Drawn ahead of the tap: phones only open the share sheet straight after one.
  $("picture-share").hidden = !game.solved;
  if (game.solved) preparePicture();
  startCountdown();
}

$("share-btn").addEventListener("click", async () => {
  const text = shareText(graph, puzzle, game, label, route.length, location.href.split(/[?#]/)[0]);
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ text });
      return;
    }
    await navigator.clipboard.writeText(text);
    $("share-msg").textContent = "Copied to clipboard";
  } catch (e) {
    if (e?.name !== "AbortError") $("share-msg").textContent = text;
  }
});

// ---- the chain as a picture ----
let picture = null;
function preparePicture() {
  picture ??= chainPicture({
    actors: [puzzle.a, ...chain(game).slice(0, -1).map((t) => t.to), puzzle.b].map((id) => ({ name: graph.name(id), photo: graph.photo(id) })),
    films: chain(game).map((t) => graph.films.get(t.film)),
    label,
    address: "jim0thy.com/co-star-chain",
  }).then((blob) => new File([blob], `co-star-chain-${label.replace("#", "").toLowerCase()}.png`, { type: "image/png" }));
  picture.catch(() => { picture = null; }); // so the next tap tries again
  return picture;
}
$("picture-btn").addEventListener("click", async () => {
  const say = (text) => { $("share-msg").textContent = text; };
  say("");
  try {
    const file = await preparePicture();
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
    const a = el("a");
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    say("Picture downloaded");
  } catch (e) {
    if (e?.name === "AbortError") return; // closed the share sheet
    say(e?.name === "NotAllowedError" ? "Your picture is ready. Tap again to share it." : "Couldn't make the picture. Please try again.");
  }
});

// ---- 9pm reset ----
let countdownTimer = null;
function startCountdown() {
  const tick = () => {
    const ms = msUntilNextPuzzle();
    const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
    $("countdown").textContent = h ? `${h}h ${m}m` : m ? `${m}m ${s}s` : `${s}s`;
  };
  tick();
  clearInterval(countdownTimer);
  countdownTimer = setInterval(tick, 1000);
}
// If the page stays open past 9pm before starting or after finishing, load the new chain.
setInterval(() => {
  if (puzzleDateKey() !== today && (!game.takes.length || game.finished)) location.reload();
}, 15000);

// ---- boot ----
function show(name) {
  for (const s of ["intro", "play"]) $(`screen-${s}`).hidden = s !== name;
  document.body.dataset.screen = name;
  window.scrollTo(0, 0);
}
function start() {
  show("play");
  save();
  render();
  focusInput();
}
$("start-btn").addEventListener("click", start);
if (!route) {
  show("intro");
  $("preview-note").textContent = "The first chains are on their way. Check back soon.";
  $("preview-note").hidden = false;
  $("start-btn").hidden = true;
} else if (saved) start();
else show("intro");
