// Szenen-Zeiten aus der Stimme: ordnet jeden Satz aus skript.md ("## Sprechertext") seinen Wörtern in
// stimme/words.json zu und schreibt stimme/szenen.json (Frames bei 30 fps). Ohne API, beliebig oft wiederholbar.
//
//   node scripts/szenen.mjs <projektordner> [wort1,wort2,...]
//
// Optional: Stichwörter (z. B. Pointen-Wörter), deren Frames zusätzlich ausgegeben werden.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FPS = 30;
const LEAD = 2; // Schnitt 2 Frames vor dem ersten Wort des Satzes (Reaktion 0-3 f vor dem Wort)
const TAIL = 0.5; // Sekunden Nachlauf nach dem letzten Wort
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const [arg, cues = ""] = process.argv.slice(2);
const dir = fs.existsSync(path.resolve(arg || "")) && arg ? path.resolve(arg) : path.join(REPO, "projekte", arg || "");

const norm = (s) => s.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const md = fs.readFileSync(path.join(dir, "skript.md"), "utf8");
const sentences = md.split(/^## Sprechertext\b.*$/m)[1].split(/^## /m)[0].split(/\r?\n/)
  .map((l) => l.match(/^\s*\d+\.\s+(.*\S)\s*$/)?.[1]).filter(Boolean)
  .map((l) => l.replace(/[«»„“”]/g, "").split(/\s+/).map(norm).filter(Boolean));
const words = JSON.parse(fs.readFileSync(path.join(dir, "stimme", "words.json"), "utf8"));

let i = 0;
const scenes = sentences.map((toks, n) => {
  const first = i;
  for (const t of toks) {
    if (norm(words[i]?.w ?? "") !== t) throw new Error(`Satz ${n + 1}: erwartet "${t}", gefunden "${words[i]?.w}" (Wort ${i})`);
    i++;
  }
  const w = words.slice(first, i);
  return { id: n + 1, s: w[0].s, e: w.at(-1).e, words: w };
});
if (i !== words.length) throw new Error(`${words.length - i} Wörter am Ende nicht zugeordnet`);

const total = Math.ceil((scenes.at(-1).e + TAIL) * FPS);
const out = scenes.map((sc, k) => ({
  id: sc.id,
  a: k === 0 ? 0 : Math.round(sc.s * FPS) - LEAD,
  b: k === scenes.length - 1 ? total : Math.round(scenes[k + 1].s * FPS) - LEAD,
  text: sc.words.map((w) => w.w).join(" "),
  words: sc.words.map((w) => ({ w: w.w, f: Math.round(w.s * FPS) })),
}));
fs.writeFileSync(path.join(dir, "stimme", "szenen.json"), JSON.stringify({ fps: FPS, total, scenes: out }, null, 1));

const tc = (f) => `${Math.floor(f / FPS / 60)}:${(f / FPS % 60).toFixed(1).padStart(4, "0")}`;
for (const s of out) console.log(`${String(s.id).padStart(2)}  ${String(s.a).padStart(4)}-${String(s.b).padEnd(4)} ${tc(s.a)}-${tc(s.b)}  ${s.text}`);
console.log(`Gesamt: ${total} Frames = ${(total / FPS).toFixed(2)} s`);
for (const c of cues.split(",").filter(Boolean)) {
  const hits = out.flatMap((s) => s.words.filter((w) => norm(w.w) === norm(c)).map((w) => `${w.f} (Szene ${s.id})`));
  console.log(`Stichwort "${c}": ${hits.join(", ") || "nicht gefunden"}`);
}
