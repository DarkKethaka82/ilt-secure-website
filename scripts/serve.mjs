// Local server that mimics Cloudflare Pages: serves dist/, applies the /* headers from dist/_headers,
// and routes POST /api/enquiry to the Pages Function. Used locally and by the OWASP ZAP scan in CI.
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, normalize, extname, sep } from "node:path";
import * as enquiry from "../functions/api/enquiry.js";

const ROOT = join(process.cwd(), "dist");
const PORT = Number(process.env.PORT || 8788);
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".txt": "text/plain; charset=utf-8" };

// Parse only the "/*" block of _headers (enough for local parity).
function globalHeaders() {
  const out = {}; let inBlock = false;
  for (const line of readFileSync(join(ROOT, "_headers"), "utf8").split(/\r?\n/)) {
    if (/^\S/.test(line)) { inBlock = line.trim() === "/*"; continue; }
    const m = inBlock && line.match(/^\s+([\w-]+):\s*(.+)$/);
    if (m) out[m[1]] = m[2];
  }
  delete out["Strict-Transport-Security"]; // meaningless over local http
  return out;
}
const HEADERS = globalHeaders();

createServer(async (req, res) => {
  for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v);
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === "/api/enquiry") {
    const chunks = []; for await (const c of req) chunks.push(c);
    const request = new Request(url, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) });
    const handler = req.method === "POST" ? enquiry.onRequestPost : enquiry.onRequest;
    const r = await handler({ request, env: {} });
    r.headers.forEach((v, k) => res.setHeader(k, v));
    res.writeHead(r.status).end(await r.text());
    return;
  }

  let path = normalize(decodeURIComponent(url.pathname)).replace(/^([\\/])+/, "");
  if (path === "" || path.endsWith(sep)) path += "index.html";
  const file = join(ROOT, path);
  // Path-traversal guard + never serve the config file itself.
  if (!file.startsWith(ROOT) || path === "_headers" || !existsSync(file) || statSync(file).isDirectory()) {
    res.setHeader("Content-Type", TYPES[".html"]);
    res.writeHead(404).end(readFileSync(join(ROOT, "404.html")));
    return;
  }
  res.setHeader("Content-Type", TYPES[extname(file)] || "application/octet-stream");
  res.writeHead(200).end(readFileSync(file));
}).listen(PORT, () => console.log(`Serving dist/ on http://localhost:${PORT}`));
