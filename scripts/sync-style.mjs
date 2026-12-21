// Fetch the latest Auditorium design system from jim0thy.com into auditorium.css, then
// restamp. Check the game still looks right before you commit it.
//
//   node scripts/sync-style.mjs

import { writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const URL_ = "https://jim0thy.com/ds/auditorium.css";
const res = await fetch(URL_);
if (!res.ok) throw new Error(`${URL_}: ${res.status}`);
await writeFile(new URL("../auditorium.css", import.meta.url), await res.text());
console.log(`Updated auditorium.css from ${URL_}`);
execFileSync(process.execPath, [new URL("./stamp.mjs", import.meta.url).pathname], { stdio: "inherit" });
