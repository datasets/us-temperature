// Download NOAA NCEI Climate at a Glance average temperature series into archive/ and record each file in archive/sources.json.
//   node scripts/fetch.mjs        (no dependencies; Node 18+)
//
// Data (required): contiguous US annual (January-December) and monthly (12 files), and the 50 states' annual
// averages, as the CSV the Climate at a Glance "data.csv" endpoint returns (NOAA nClimDiv, degrees Fahrenheit). Files are
// stored exactly as returned. The terms page (the NCEI nClimDiv metadata record) is archived for provenance and may fail;
// the archived copy is then kept.
import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { STATES } from "./states.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE = join(ROOT, "archive");
const UA = "datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)";
const BASE = "https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance";
const END = new Date().getUTCFullYear();
const TERMS = ["https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ncdc:C00005", "ncei-nclimdiv-metadata.html"];
const sha = (b) => createHash("sha256").update(b).digest("hex");
const retrieved = new Date().toISOString().slice(0, 10);
mkdirSync(ARCHIVE, { recursive: true });
const srcPath = join(ARCHIVE, "sources.json");
const previous = existsSync(srcPath) ? JSON.parse(readFileSync(srcPath, "utf8")) : [];
const get = async (url, tries = 4) => {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((r) => setTimeout(r, 3000 * i));
    }
  }
};
const out = [];
const pending = [];
const keep = (name, url, buf, note) => {
  const old = previous.find((p) => p.file === name);
  const same = old && old.sha256 === sha(buf);
  pending.push([join(ARCHIVE, name), buf]);
  out.push({ url, file: name, retrieved: same ? old.retrieved : retrieved, bytes: buf.length, sha256: sha(buf), note });
};
const series = async (name, path, expectTitle) => {
  const url = `${BASE}/${path}/data.csv`;
  const buf = await get(url);
  const text = buf.toString("utf8");
  const lines = text.split("\n");
  if (!lines[0].startsWith("# ") || !lines[0].includes(expectTitle)) throw new Error(`${name}: unexpected title line ${JSON.stringify(lines[0].slice(0, 80))}`);
  if (!lines.includes("Date,Value")) throw new Error(`${name}: header changed`);
  if (lines.length < 30) throw new Error(`${name}: only ${lines.length} lines`);
  keep(name, url, buf, lines[0].replace(/^# /, "").replace(/&quot;/g, ""));
};

await series("national-annual.csv", `national/time-series/110/tavg/ann/12/1895-${END}`, "Contiguous U.S. January-December Average Temperature");
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
for (let m = 1; m <= 12; m++) {
  await series(`national-month-${String(m).padStart(2, "0")}.csv`, `national/time-series/110/tavg/1/${m}/1895-${END}`, `Contiguous U.S. ${MONTHS[m - 1]} Average Temperature`);
}
for (const [id, usps, name] of STATES) {
  await series(`state-${usps}.csv`, `statewide/time-series/${id}/tavg/ann/12/1895-${END}`, `${name} January-December Average Temperature`);
}
console.log(`${out.length} series fetched`);
try {
  const text = (await get(TERMS[0])).toString("utf8").replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi, "$1$2");
  if (text.length < 5000 || !text.includes("Distribution liability")) throw new Error(`terms text not found (${text.length} characters)`);
  keep(TERMS[1], TERMS[0], Buffer.from(text, "utf8"), "script blocks emptied");
} catch (e) {
  console.warn(`${TERMS[1]}: not refreshed (${e.message}); keeping the archived copy`);
  const old = previous.find((p) => p.file === TERMS[1]);
  if (old) out.push(old);
}
for (const [p, b] of pending) writeFileSync(p, b);
writeFileSync(srcPath, JSON.stringify(out, null, 2) + "\n");
