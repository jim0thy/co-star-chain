// The player's finished chain as a PNG to share: the same actors and films as the silver
// screen shows, with no score. Headshots or posters that won't load are drawn as blanks.

const IMG = "https://image.tmdb.org/t/p/";
const W = 1080;
const EDGE = 48; // room around the screen
const PAD = 48; // inside the screen
const HEAD = 124;
const FOOT = 92;
const PHOTO = { w: 132, h: 198 };
const POSTER = { w: 120, h: 180 };
const LINK = 212; // height of a film's row
const GAP = 36;

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Load an image so that the canvas can still be saved; null if it can't be had in time. */
function loadImage(src) {
  return new Promise((resolve) => {
    const im = new Image();
    const timer = setTimeout(() => resolve(null), 8000);
    const done = (value) => { clearTimeout(timer); resolve(value); };
    im.crossOrigin = "anonymous";
    im.onload = () => done(im);
    im.onerror = () => done(null);
    im.src = src;
  });
}

/** Break text into lines that fit, cutting it short with "…" after the last one allowed. */
export function wrapText(text, fits, maxLines = 2) {
  const cut = (s) => {
    if (fits(s)) return s;
    let end = s.length;
    while (end > 1 && !fits(`${s.slice(0, end).trimEnd()}…`)) end--;
    return `${s.slice(0, end).trimEnd()}…`;
  };
  const words = text.split(/\s+/);
  const lines = [];
  while (words.length) {
    if (lines.length === maxLines - 1) return [...lines, cut(words.join(" "))];
    let line = words.shift();
    while (words.length && fits(`${line} ${words[0]}`)) line += ` ${words.shift()}`;
    lines.push(cut(line));
  }
  return lines;
}

/**
 * Draw a chain. `actors` are { name, photo } and `films` { title, year, stars, poster };
 * films[i] joins actors[i] to actors[i + 1]. Returns a PNG blob.
 */
export async function chainPicture({ actors, films, label, address }) {
  const words = [...actors.map((a) => a.name), ...films.map((f) => f.title), address, label].join("");
  const [photos, posters] = await Promise.all([
    Promise.all(actors.map((a) => a.photo && loadImage(`${IMG}h632${a.photo}`))),
    Promise.all(films.map((f) => f.poster && loadImage(`${IMG}w342${f.poster}`))),
    // Without the web fonts, the fallbacks in the same stacks are used.
    ...["700 40px \"Courier Prime\"", "700 40px \"Schibsted Grotesk\"", "400 40px \"Schibsted Grotesk\""]
      .map((font) => document.fonts.load(font, words).catch(() => {})),
  ]);

  const screenH = PAD * 2 + actors.length * PHOTO.h + films.length * LINK;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = HEAD + screenH + FOOT;
  const c = canvas.getContext("2d");
  const screenFont = css("--screen-font");
  const uiFont = css("--ui-font");
  const ink = css("--ink");
  const green = css("--good-ink");
  const blank = "#b9e3cc"; // as on the solved screen

  const write = (text, x, y, font, colour, align = "left") => {
    c.font = font;
    c.fillStyle = colour;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(text, x, y);
  };
  const fitsIn = (font, width) => (s) => { c.font = font; return c.measureText(s).width <= width; };
  /** An image filling a rounded box, or the blank box if there's no image. */
  const picture = (im, x, y, { w, h }) => {
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, 8);
    c.fillStyle = blank;
    c.fill();
    if (im) {
      c.clip();
      const scale = Math.max(w / im.naturalWidth, h / im.naturalHeight);
      const iw = im.naturalWidth * scale, ih = im.naturalHeight * scale;
      c.imageSmoothingQuality = "high";
      c.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    }
    c.restore();
  };

  // The room, and the lit screen in it.
  c.fillStyle = css("--room");
  c.fillRect(0, 0, W, canvas.height);
  write("CO-STAR CHAIN", EDGE, HEAD / 2 + 6, `700 46px ${screenFont}`, css("--text"));
  write(label, W - EDGE, HEAD / 2 + 6, `700 40px ${screenFont}`, css("--dusk"), "right");
  c.fillStyle = css("--good-screen");
  c.beginPath();
  c.roundRect(EDGE, HEAD, W - EDGE * 2, screenH, 14);
  c.fill();
  write(address, W / 2, canvas.height - FOOT / 2, `400 32px ${uiFont}`, css("--dusk"), "center");

  const left = EDGE + PAD;
  const right = W - EDGE - PAD;
  const textX = left + PHOTO.w + GAP;
  let y = HEAD + PAD;
  actors.forEach((actor, i) => {
    picture(photos[i], left, y, PHOTO);
    if (!photos[i]) {
      const names = actor.name.split(/\s+/);
      const initials = names[0][0] + (names.length > 1 ? names.at(-1)[0] : "");
      write(initials, left + PHOTO.w / 2, y + PHOTO.h / 2 + 4, `700 46px ${screenFont}`, green, "center");
    }
    const nameFont = `700 52px ${screenFont}`;
    const lines = wrapText(actor.name, fitsIn(nameFont, right - textX));
    lines.forEach((line, n) => write(line, textX, y + PHOTO.h / 2 + (n - (lines.length - 1) / 2) * 58, nameFont, ink));
    y += PHOTO.h;

    const film = films[i];
    if (!film) return;
    c.fillStyle = green;
    c.fillRect(left + PHOTO.w / 2 - 5, y, 10, LINK);
    picture(posters[i], right - POSTER.w, y + (LINK - POSTER.h) / 2, POSTER);
    const titleFont = `700 42px ${uiFont}`;
    const titles = wrapText(film.title, fitsIn(titleFont, right - POSTER.w - GAP - textX));
    const small = `400 34px ${uiFont}`;
    let ty = y + LINK / 2 - (titles.length * 50 + 46) / 2 + 25;
    for (const line of titles) { write(line, textX, ty, titleFont, ink); ty += 50; }
    write(String(film.year), textX, ty, small, green);
    if (film.stars) {
      const x = textX + 100;
      write("★★★★★", x, ty, small, "#a9d6bd");
      const width = c.measureText("★★★★★").width;
      c.save();
      c.beginPath();
      c.rect(x, ty - 30, width * (film.stars / 5), 60);
      c.clip();
      write("★★★★★", x, ty, small, "#c07a00");
      c.restore();
      write(film.stars.toFixed(1), x + width + 14, ty, small, green);
    }
    y += LINK;
  });

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no picture"))), "image/png"));
}
