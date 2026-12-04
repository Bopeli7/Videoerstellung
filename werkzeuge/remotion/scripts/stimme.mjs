// Erzählstimme mit ElevenLabs erzeugen (Deutsch), inkl. Wort-Zeitstempel für den Shot-Plan.
//
// Aufrufe (aus werkzeuge/remotion):
//   node scripts/stimme.mjs stimmen
//       listet die vorgefertigten Stimmen des Kontos (kostet keine Zeichen)
//   node scripts/stimme.mjs proben <voiceId,voiceId,...> [projektordner]
//       ein kurzer Probesatz pro Stimme → <projekt>/stimme/proben/<name>.mp3 (~80 Zeichen pro Stimme)
//   node scripts/stimme.mjs erzeugen <projektordner> <voiceId> [--stabilitaet 0.7] [--seed 7]
//       liest "## Sprechertext" aus skript.md → <projekt>/stimme/voice.mp3, voice.wav (48 kHz), words.json, alignment.json
//   node scripts/stimme.mjs tempo <projektordner> <faktor>
//       beschleunigt voice.wav und skaliert words.json (ohne neue API-Anfrage); voice.mp3 bleibt das Original
//
// Der API-Schlüssel kommt aus videoerstellung/.env (ELEVENLABS_API_KEY) und steht nie im Code.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const ENV = path.join(REPO, ".env");
// .env hat Vorrang vor einer (evtl. veralteten) Windows-Umgebungsvariablen; muss vor dem SDK-Import passieren
if (fs.existsSync(ENV)) {
  const zeile = fs.readFileSync(ENV, "utf8").split(String.fromCharCode(10)).map((l) => l.trim()).find((l) => l.startsWith("ELEVENLABS_API_KEY"));
  const m = zeile ? [zeile, zeile.slice(zeile.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "")] : null;
  if (m) process.env.ELEVENLABS_API_KEY = m[1].trim();
}
if (!process.env.ELEVENLABS_API_KEY) {
  console.error("ELEVENLABS_API_KEY fehlt. Im Ordner videoerstellung `npx -y @elevenlabs/cli@latest onboard init` ausführen.");
  process.exit(1);
}
const { ElevenLabsClient } = await import("@elevenlabs/elevenlabs-js");
const client = new ElevenLabsClient();

const MODEL = "eleven_v4";
const PROBE = "Herbst 1870. Die Preussen haben Paris eingekesselt, und kein einziger Brief kommt mehr aus der Stadt.";

const [cmd, ...args] = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const projectDir = (p) => {
  const abs = path.isAbsolute(p) ? p : fs.existsSync(path.resolve(p)) ? path.resolve(p) : path.join(REPO, "projekte", p);
  if (!fs.existsSync(path.join(abs, "skript.md"))) throw new Error(`Kein skript.md in ${abs}`);
  return abs;
};
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Sprechertext: nummerierte Zeilen unter "## Sprechertext" bis zur nächsten Überschrift
function readNarration(dir) {
  const md = fs.readFileSync(path.join(dir, "skript.md"), "utf8");
  const sec = md.split(/^## Sprechertext\b.*$/m)[1];
  if (!sec) throw new Error("Abschnitt '## Sprechertext' nicht gefunden");
  const lines = sec.split(/^## /m)[0].split(/\r?\n/).map((l) => l.match(/^\s*\d+\.\s+(.*\S)\s*$/)?.[1]).filter(Boolean);
  return lines.map((l) => l.replace(/[«»„“”]/g, "")); // Guillemets nicht sprechen lassen
}

// Zeichen-Zeitstempel → Wörter {w, s, e} (Format der Vorlage cartoon-3d-short)
function toWords(al) {
  const { characters: ch, characterStartTimesSeconds: st, characterEndTimesSeconds: en } = al;
  const words = [];
  let cur = null;
  for (let i = 0; i < ch.length; i++) {
    if (/\s/.test(ch[i])) { if (cur) words.push(cur), (cur = null); continue; }
    if (!cur) cur = { w: "", s: st[i], e: en[i] };
    cur.w += ch[i];
    cur.e = en[i];
  }
  if (cur) words.push(cur);
  return words
    .map((x) => ({ w: x.w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""), s: +x.s.toFixed(3), e: +x.e.toFixed(3) }))
    .filter((x) => x.w);
}

async function tts(voiceId, text, extra = {}) {
  return client.textToSpeech.convertWithTimestamps(voiceId, {
    text, modelId: MODEL, languageCode: "de", outputFormat: "mp3_44100_128", applyTextNormalization: "on", ...extra,
  });
}

if (cmd === "stimmen") {
  const res = await client.voices.getAll();
  for (const v of res.voices.filter((v) => v.category === "premade")) {
    const l = v.labels || {};
    console.log(`${v.voiceId}  ${v.name.padEnd(28)} ${[l.gender, l.age, l.accent, l.use_case || l.description].filter(Boolean).join(", ")}`);
  }
} else if (cmd === "proben") {
  const ids = (args[0] || "").split(",").filter(Boolean);
  if (!ids.length) throw new Error("Bitte Voice-IDs angeben (kommagetrennt).");
  const out = path.join(projectDir(args[1] || "2026-11-28-ballonpost-paris"), "stimme", "proben");
  fs.mkdirSync(out, { recursive: true });
  const names = Object.fromEntries((await client.voices.getAll()).voices.map((v) => [v.voiceId, v.name]));
  for (const id of ids) {
    const r = await tts(id, PROBE);
    const f = path.join(out, `${slug(names[id] || id)}.mp3`);
    fs.writeFileSync(f, Buffer.from(r.audioBase64, "base64"));
    console.log("Probe:", f);
  }
} else if (cmd === "erzeugen") {
  const dir = projectDir(args[0] || "");
  const voiceId = args[1];
  if (!voiceId) throw new Error("Bitte eine Voice-ID angeben.");
  const text = readNarration(dir).join(" ");
  const out = path.join(dir, "stimme");
  fs.mkdirSync(out, { recursive: true });
  console.log(`${text.length} Zeichen, ${text.split(/\s+/).length} Wörter → ElevenLabs (${MODEL}, ${voiceId})`);
  const r = await tts(voiceId, text, {
    voiceSettings: { stability: Number(opt("--stabilitaet", "0.7")), similarityBoost: 0.75 },
    seed: Number(opt("--seed", "7")),
  });
  const mp3 = path.join(out, "voice.mp3");
  fs.writeFileSync(mp3, Buffer.from(r.audioBase64, "base64"));
  fs.writeFileSync(path.join(out, "alignment.json"), JSON.stringify(r.alignment));
  const words = toWords(r.alignment);
  fs.writeFileSync(path.join(out, "words.json"), JSON.stringify(words, null, 1));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", mp3, "-ar", "48000", "-ac", "1", path.join(out, "voice.wav")]);
  const dur = words.at(-1)?.e ?? 0;
  console.log(`Fertig: ${words.length} Wörter, ${dur.toFixed(1)} s, ${(words.length / dur).toFixed(2)} Wörter/s → ${out}`);
} else if (cmd === "tempo") {
  // Tempo ändern ohne neue API-Anfrage: aus voice.mp3 + alignment.json (Original von ElevenLabs)
  // → voice.wav (48 kHz) und words.json, Zeiten durch den Faktor geteilt. Tonhöhe bleibt (atempo).
  const out = path.join(projectDir(args[0] || ""), "stimme");
  const f = Number(args[1]);
  if (!(f >= 0.5 && f <= 2)) throw new Error("Faktor zwischen 0.5 und 2 angeben, z. B. 1.25");
  const words = toWords(JSON.parse(fs.readFileSync(path.join(out, "alignment.json"), "utf8")))
    .map((x) => ({ w: x.w, s: +(x.s / f).toFixed(3), e: +(x.e / f).toFixed(3) }));
  fs.writeFileSync(path.join(out, "words.json"), JSON.stringify(words, null, 1));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(out, "voice.mp3"), "-filter:a", `atempo=${f}`,
    "-ar", "48000", "-ac", "1", path.join(out, "voice.wav")]);
  fs.writeFileSync(path.join(out, "tempo.txt"), `${f}\n`);
  const dur = words.at(-1)?.e ?? 0;
  console.log(`Tempo ${f}: ${dur.toFixed(1)} s, ${(words.length / dur).toFixed(2)} Wörter/s → ${out}`);
} else {
  console.log("Befehle: stimmen | proben <ids> [projekt] | erzeugen <projekt> <voiceId> [--stabilitaet 0.7] [--seed 7] | tempo <projekt> <faktor>");
}
