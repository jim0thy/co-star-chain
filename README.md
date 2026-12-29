# Co-Star Chain: a daily film link puzzle

Every day there are two actors who have never shared a film. Link them through their co-stars, in as few films as you can.

It's a sister to [Missing Movie Vowels](https://github.com/jim0thy/movie-missing-vowels), [Cast Wall](https://github.com/jim0thy/cast-wall), [Poster Reveal](https://github.com/jim0thy/poster-reveal) and [Release Order](https://github.com/jim0thy/release-order), with casts from [TMDB](https://www.themoviedb.org/).

## How to play

- **Name a film** the current actor is in. If they're in it, you see its cast. **Pick a co-star**, then name one of their films. Name a film the last actor is in too and the chain is complete.
- **Eight takes.** Every film you play uses one, right or wrong. Your score is the takes you used, so fewer is better. The shortest possible number of films is shown from the start.
- **Free goes.** A title that isn't in the game, or a film already in the chain or already tried from the same actor, costs nothing.
- **Stepping back** lets you pick a different co-star, or a different film. The take stays spent.
- **Voice parts count.** So do small ones, if they're in the cast data.
- **Sharing.** 🟩 a film in the chain, 🟨 one you stepped back from, 🟥 one the actor wasn't in.
- **Sharing your chain.** Once it's solved, the chain can also be shared (or on a computer, downloaded) as a PNG with its headshots and posters. It has no score on it, and it does show the answer. `src/picture.js` draws it.
- **Same pair for everyone**, new at 9pm local time. Progress is saved in `localStorage`.
- **Before launch** (and if the puzzles ever run out), the game plays a practice chain from `src/previews.js`.

## Run locally

```sh
npm start          # serves on http://localhost:3000
npm test
```

`npm test` checks the rules and the data, and needs nothing installed. `npm run test:browser` plays the real page in desktop Chrome, Android Chrome and iPhone Safari (once first: `npm install && npx playwright install`). The browser tests are in `e2e/`; they never touch the internet.

Both run on every pull request and every change to `main` (`.github/workflows/test.yml`). With Settings → Pages → Source set to "GitHub Actions", the site is only published if they pass.

After changing any site file, run `npm run stamp` so browsers don't mix old and new files (`npm test` fails if you forget).

## How the puzzles are made

- `scripts/fetch-casts.mjs` keeps `data/casts.json`: the films in the Missing Vowels list (marked `core`) plus TMDB's most-voted films, 2,000 in all, with up to 40 cast members each, then the other films of the actors the puzzles use (500 votes or more, or 50 if they came out in the last 3 years) with up to 15 cast members each. Every film has TMDB's star rating and its British title, with the American one kept as another name for it. The repo starts with Cast Wall's data, which has the core films and only their top 10 cast. The first run of the fetch replaces that with the full casts.
- `scripts/build-puzzles.mjs` keeps `src/puzzles.js` 4 weeks ahead and writes [PUZZLES.md](PUZZLES.md), the upcoming puzzles with a shortest route for each. It also writes `src/previews.js` and `src/graph.js`, the slim cast data the browser uses.
- The two actors always come from those with at least 4 leading (top 4) parts in live-action core films. They can always be linked in 2 films, through at least 3 well-billed actors. Every third day is harder: a pair with fewer of those links than most. An actor rests for 40 days after appearing. The rules are in `src/generate.js`.

**Puzzles are append-only.** To pull an upcoming puzzle, add `"skip": true` to it in `src/puzzles.js`; the next build replaces it (only puzzles at least 2 days ahead). An upcoming puzzle is also dealt again if new films have changed its shortest route.

Puzzle #1 is `LAUNCH` in `src/core.js`.

## Christmas and New Year

`src/festive.js` puts up decorations from 23 to 26 December and from 9pm on New Year's Eve to 9pm on New Year's Day. It's shared with the home page and the other games, so keep the copies identical. Add `?festive` or `?festive=newyear` to the address to preview them.

## Updating

`.github/workflows/update-puzzles.yml` runs every Monday (and by hand from the Actions tab). It needs a repository secret called `TMDB_TOKEN` holding your TMDB API Read Access Token (Settings → Secrets and variables → Actions).

To run it locally:

```sh
TMDB_TOKEN=your_read_access_token npm run fetch-casts
npm run build-puzzles
npm run stamp
npm test
```

Behind an HTTPS proxy, run with `NODE_USE_ENV_PROXY=1`.

This product uses the TMDB API but is not endorsed or certified by TMDB.

## Design

The game uses the shared Auditorium design system ([specimen](https://jim0thy.com/ds/), [source](https://github.com/jim0thy/jim0thy.github.io/tree/master/ds)). `auditorium.css` is a copy of it; `npm run sync-style` updates the copy. Keep `style.css` to this game's own screen and wordmark moment.
