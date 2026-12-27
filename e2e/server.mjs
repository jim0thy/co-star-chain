// Serves the site for the browser tests at http://localhost:<port>/<repo name>/, the same
// path GitHub Pages uses, so a link that only works from the root is caught here.
//
//   node e2e/server.mjs /co-star-chain/ 4173

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, normalize } from "node:path";

const root = new URL("../", import.meta.url);
const [base, port] = process.argv.slice(2);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".md": "text/markdown" };

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  const path = normalize(decodeURIComponent(pathname));
  try {
    if (!path.startsWith(base)) throw new Error("outside the site");
    const file = path.slice(base.length) || "index.html";
    const body = await readFile(new URL(file, root));
    res.writeHead(200, { "content-type": `${TYPES[extname(file)] ?? "application/octet-stream"}; charset=utf-8` }).end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(Number(port));
