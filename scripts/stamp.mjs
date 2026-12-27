// Give this release a version from the contents of the site's files, and write it into
// index.html (as ?v= on every file it loads) and src/version.js. Run after changing any
// site file; `npm test` fails if you forget.
//
//   node scripts/stamp.mjs          write the version
//   node scripts/stamp.mjs --check  exit 1 if it's out of date

import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const root = new URL("../", import.meta.url);
const FILES = ["index.html", "auditorium.css", "style.css", "src/main.js", "src/app.js", "src/core.js", "src/puzzles.js", "src/previews.js", "src/graph.js", "src/picture.js", "src/festive.js"];
const unstamp = (s) => s.replace(/\?v=[\w-]+/g, "?v=").replace(/data-v="[\w-]*"/, 'data-v=""').replace(/--release: "[\w-]*"/, '--release: ""');

export async function computeVersion() {
  const h = createHash("sha256");
  for (const f of FILES) h.update(unstamp(await readFile(new URL(f, root), "utf8")));
  return h.digest("hex").slice(0, 10);
}

export async function currentVersion() {
  const html = await readFile(new URL("index.html", root), "utf8");
  const js = await readFile(new URL("src/version.js", root), "utf8").catch(() => "");
  const css = await readFile(new URL("style.css", root), "utf8");
  return { html: html.match(/data-v="([\w-]*)"/)?.[1], js: js.match(/VERSION = "([\w-]*)"/)?.[1], css: css.match(/--release: "([\w-]*)"/)?.[1] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const version = await computeVersion();
  const cur = await currentVersion();
  if (process.argv.includes("--check")) {
    const ok = cur.html === version && cur.js === version && cur.css === version;
    console.log(ok ? `Version ${version} is up to date.` : `Out of date: run \`npm run stamp\` (expected ${version}).`);
    process.exit(ok ? 0 : 1);
  }
  const htmlUrl = new URL("index.html", root);
  const html = (await readFile(htmlUrl, "utf8"))
    .replace(/\?v=[\w-]+/g, `?v=${version}`)
    .replace(/data-v="[\w-]*"/, `data-v="${version}"`);
  await writeFile(htmlUrl, html);
  const cssUrl = new URL("style.css", root);
  await writeFile(cssUrl, (await readFile(cssUrl, "utf8")).replace(/--release: "[\w-]*"/, `--release: "${version}"`));
  await writeFile(new URL("src/version.js", root), `// Written by scripts/stamp.mjs. Do not edit.\nexport const VERSION = "${version}";\n`);
  console.log(`Stamped version ${version}`);
}
