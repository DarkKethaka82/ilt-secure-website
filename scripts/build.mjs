// Build: copy site/ to dist/, replacing {{key}} placeholders with values from brand.json.
// No dependencies on purpose: a smaller supply chain is a smaller attack surface.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, rmSync } from "node:fs";
import { join, extname } from "node:path";

const brand = JSON.parse(readFileSync("brand.json", "utf8"));
const TEXT = new Set([".html", ".css", ".js", ".txt", ".xml", ".json", ""]);

// Escape brand values before inserting them into HTML so the config file can never inject markup.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function copy(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const s = join(src, name), d = join(dst, name);
    if (statSync(s).isDirectory()) { copy(s, d); continue; }
    if (TEXT.has(extname(name))) {
      const out = readFileSync(s, "utf8").replace(/\{\{(\w+)\}\}/g, (m, k) => {
        if (!(k in brand)) throw new Error(`Unknown placeholder ${m} in ${s}`);
        return esc(brand[k]);
      });
      writeFileSync(d, out);
    } else {
      writeFileSync(d, readFileSync(s));
    }
  }
}

rmSync("dist", { recursive: true, force: true });
copy("site", "dist");
console.log(`Built dist/ for "${brand.name}"`);
