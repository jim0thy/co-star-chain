// Holiday decorations, shared by every game and the home page (keep the copies identical).
//
// Christmas (23 December to Boxing Day):
//   - a pine garland of glass fairy lights along the top, twinkling with the odd chase
//   - snow in three depths, blown by gusts and pushed aside by your pointer or finger,
//     settling into a drift along the bottom and in caps on top of chosen elements
//   - frost creeping in from the corners, a Santa hat on the wordmark
//
// New Year (9pm on New Year's Eve to 9pm on New Year's Day, with that day's puzzle):
//   - gold rope with curly ribbons and tinsel stars along the top, a party hat on the wordmark
//   - fireworks (peony, ring, willow and crackle bursts) and falling confetti
//   - on New Year's Eve, a countdown to midnight, the last ten seconds full screen,
//     then "Happy New Year" and a volley of fireworks
//
// celebrate(el): a burst of sparkles for a right answer, in the current theme.
// Dates are the visitor's own (festiveTheme). Nothing here can be clicked, and everything
// holds still for reduced motion. Add ?festive (Christmas) or ?festive=newyear to a page's
// address to see the decorations on any day.

/** Whether a "YYYY-MM-DD" date is Christmas Day. */
export const isChristmas = (key) => key.slice(5) === "12-25";

/**
 * Which decorations to show now, by the visitor's own clock: "christmas" from 23 December
 * to Boxing Day, "newyear" from 9pm on New Year's Eve to 9pm on New Year's Day, else null.
 * ?festive previews Christmas and ?festive=newyear New Year on any day.
 */
export function festiveTheme(d = new Date()) {
  const q = new URLSearchParams(location.search).get("festive");
  if (q !== null) return q === "newyear" ? "newyear" : "christmas";
  const m = d.getMonth(), day = d.getDate(), h = d.getHours();
  if (m === 11 && day >= 23 && day <= 26) return "christmas";
  if ((m === 11 && day === 31 && h >= 21) || (m === 0 && day === 1 && h < 21)) return "newyear";
  return null;
}

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const SVGNS = "http://www.w3.org/2000/svg";

// Glass colours: [light centre, body, dark rim]
const GLASS = [
  ["#ffd1d6", "#ec3b54", "#8e1023"], // red
  ["#fff3c4", "#f7c23c", "#a86d06"], // gold
  ["#d2ffe6", "#2fc27a", "#0d6a3c"], // green
  ["#d6f0ff", "#43a6f0", "#13528f"], // blue
  ["#ffe0c2", "#ff8a3d", "#a3420b"], // amber
];

const CSS = `
html.festive-christmas body { padding-top: 34px; box-sizing: border-box; }
.festive-garland { position: absolute; inset: 0 0 auto 0; height: 64px; z-index: 60; pointer-events: none; }
.festive-garland svg { display: block; width: 100%; height: 100%; overflow: visible; }
.festive-garland .glow { transform-box: fill-box; transform-origin: center; animation: festive-glow var(--d) ease-in-out var(--t) infinite; }
.festive-garland .glass { animation: festive-glass var(--d) ease-in-out var(--t) infinite; }
.festive-garland .chase .glow { animation: festive-chase .6s ease-out; }
@keyframes festive-glow { 0%, 100% { opacity: .95; } 45% { opacity: .35; } 55% { opacity: .5; } }
@keyframes festive-glass { 0%, 100% { filter: brightness(1.12) saturate(1.1); } 45% { filter: brightness(.72) saturate(.85); } }
@keyframes festive-chase { 0% { opacity: 1; transform: scale(1.6); } 100% { opacity: .9; transform: scale(1); } }
.festive-cap { position: absolute; left: 0; right: 0; top: -8px; height: 24px; z-index: 2; pointer-events: none; line-height: 0;
  filter: drop-shadow(0 1.5px 2px rgba(20,30,60,.35)); }
.festive-cap svg { display: block; overflow: visible; }
.festive-canvas { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 55; pointer-events: none; }
.festive-frost { position: fixed; inset: 0; z-index: 54; pointer-events: none; opacity: .55;
  background:
    radial-gradient(120px 90px at 0 100%, rgba(235,245,255,.55), transparent 70%),
    radial-gradient(120px 90px at 100% 100%, rgba(235,245,255,.55), transparent 70%),
    radial-gradient(90px 120px at 0 40%, rgba(235,245,255,.12), transparent 70%),
    radial-gradient(90px 120px at 100% 60%, rgba(235,245,255,.12), transparent 70%); }
.festive-frost::after { content: ""; position: absolute; inset: 0; opacity: .5;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 2.2 -1.25'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E");
  -webkit-mask-image: radial-gradient(140px 120px at 0 100%, #000, transparent), radial-gradient(140px 120px at 100% 100%, #000, transparent);
          mask-image: radial-gradient(140px 120px at 0 100%, #000, transparent), radial-gradient(140px 120px at 100% 100%, #000, transparent); }
.festive-hat { position: absolute; z-index: 3; width: .8em; left: -.16em; top: -.5em; transform: rotate(-16deg); pointer-events: none;
  filter: drop-shadow(0 .04em .05em rgba(0,0,0,.35)); animation: festive-hat .9s cubic-bezier(.2,1.5,.4,1) .4s backwards; }
@keyframes festive-hat { from { transform: translateY(-.6em) rotate(-40deg); opacity: 0; } }
.festive-badge { display: inline-flex; align-items: center; gap: 8px; margin: 0 0 16px; padding: 6px 14px 6px 8px; border-radius: 999px;
  background: linear-gradient(180deg, #23704a, #164f33); color: #fff8e6; box-shadow: inset 0 0 0 1.5px #e9c46a, 0 6px 16px -8px rgba(0,0,0,.6);
  font: 650 13px/1.2 var(--ui-font, system-ui, sans-serif); letter-spacing: .02em; }
.festive-badge svg { width: 22px; height: 22px; flex: none; }
html.festive-christmas .btn.primary { background-image: repeating-linear-gradient(-45deg, rgba(255,255,255,.09) 0 9px, transparent 9px 18px), linear-gradient(transparent, rgba(0,0,0,.08)); }
@media (prefers-reduced-motion: reduce) {
  .festive-garland .glow, .festive-garland .glass, .festive-hat { animation: none; }
}
`;

// ---------- garland ----------

function garland() {
  const box = document.createElement("div");
  box.className = "festive-garland";
  box.setAttribute("aria-hidden", "true");
  let bulbs = [];

  const draw = () => {
    const w = window.innerWidth;
    const swags = Math.max(3, Math.round(w / 130));
    const span = w / swags;
    const sag = Math.min(30, 16 + span * 0.08);
    const top = 3;
    const pt = (i, t) => { // point and slope on swag i (a quadratic curve)
      const x0 = i * span, x1 = x0 + span, cx = x0 + span / 2, cy = top + sag * 2;
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      const y = (1 - t) ** 2 * top + 2 * (1 - t) * t * cy + t * t * top;
      const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * (1 - t) * (cy - top) + 2 * t * (top - cy);
      return [x, y, Math.atan2(dy, dx)];
    };

    let defs = "";
    GLASS.forEach(([hi, mid, lo], k) => {
      defs += `<radialGradient id="fg${k}" cx="38%" cy="35%" r="75%"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient>`;
      defs += `<radialGradient id="fh${k}"><stop offset="0" stop-color="${mid}" stop-opacity=".85"/><stop offset=".35" stop-color="${mid}" stop-opacity=".35"/><stop offset="1" stop-color="${mid}" stop-opacity="0"/></radialGradient>`;
    });
    defs += `<linearGradient id="fcap" x1="0" x2="1"><stop offset="0" stop-color="#6b6f58"/><stop offset=".5" stop-color="#c9c19a"/><stop offset="1" stop-color="#5c5f4a"/></linearGradient>`;

    // Pine needles along the wire, in a few greens for depth.
    let needles = "", wire = "", glows = "", lamps = "";
    const greens = ["#1d5a37", "#2b7346", "#174a2d", "#3a8a55"];
    for (let i = 0; i < swags; i++) {
      const [sx, sy] = pt(i, 0);
      wire += `${i ? "" : `M${sx} ${sy}`} Q${i * span + span / 2} ${top + sag * 2} ${(i + 1) * span} ${top}`;
      for (let t = 0; t <= 1; t += 6 / span) {
        const [x, y, a] = pt(i, t);
        for (let k = 0; k < 5; k++) {
          const side = k % 2 ? 1 : -1;
          const ang = a + side * rnd(0.5, 1.3);
          const len = rnd(6, 11);
          const nx = x + Math.cos(ang + side * 0.9) * len, ny = y + Math.sin(ang + side * 0.9) * len * 0.8;
          needles += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${nx.toFixed(1)} ${ny.toFixed(1)}" stroke="${greens[(Math.random() * greens.length) | 0]}"/>`;
        }
      }
      // A bulb every ~34px, hanging under the wire.
      const per = Math.max(2, Math.round(span / 34));
      for (let b = 0; b < per; b++) {
        const [x, y, a] = pt(i, (b + 0.5) / per);
        const k = (i * per + b) % GLASS.length;
        const tilt = (a * 180 / Math.PI) * 0.35 + rnd(-8, 8);
        const d = rnd(2.6, 5.2).toFixed(2), t = (-rnd(0, 5)).toFixed(2);
        const tr = `translate(${x.toFixed(1)} ${(y + 2).toFixed(1)}) rotate(${tilt.toFixed(1)})`;
        glows += `<g transform="${tr}" class="bulb" style="--d:${d}s;--t:${t}s"><circle class="glow" cx="0" cy="13" r="19" fill="url(#fh${k})"/></g>`;
        lamps += `<g transform="${tr}" style="--d:${d}s;--t:${t}s">`
          + `<rect x="-3.2" y="-1" width="6.4" height="6.5" rx="1.2" fill="url(#fcap)"/>`
          + `<path class="glass" d="M0 5 C5.5 5 6.6 10 6 14 C5.3 18.5 2.2 22.5 0 24 C-2.2 22.5 -5.3 18.5 -6 14 C-6.6 10 -5.5 5 0 5Z" fill="url(#fg${k})"/>`
          + `<ellipse cx="-2.2" cy="10.5" rx="1.4" ry="3" fill="#fff" opacity=".7" transform="rotate(18 -2.2 10.5)"/></g>`;
      }
    }

    box.innerHTML = `<svg xmlns="${SVGNS}" viewBox="0 0 ${w} 64" preserveAspectRatio="none"><defs>${defs}</defs>`
      + `<g>${glows}</g>`
      + `<path d="${wire}" fill="none" stroke="#0c2416" stroke-width="2.4"/>`
      + `<g stroke-width="1.6" stroke-linecap="round" opacity=".95">${needles}</g>`
      + `<path d="${wire}" fill="none" stroke="#2c6b44" stroke-width=".8" stroke-dasharray="3 5" opacity=".7"/>`
      + `<g>${lamps}</g></svg>`;
    bulbs = [...box.querySelectorAll("g.bulb")];
  };

  // Every so often a ripple of light runs along the string.
  const chase = () => {
    if (!still() && !document.hidden) {
      const fwd = Math.random() < 0.5;
      bulbs.forEach((g, i) => setTimeout(() => {
        g.classList.remove("chase"); void g.getBoundingClientRect(); g.classList.add("chase");
      }, (fwd ? i : bulbs.length - i) * 45));
    }
    setTimeout(chase, rnd(7000, 12000));
  };

  draw();
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(draw, 150); });
  setTimeout(chase, 2500);
  return box;
}

// ---------- caps of snow on top of chosen elements ----------
//
// Each cap is an SVG inside its element, so it scrolls with it exactly. (Drawn on the fixed
// canvas instead, they lagged a frame behind the page and jittered while scrolling.)

let capCount = 0;

function capSvg(el, cap) {
  const w = el.offsetWidth, hgt = el.offsetHeight;
  if (w < 30) { cap.innerHTML = ""; return; }
  if (!cap.shape) {
    cap.shape = {
      wob: lumpy(rnd(0, 100)),
      drips: Array.from({ length: 2 + ((Math.random() * 3) | 0) }, () => ({ at: rnd(0.12, 0.88), len: rnd(3, 8), r: rnd(1.8, 3) })),
      id: `fcg${++capCount}`,
    };
  }
  const { wob, drips, id } = cap.shape;
  const radius = Math.min(14, hgt / 2);
  const x0 = radius * 0.35, x1 = w - radius * 0.35, y = 9.5; // y: the element's top edge, 8px down the SVG plus a little
  let d = `M${x0.toFixed(1)} ${y + 2}`;
  for (let x = x0; x <= x1; x += 3) {
    const edge = Math.min(1, (x - x0) / 14, (x1 - x) / 14);
    d += `L${x.toFixed(1)} ${(y - (3.5 + wob(x) * 2.2) * edge - 1).toFixed(1)}`;
  }
  d += `L${x1.toFixed(1)} ${y + 2.5}`;
  for (let x = x1; x >= x0; x -= 3) { // the underside, with drips
    let dy = 2.5 + Math.max(0, wob(x * 1.7)) * 1.5;
    for (const dr of drips) {
      const dx = (x - w * dr.at) / (dr.r * 1.6);
      if (Math.abs(dx) < 1) dy += dr.len * Math.cos(dx * Math.PI / 2);
    }
    d += `L${x.toFixed(1)} ${(y + dy).toFixed(1)}`;
  }
  cap.innerHTML = `<svg xmlns="${SVGNS}" width="${w}" height="24" viewBox="0 0 ${w} 24"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dbe7f5"/></linearGradient></defs><path d="${d}Z" fill="url(#${id})"/></svg>`;
}

function snowCaps(selectors) {
  if (!selectors.length) return;
  const sizes = new ResizeObserver((entries) => {
    for (const e of entries) {
      const cap = e.target.querySelector(":scope > .festive-cap");
      if (cap) capSvg(e.target, cap);
    }
  });
  const attach = () => {
    for (const sel of selectors) for (const el of document.querySelectorAll(sel)) {
      if (el.querySelector(":scope > .festive-cap")) continue;
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      const cap = el.__festiveCap ?? document.createElement("span"); // reuse, so a re-rendered element keeps its shape
      el.__festiveCap = cap;
      cap.className = "festive-cap";
      cap.setAttribute("aria-hidden", "true");
      el.append(cap);
      capSvg(el, cap);
      sizes.observe(el);
    }
  };
  attach();
  // Pages re-render (the wall redraws its tiles, buttons change their text): put caps back
  // before the next paint.
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => { queued = false; attach(); });
  }).observe(document.body, { childList: true, subtree: true });
}

// ---------- snow, drift and sparkles (one canvas) ----------

function sprite(size, paint) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  paint(c.getContext("2d"), size);
  return c;
}

// On a light page, white snow needs a cool blue edge to show up.
const softFlake = (light) => sprite(64, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.35, "rgba(255,255,255,.85)");
  if (light) r.addColorStop(0.6, "rgba(120,150,195,.45)");
  r.addColorStop(1, light ? "rgba(120,150,195,0)" : "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, s, s);
});

const crystalFlake = (light) => sprite(64, (g, s) => {
  g.translate(s / 2, s / 2);
  g.strokeStyle = "#fff";
  g.lineCap = "round";
  g.shadowColor = light ? "rgba(60,95,150,.95)" : "rgba(190,220,255,.9)";
  g.shadowBlur = light ? 2.5 : 3;
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3);
    g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -26); g.stroke();
    g.lineWidth = 1.8;
    for (const [y, l] of [[-10, 7], [-18, 5]]) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(-l, y - l); g.moveTo(0, y); g.lineTo(l, y - l); g.stroke();
    }
  }
  g.beginPath(); g.arc(0, 0, 3, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill();
});
const CRYSTAL = crystalFlake(false);

const STAR = sprite(64, (g, s) => {
  g.translate(s / 2, s / 2);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 30);
  r.addColorStop(0, "rgba(255,248,214,1)");
  r.addColorStop(0.25, "rgba(255,214,102,.9)");
  r.addColorStop(1, "rgba(255,190,60,0)");
  g.fillStyle = r;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, l = i % 2 ? 7 : 30;
    g.lineTo(Math.cos(a) * l, Math.sin(a) * l);
  }
  g.closePath();
  g.fill();
});

// A seeded wobble, so a cap or a drift keeps its shape from frame to frame.
const lumpy = (seed) => (x) => Math.sin(x * 0.09 + seed) * 0.5 + Math.sin(x * 0.23 + seed * 2.1) * 0.3 + Math.sin(x * 0.041 + seed * 0.7) * 0.6;

function weather(light) {
  const SOFT = softFlake(light), FLAKE = light ? crystalFlake(true) : CRYSTAL;
  const canvas = document.createElement("canvas");
  canvas.className = "festive-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const g = canvas.getContext("2d");
  let w = 0, h = 0, dpr = 1;
  const flakes = [];
  let drift = []; // drift height per 4px column
  const COL = 4, DRIFT_MAX = 20, driftWob = lumpy(1);
  const bursts = [];
  const pointer = { x: -999, y: -999, vx: 0, vy: 0, t: -1e9 };
  let gust = 0, gustTarget = 0, time = 0;

  const newFlake = (anywhere) => {
    const z = Math.random() ** 1.6; // 0 far .. 1 near; most are far
    const near = z > 0.96; // a few big, soft out-of-focus flakes right in front
    return {
      x: rnd(-20, w + 20), y: anywhere ? rnd(-20, h) : rnd(-60, -10), z,
      r: near ? rnd(7, 12) : 0.7 + z * 3.2,
      vy: 0.25 + z * 1.15 + rnd(0, 0.25),
      vx: 0, sway: rnd(0, 6.3), swaySpeed: rnd(0.008, 0.02),
      a: near ? rnd(0.22, 0.32) : 0.35 + z * 0.55,
      crystal: !near && z > 0.62 && Math.random() < 0.55,
      rot: rnd(0, 6.3), spin: rnd(-0.02, 0.02),
      near,
    };
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.round(Math.min(170, Math.max(50, (w * h) / 7000)));
    while (flakes.length < want) flakes.push(newFlake(true));
    flakes.length = want;
    const cols = Math.ceil(w / COL) + 1;
    const wob = lumpy(3.3);
    const old = drift;
    drift = Array.from({ length: cols }, (_, i) => old[i] ?? Math.max(3, 9 + wob(i * COL) * 5));
  };

  const paintDrift = () => {
    g.save();
    const grad = g.createLinearGradient(0, h - DRIFT_MAX - 6, 0, h);
    grad.addColorStop(0, "#ffffff"); grad.addColorStop(1, "#cddcf0");
    g.beginPath();
    g.moveTo(0, h);
    for (let i = 0; i < drift.length; i++) g.lineTo(i * COL, h - drift[i]);
    g.lineTo(w, h);
    g.closePath();
    g.shadowColor = "rgba(20,30,60,.4)"; g.shadowBlur = 8; g.shadowOffsetY = -1;
    g.fillStyle = grad;
    g.fill();
    g.restore();
    for (let i = 3; i < drift.length; i += 11) { // glints on the surface
      const tw = Math.sin(time * 0.05 + i * 1.7);
      if (tw > 0.85) {
        g.globalAlpha = (tw - 0.85) * 6;
        g.drawImage(STAR, i * COL - 5, h - drift[i] - 5, 10, 10);
      }
    }
    g.globalAlpha = 1;
  };

  const land = (x, amount) => {
    const i = Math.round(x / COL);
    for (let k = -3; k <= 3; k++) {
      const j = i + k;
      if (j >= 0 && j < drift.length) drift[j] = Math.min(DRIFT_MAX + driftWob(j * COL) * 3, drift[j] + amount * (1 - Math.abs(k) / 4));
    }
  };

  const step = () => {
    time++;
    // wind: a slow drift plus the odd gust
    if (Math.random() < 0.002) gustTarget = rnd(-1.6, 1.6);
    gust += (gustTarget - gust) * 0.01;
    gustTarget *= 0.995;
    const wind = Math.sin(time * 0.0017) * 0.35 + gust;
    const pushing = performance.now() - pointer.t < 400;
    for (const f of flakes) {
      f.sway += f.swaySpeed;
      f.rot += f.spin;
      f.vx += ((wind * (0.4 + f.z) + Math.sin(f.sway) * 0.35) - f.vx) * 0.04;
      if (pushing) {
        const dx = f.x - pointer.x, dy = f.y - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < 110 * 110) {
          const k = (1 - Math.sqrt(d2) / 110) * 0.25;
          f.vx += pointer.vx * k * 0.15 + (dx / 110) * k * 2;
          f.y += (dy / 110) * k * 2;
        }
      }
      f.x += f.vx;
      f.y += f.vy;
      if (f.x < -30) f.x = w + 25; else if (f.x > w + 30) f.x = -25;
      const col = Math.round(f.x / COL);
      if (!f.near && f.z > 0.25 && col >= 0 && col < drift.length && f.y > h - drift[col]) {
        land(f.x, f.r * 0.12);
        Object.assign(f, newFlake(false));
      } else if (f.y > h + 20) Object.assign(f, newFlake(false));
    }
    // The drift settles a little over time, so it never buries the page.
    for (let i = 0; i < drift.length; i++) drift[i] = Math.max(3, drift[i] - 0.0016);
    for (const b of bursts) {
      b.vy += b.grav; b.vx *= 0.985; b.vy *= 0.985;
      b.x += b.vx; b.y += b.vy; b.rot += b.spin; b.life -= b.decay;
    }
    for (let i = bursts.length - 1; i >= 0; i--) if (bursts[i].life <= 0) bursts.splice(i, 1);
  };

  const paint = () => {
    g.clearRect(0, 0, w, h);
    for (const f of flakes) {
      g.globalAlpha = f.a;
      const s = f.r * 2;
      if (f.crystal) {
        g.save(); g.translate(f.x, f.y); g.rotate(f.rot);
        g.drawImage(FLAKE, -s * 1.3, -s * 1.3, s * 2.6, s * 2.6);
        g.restore();
      } else g.drawImage(SOFT, f.x - s, f.y - s, s * 2, s * 2);
    }
    g.globalAlpha = 1;
    paintDrift();
    for (const b of bursts) {
      g.globalAlpha = Math.max(0, Math.min(1, b.life * 1.6));
      const s = b.size * (0.6 + b.life * 0.4);
      if (b.kind === "dot") { g.fillStyle = b.color; g.beginPath(); g.arc(b.x, b.y, s / 3, 0, 6.3); g.fill(); continue; }
      g.save(); g.translate(b.x, b.y); g.rotate(b.rot);
      g.drawImage(b.kind === "star" ? STAR : CRYSTAL, -s / 2, -s / 2, s, s);
      g.restore();
    }
    g.globalAlpha = 1;
  };

  const loop = () => { step(); paint(); requestAnimationFrame(loop); };

  resize();
  window.addEventListener("resize", () => { resize(); if (still()) paint(); });
  const track = (e) => {
    const now = performance.now(), dt = Math.max(16, now - pointer.t);
    if (now - pointer.t < 200) { pointer.vx = ((e.clientX - pointer.x) / dt) * 16; pointer.vy = ((e.clientY - pointer.y) / dt) * 16; }
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = now;
  };
  window.addEventListener("pointermove", track, { passive: true });
  window.addEventListener("pointerdown", track, { passive: true });

  if (still()) paint();
  else requestAnimationFrame(loop);

  return {
    canvas,
    burst(x, y, big) {
      if (still()) return;
      const n = big ? 90 : 34;
      const colors = ["#ec3b54", "#2fc27a", "#f7c23c", "#ffffff"];
      for (let i = 0; i < n; i++) {
        const a = rnd(-Math.PI, 0) + rnd(-0.4, 0.4), sp = rnd(2, big ? 10 : 7);
        const kind = i % 3 === 0 ? "star" : i % 3 === 1 ? "crystal" : "dot";
        bursts.push({
          x: x + rnd(-10, 10), y: y + rnd(-6, 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
          grav: kind === "dot" ? 0.18 : 0.1, rot: rnd(0, 6.3), spin: rnd(-0.15, 0.15),
          size: kind === "dot" ? rnd(6, 10) : rnd(12, big ? 26 : 20), kind, color: colors[i % colors.length],
          life: 1, decay: rnd(0.011, 0.02),
        });
      }
    },
  };
}

// ---------- New Year: streamers, fireworks, confetti and a countdown to midnight ----------

const NY_COLOURS = ["#f7c948", "#e8eef7", "#ff5d8f", "#4fd1c5", "#a78bfa", "#ff9f43"];

const NY_CSS = `
html.festive-newyear body { padding-top: 34px; box-sizing: border-box; }
.festive-streamers { position: absolute; inset: 0 0 auto 0; height: 70px; z-index: 60; pointer-events: none; overflow: visible; }
.festive-streamers svg { display: block; width: 100%; height: 100%; overflow: visible; }
.festive-streamers .ribbon { transform-box: fill-box; transform-origin: 50% 0; animation: festive-sway var(--d) ease-in-out var(--t) infinite alternate; }
@keyframes festive-sway { from { transform: rotate(-5deg); } to { transform: rotate(5deg); } }
.festive-countdown { position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); z-index: 61; pointer-events: none;
  padding: 8px 16px; border-radius: 999px; background: rgba(20,14,34,.82); color: #fff6dc; box-shadow: inset 0 0 0 1.5px #f7c948, 0 10px 24px -10px rgba(0,0,0,.7);
  font: 650 14px/1.2 var(--ui-font, system-ui, sans-serif); font-variant-numeric: tabular-nums; white-space: nowrap; backdrop-filter: blur(4px); }
.festive-countdown b { color: #f7c948; }
.festive-big { position: fixed; inset: 0; z-index: 62; display: grid; place-items: center; pointer-events: none; text-align: center;
  color: #fff6dc; text-shadow: 0 0 24px rgba(247,201,72,.9), 0 4px 0 rgba(0,0,0,.35); font: 800 min(38vw, 260px)/1 var(--screen-font, "Courier Prime", monospace); }
.festive-big > span { display: inline-block; padding: .06em .3em .1em; border-radius: .18em; background: rgba(20,14,34,.72); box-shadow: 0 20px 60px -20px rgba(0,0,0,.6); backdrop-filter: blur(3px); }
.festive-big.pop { animation: festive-pop .9s cubic-bezier(.2,1.4,.4,1) both; }
@keyframes festive-pop { 0% { transform: scale(.4); opacity: 0; } 30% { transform: scale(1.08); opacity: 1; } 100% { transform: scale(1); opacity: .9; } }
.festive-big.hello { font-size: min(13vw, 96px); line-height: 1.05; animation: festive-hello 6s ease-out both; }
.festive-big.hello small { display: block; font-size: .42em; letter-spacing: .3em; margin-top: .3em; color: #f7c948; }
@keyframes festive-hello { 0% { transform: scale(.6); opacity: 0; } 8% { transform: scale(1.05); opacity: 1; } 75% { opacity: 1; } 100% { opacity: 0; transform: scale(1.02); } }
html.festive-newyear .btn.primary { background-image: linear-gradient(110deg, transparent 30%, rgba(255,240,190,.35) 45%, transparent 60%); background-size: 260% 100%; animation: festive-sheen 3.2s ease-in-out infinite; }
@keyframes festive-sheen { 0% { background-position: 100% 0; } 60%, 100% { background-position: -60% 0; } }
.festive-hat.party { width: .6em; left: .02em; top: -.5em; transform: rotate(-12deg); }
.festive-badge.newyear { background: linear-gradient(180deg, #3d3172, #231c42); color: #fff6dc; box-shadow: inset 0 0 0 1.5px #f7c948, 0 6px 16px -8px rgba(0,0,0,.6); }
@media (prefers-reduced-motion: reduce) {
  .festive-streamers .ribbon, html.festive-newyear .btn.primary, .festive-big { animation: none; }
}
`;

function streamers() {
  const box = document.createElement("div");
  box.className = "festive-streamers";
  box.setAttribute("aria-hidden", "true");
  const draw = () => {
    const w = window.innerWidth;
    let out = "", defs = "";
    NY_COLOURS.forEach((c, k) => {
      defs += `<linearGradient id="fs${k}" x1="0" x2="1"><stop offset="0" stop-color="${c}"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
    });
    // A gold rope along the top, with curly ribbons and a few tinsel stars hanging from it.
    let rope = "M0 4";
    for (let x = 0; x <= w; x += 40) rope += ` Q${x + 20} 14 ${x + 40} 4`;
    for (let x = 12; x < w; x += rnd(26, 40)) {
      const k = (Math.random() * NY_COLOURS.length) | 0;
      const len = rnd(26, 58), amp = rnd(4, 7), turns = len / rnd(9, 13);
      let d = `M0 0`;
      for (let i = 1; i <= 24; i++) { const t = i / 24; d += ` L${(Math.sin(t * turns * Math.PI * 2) * amp).toFixed(1)} ${(t * len).toFixed(1)}`; }
      const dur = rnd(2.2, 4).toFixed(2), del = (-rnd(0, 4)).toFixed(2);
      out += `<g transform="translate(${x.toFixed(1)} ${(4 + Math.sin(x / 40 * Math.PI * 2) * 2 + 5).toFixed(1)})"><path class="ribbon" style="--d:${dur}s;--t:${del}s" d="${d}" fill="none" stroke="url(#fs${k})" stroke-width="3.2" stroke-linecap="round"/></g>`;
    }
    for (let x = 30; x < w; x += rnd(120, 200)) {
      const y = rnd(16, 34);
      out += `<line x1="${x}" y1="8" x2="${x}" y2="${y}" stroke="#f7c948" stroke-width="1"/><path transform="translate(${x} ${y + 6}) scale(.9)" d="M0-7 2-2 7-2 3 1 5 7 0 3-5 7-3 1-7-2-2-2Z" fill="#f7c948" stroke="#fff3c4" stroke-width=".6"/>`;
    }
    box.innerHTML = `<svg xmlns="${SVGNS}" viewBox="0 0 ${w} 70" preserveAspectRatio="none"><defs>${defs}</defs>${out}<path d="${rope}" fill="none" stroke="#d9a520" stroke-width="2.6"/><path d="${rope}" fill="none" stroke="#fff3c4" stroke-width=".9" stroke-dasharray="2 4"/></svg>`;
  };
  draw();
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(draw, 150); });
  return box;
}

const SPARK = sprite(32, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.25, "rgba(255,255,255,.9)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, s, s);
});

/** Fireworks and falling confetti on one canvas. */
function fireworks(light) {
  const canvas = document.createElement("canvas");
  canvas.className = "festive-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const g = canvas.getContext("2d");
  let w = 0, h = 0;
  const rockets = [], sparks = [], confetti = [], extras = [];
  let nextLaunch = 0, frame = 0;
  // Tinted copies of the spark sprite, one per colour.
  const tints = new Map();
  const tinted = (c) => {
    if (!tints.has(c)) tints.set(c, sprite(32, (t, s) => {
      t.drawImage(SPARK, 0, 0); t.globalCompositeOperation = "source-atop"; t.fillStyle = c; t.fillRect(0, 0, s, s);
      t.globalCompositeOperation = "lighter"; t.globalAlpha = 0.6; t.drawImage(SPARK, 8, 8, 16, 16);
    }));
    return tints.get(c);
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.round(Math.min(70, Math.max(26, (w * h) / 16000)));
    while (confetti.length < want) confetti.push(piece(true));
    confetti.length = want;
  };
  const piece = (anywhere) => ({
    x: rnd(0, w), y: anywhere ? rnd(-20, h) : rnd(-40, -10), vy: rnd(0.5, 1.3), sway: rnd(0, 6.3),
    rot: rnd(0, 6.3), spin: rnd(-0.08, 0.08), flip: rnd(0, 6.3), flipSpeed: rnd(0.05, 0.12),
    w: rnd(4, 8), h: rnd(2.5, 4.5), c: NY_COLOURS[(Math.random() * NY_COLOURS.length) | 0], round: Math.random() < 0.25,
  });

  const launch = (x = rnd(w * 0.12, w * 0.88), big = false) => {
    const top = rnd(h * 0.08, h * 0.34);
    rockets.push({ x, y: h + 4, vx: rnd(-0.6, 0.6), vy: -Math.sqrt(2 * 0.05 * (h - top)) , c: NY_COLOURS[(Math.random() * NY_COLOURS.length) | 0], big, trail: [] });
  };
  const explode = (r) => {
    const kind = ["peony", "ring", "willow", "crackle"][(Math.random() * 4) | 0];
    const n = (r.big ? 110 : 70) + ((Math.random() * 30) | 0);
    const second = Math.random() < 0.4 ? NY_COLOURS[(Math.random() * NY_COLOURS.length) | 0] : null;
    const speed = (r.big ? 5.2 : 4) * rnd(0.85, 1.15) * Math.min(1.2, Math.max(0.7, w / 900));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-0.05, 0.05);
      const sp = kind === "ring" ? speed : speed * Math.sqrt(Math.random());
      sparks.push({
        x: r.x, y: r.y, px: r.x, py: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        c: kind === "willow" ? "#f7c948" : second && i % 2 ? second : r.c,
        life: 1, decay: kind === "willow" ? rnd(0.006, 0.009) : rnd(0.012, 0.02),
        drag: kind === "willow" ? 0.965 : 0.955, grav: kind === "willow" ? 0.035 : 0.05,
        crackle: kind === "crackle", size: kind === "willow" ? 2 : 2.6,
      });
    }
    extras.push({ x: r.x, y: r.y, life: 1 }); // the flash
  };

  const step = () => {
    frame++;
    if (frame >= nextLaunch && !document.hidden) {
      launch();
      if (Math.random() < 0.25) setTimeout(() => launch(), rnd(150, 450));
      nextLaunch = frame + rnd(70, 170);
    }
    for (const r of rockets) {
      r.trail.push([r.x, r.y]); if (r.trail.length > 10) r.trail.shift();
      r.x += r.vx; r.y += r.vy; r.vy += 0.05;
      if (r.vy >= -0.4) { explode(r); r.done = true; }
    }
    for (let i = rockets.length - 1; i >= 0; i--) if (rockets[i].done) rockets.splice(i, 1);
    for (const s of sparks) {
      s.px = s.x; s.py = s.y;
      s.vx *= s.drag; s.vy = s.vy * s.drag + s.grav;
      s.x += s.vx; s.y += s.vy; s.life -= s.decay;
    }
    for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1);
    for (const e of extras) e.life -= 0.08;
    for (let i = extras.length - 1; i >= 0; i--) if (extras[i].life <= 0) extras.splice(i, 1);
    for (const p of confetti) {
      p.sway += 0.02; p.rot += p.spin; p.flip += p.flipSpeed;
      p.x += Math.sin(p.sway) * 0.6; p.y += p.vy;
      if (p.y > h + 12) Object.assign(p, piece(false));
    }
  };

  const paint = () => {
    g.clearRect(0, 0, w, h);
    // confetti, behind the fireworks
    for (const p of confetti) {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.flip));
      g.globalAlpha = 0.85; g.fillStyle = p.c;
      if (p.round) { g.beginPath(); g.arc(0, 0, p.h * 0.8, 0, 6.3); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      g.restore();
    }
    g.globalAlpha = 1;
    g.save();
    if (!light) g.globalCompositeOperation = "lighter";
    for (const e of extras) {
      g.globalAlpha = e.life * 0.5;
      g.drawImage(SPARK, e.x - 40, e.y - 40, 80, 80);
    }
    for (const r of rockets) {
      r.trail.forEach(([x, y], i) => { g.globalAlpha = (i / r.trail.length) * 0.8; g.drawImage(tinted("#ffe3a3"), x - 3, y - 3, 6, 6); });
    }
    for (const s of sparks) {
      const a = Math.max(0, Math.min(1, s.life * 1.4));
      if (s.crackle && s.life < 0.45 && Math.random() < 0.5) continue; // sparkle out
      g.globalAlpha = a;
      g.strokeStyle = s.c; g.lineWidth = s.size * 0.6;
      g.beginPath(); g.moveTo(s.px - s.vx * 2, s.py - s.vy * 2); g.lineTo(s.x, s.y); g.stroke();
      const z = s.size * 3;
      g.drawImage(tinted(s.c), s.x - z / 2, s.y - z / 2, z, z);
    }
    g.restore();
    g.globalAlpha = 1;
  };

  const loop = () => { step(); paint(); requestAnimationFrame(loop); };
  resize();
  window.addEventListener("resize", resize);
  if (still()) { paint(); } else requestAnimationFrame(loop);

  return {
    canvas,
    finale() { // a dozen big rockets at midnight
      if (still()) return;
      for (let i = 0; i < 14; i++) setTimeout(() => launch(rnd(w * 0.08, w * 0.92), true), i * 260 + rnd(0, 120));
    },
    burst(x, y, big) {
      if (still()) return;
      const n = big ? 70 : 30;
      for (let i = 0; i < n; i++) {
        const a = rnd(-Math.PI, 0) + rnd(-0.4, 0.4), sp = rnd(2, big ? 9 : 6);
        const c = NY_COLOURS[i % NY_COLOURS.length];
        sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, c, life: 1, decay: rnd(0.014, 0.022), drag: 0.96, grav: 0.12, crackle: false, size: 2.4 });
      }
      for (let i = 0; i < (big ? 30 : 12); i++) {
        const p = piece(false); p.x = x + rnd(-20, 20); p.y = y; p.vy = rnd(0.6, 1.4); confetti.push(p);
      }
      confetti.splice(0, Math.max(0, confetti.length - 110));
    },
  };
}

/** From 9pm on New Year's Eve: how long until midnight, then a countdown, then "Happy New Year". */
function countdown(sky) {
  const pill = document.createElement("div");
  pill.className = "festive-countdown";
  pill.setAttribute("role", "timer");
  pill.hidden = true;
  const big = document.createElement("div");
  big.className = "festive-big";
  big.setAttribute("aria-live", "polite");
  big.hidden = true;
  let celebrated = false;
  const tick = () => {
    const now = new Date();
    const eve = now.getMonth() === 11 && now.getDate() === 31;
    const midnight = new Date(now.getFullYear() + 1, 0, 1);
    const left = Math.ceil((midnight - now) / 1000);
    if (eve && left > 10) {
      const hh = Math.floor(left / 3600), mm = Math.floor((left % 3600) / 60), ss = left % 60;
      pill.innerHTML = `🥂 <b>${hh ? `${hh}:` : ""}${String(mm).padStart(hh ? 2 : 1, "0")}:${String(ss).padStart(2, "0")}</b> to midnight`;
      pill.hidden = false;
      big.hidden = true;
    } else if (eve && left > 0) {
      pill.hidden = true;
      if (big.textContent !== String(left)) {
        big.innerHTML = `<span>${left}</span>`;
        big.className = "festive-big"; void big.offsetWidth; big.className = "festive-big pop";
        big.hidden = false;
      }
    } else {
      pill.hidden = true;
      // Just past midnight (within a minute): fireworks and a greeting, once.
      if (!celebrated && now.getMonth() === 0 && now.getDate() === 1 && now.getHours() === 0 && now.getMinutes() === 0) {
        celebrated = true;
        big.innerHTML = `<span>Happy New Year<small>${now.getFullYear()}</small></span>`;
        big.className = "festive-big hello";
        big.hidden = false;
        sky.finale();
        setTimeout(() => { big.hidden = true; }, 6200);
      } else if (!celebrated) big.hidden = true;
    }
  };
  tick();
  setInterval(tick, 250);
  return [pill, big];
}

const PARTY_HAT = `<svg class="festive-hat party" viewBox="0 0 100 100" xmlns="${SVGNS}" aria-hidden="true">
<defs><clipPath id="fpc"><path d="M50 6 L86 88 Q50 98 14 88 Z"/></clipPath>
<linearGradient id="fpg" x1="0" x2="1"><stop offset="0" stop-color="#2b2350"/><stop offset=".5" stop-color="#4b3d8f"/><stop offset="1" stop-color="#231c42"/></linearGradient></defs>
<path d="M50 6 L86 88 Q50 98 14 88 Z" fill="url(#fpg)"/>
<g clip-path="url(#fpc)" stroke="#f7c948" stroke-width="7" opacity=".95"><path d="M0 40 L100 10 M0 64 L100 34 M0 88 L100 58 M0 112 L100 82"/></g>
<g fill="#fff3c4"><circle cx="40" cy="52" r="2"/><circle cx="60" cy="70" r="2"/><circle cx="48" cy="80" r="1.6"/><circle cx="56" cy="38" r="1.6"/></g>
<path d="M14 88 Q50 98 86 88" fill="none" stroke="#f7c948" stroke-width="5" stroke-linecap="round"/>
<g transform="translate(50 8)" fill="#f7c948"><circle r="9"/><circle r="6" cx="-6" cy="-5" fill="#ff5d8f"/><circle r="6" cx="6" cy="-5" fill="#4fd1c5"/><circle r="5" cy="-9" fill="#fff3c4"/></g>
</svg>`;

const SPARKLER = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 27 L18 15" stroke="#8a8a8a" stroke-width="2.4" stroke-linecap="round"/><g stroke="#f7c948" stroke-width="1.6" stroke-linecap="round"><path d="M20 13 L26 7 M20 13 L28 13 M20 13 L20 5 M20 13 L25 18 M20 13 L14 8"/></g><circle cx="20" cy="13" r="3" fill="#fff3c4"/></svg>`;

// ---------- hats and badges ----------

const HAT = `<svg class="festive-hat" viewBox="0 0 100 86" xmlns="${SVGNS}" aria-hidden="true">
<defs><linearGradient id="fhat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0485f"/><stop offset=".6" stop-color="#c81d39"/><stop offset="1" stop-color="#8d0f25"/></linearGradient>
<radialGradient id="ffur" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d9e2ee"/></radialGradient></defs>
<path d="M14 62 C16 30 40 6 70 8 C84 9 94 20 92 36 C86 28 78 25 72 28 C66 40 68 52 72 64 Z" fill="url(#fhat)"/>
<path d="M30 40 C40 22 56 14 70 14" stroke="#ff8394" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>
<circle cx="90" cy="40" r="10" fill="url(#ffur)"/>
<rect x="6" y="58" width="74" height="18" rx="9" fill="url(#ffur)"/>
<g fill="#c6d2e0" opacity=".6"><circle cx="16" cy="70" r="2"/><circle cx="30" cy="64" r="1.6"/><circle cx="44" cy="71" r="2"/><circle cx="58" cy="64" r="1.6"/><circle cx="70" cy="70" r="1.8"/><circle cx="88" cy="44" r="2"/></g>
</svg>`;

/** Put a hat on an element (it sits on the element's first letter): Santa's, or a party hat. */
export function hat(el, theme = "christmas") {
  if (!el || el.querySelector(".festive-hat")) return;
  if (getComputedStyle(el).position === "static") el.style.position = "relative";
  el.insertAdjacentHTML("afterbegin", theme === "newyear" ? PARTY_HAT : HAT);
}

const HOLLY = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M15 15c-3-6-9-8-13-6 2 1 1 3 3 4-2 1-1 3-3 4 5 2 10 1 13-2z" fill="#3fbf7f"/><path d="M17 15c3-6 9-8 13-6-2 1-1 3-3 4 2 1 1 3 3 4-5 2-10 1-13-2z" fill="#2aa063"/><circle cx="13.5" cy="18" r="3.4" fill="#ec3b54"/><circle cx="18.5" cy="18.5" r="3.4" fill="#d82a45"/><circle cx="16" cy="14.5" r="3.4" fill="#f0485f"/><circle cx="15" cy="13.5" r="1" fill="#fff" opacity=".7"/></svg>`;

/** A "… special" badge to put above an intro's text: holly for Christmas, a sparkler for New Year. */
export function badge(text, theme = "christmas") {
  const b = document.createElement("p");
  b.className = `festive-badge ${theme}`;
  b.innerHTML = theme === "newyear" ? SPARKLER : HOLLY;
  b.append(text.replace(/^🎄\s*/, ""));
  return b;
}

// ---------- putting it all up ----------

let sky = null;

/**
 * Put up the decorations (once).
 *   theme: "christmas" or "newyear" (see festiveTheme)
 *   caps:  selectors for elements that get a cap of snow on top (Christmas)
 *   hat:   an element (or selector) to put a hat on
 *   light: true on a pale page, so the snow and fireworks show up
 */
export function decorate({ theme = "christmas", caps = [], hat: hatOn = null, light = false } = {}) {
  if (sky) return;
  document.documentElement.classList.add("festive", `festive-${theme}`);
  const style = document.createElement("style");
  style.textContent = CSS + (theme === "newyear" ? NY_CSS : "");
  document.head.append(style);
  if (theme === "newyear") {
    sky = fireworks(light);
    document.body.append(sky.canvas, streamers(), ...countdown(sky));
  } else {
    const frost = document.createElement("div");
    frost.className = "festive-frost";
    frost.setAttribute("aria-hidden", "true");
    sky = weather(light);
    document.body.append(frost, sky.canvas, garland());
    snowCaps(caps);
  }
  if (hatOn) hat(typeof hatOn === "string" ? document.querySelector(hatOn) : hatOn, theme);
}

/** A burst of sparkles from an element (or a { x, y } point), for a right answer. */
export function celebrate(target, { big = false } = {}) {
  if (!sky || !target) return;
  let x, y;
  if (target instanceof Element) {
    const r = target.getBoundingClientRect();
    x = r.left + r.width / 2; y = r.top + r.height / 2;
  } else ({ x, y } = target);
  sky.burst(x, y, big);
}
