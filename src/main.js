// Entry point. GitHub Pages lets browsers cache files for ~10 minutes, so just after a
// release a browser can hold an old index.html alongside new scripts (or the reverse),
// and the game fails to start. Every file is requested with ?v=<version> to avoid
// stale scripts; if the page itself is the stale part, reload once to get a fresh copy.
// style.css carries the version too, so a stale stylesheet is caught the same way.
const v = new URL(import.meta.url).search;
const { VERSION } = await import(`./version.js${v}`);
const pageVersion = document.documentElement.dataset.v;
const KEY = "co-star-chain:reloaded-for";

let reloaded = null;
try { reloaded = sessionStorage.getItem(KEY); } catch {}

if (pageVersion !== VERSION && pageVersion !== "dev" && reloaded !== VERSION) {
  try { sessionStorage.setItem(KEY, VERSION); } catch {}
  location.replace(`${location.pathname}?fresh=${VERSION}`);
} else if (staleStyles() && reloaded !== `css-${VERSION}`) {
  // The page is new but a stylesheet came from the cache as an older copy (this happens
  // if a browser fetched it while GitHub Pages was mid-deploy). Fetch the stylesheets
  // again past the cache, then reload once.
  try { sessionStorage.setItem(KEY, `css-${VERSION}`); } catch {}
  const sheets = [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.href).filter((h) => h.startsWith(location.origin));
  await Promise.all(sheets.map((h) => fetch(h, { cache: "reload" }).catch(() => {})));
  location.reload();
} else {
  if (location.search.includes("fresh=")) history.replaceState(null, "", location.pathname);
  await import(`./app.js${v}`);
}

/** Whether style.css is an older copy than this release (it carries the version it was stamped with). */
function staleStyles() {
  const css = getComputedStyle(document.documentElement).getPropertyValue("--release").replace(/["'\s]/g, "");
  return pageVersion !== "dev" && css !== VERSION;
}
