// Build data/*.csv from archive/*.csv (NOAA Climate at a Glance average temperature series). No dependencies; Node 18+.
//   node scripts/build.mjs
// Stops (and writes nothing) if a check fails.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { STATES } from "./states.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const fail = (m) => { throw new Error("build check failed: " + m); };
// A NOAA series: lines "# title", "# Units: Degrees Fahrenheit", "Date,Value", then YYYYMM,value.
const read = (file) => {
  const text = readFileSync(join(ROOT, "archive", file), "utf8");
  if (!text.includes("# Units: Degrees Fahrenheit")) fail(`${file}: units not Fahrenheit`);
  const rows = new Map();
  for (const line of text.split("\n")) {
    if (!/^\d{6},/.test(line)) continue;
    const [d, v] = line.split(",");
    const val = Number(v);
    if (!Number.isFinite(val) || val < -40 || val > 100) fail(`${file}: bad value ${line}`);
    if (rows.has(d)) fail(`${file}: duplicate ${d}`);
    rows.set(d, val);
  }
  return rows;
};
const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const toC = (f) => round((f - 32) * 5 / 9, 2);

// Contiguous US annual, with the difference from the 20th-century (1901-2000) average NOAA uses.
const ann = read("national-annual.csv");
const years = [...ann.keys()].map((d) => { if (!d.endsWith("12")) fail("annual date not December: " + d); return Number(d.slice(0, 4)); });
if (years[0] !== 1895 || years.some((y, i) => y !== 1895 + i)) fail("annual years not continuous from 1895");
if (years.length < 130) fail(`only ${years.length} annual values`);
const base = mean(years.filter((y) => y >= 1901 && y <= 2000).map((y) => ann.get(`${y}12`)));
const annualRows = years.map((y) => { const f = ann.get(`${y}12`); return [y, f, toC(f), round(f - base)]; });

// Contiguous US monthly
const monthly = [];
const byMonth = [];
for (let m = 1; m <= 12; m++) byMonth.push(read(`national-month-${String(m).padStart(2, "0")}.csv`));
const last = Math.max(...byMonth.flatMap((r) => [...r.keys()].map(Number)));
for (let y = 1895; y <= Math.floor(last / 100); y++) {
  for (let m = 1; m <= 12; m++) {
    const v = byMonth[m - 1].get(`${y}${String(m).padStart(2, "0")}`);
    if (v === undefined) { if (y * 100 + m <= last) fail(`monthly gap ${y}-${m}`); continue; }
    monthly.push([`${y}-${String(m).padStart(2, "0")}`, y, m, v, toC(v)]);
  }
}
if (monthly.length < 1500) fail(`only ${monthly.length} monthly values`);
// The annual figure must be the mean of the twelve months
let worst = 0;
for (const y of years) {
  const ms = monthly.filter((r) => r[1] === y);
  if (ms.length !== 12) fail(`annual ${y} has ${ms.length} months`);
  worst = Math.max(worst, Math.abs(mean(ms.map((r) => r[3])) - ann.get(`${y}12`)));
}
if (worst > 0.05) fail(`monthly mean differs from annual by ${worst}`);
console.log(`monthly means match annual within ${worst.toFixed(3)} F`);

// States annual, and each state's 1991-2020 normal and change between its first and latest 30 years
const stateRows = [];
const avgRows = [];
for (const [, usps, name] of STATES) {
  const s = read(`state-${usps}.csv`);
  const ys = [...s.keys()].map((d) => { if (!d.endsWith("12")) fail(`${usps}: annual date ${d}`); return Number(d.slice(0, 4)); });
  if (ys.some((y, i) => y !== ys[0] + i)) fail(`${usps}: years not continuous`);
  if (ys[ys.length - 1] !== years[years.length - 1]) fail(`${usps}: last year ${ys[ys.length - 1]} differs from national ${years[years.length - 1]}`);
  for (const y of ys) stateRows.push([name, usps, y, s.get(`${y}12`), toC(s.get(`${y}12`))]);
  const norm = ys.filter((y) => y >= 1991 && y <= 2020);
  if (norm.length !== 30) fail(`${usps}: ${norm.length} of 30 years in 1991-2020`);
  // Change from 1901-1930 to the latest 30 years, for states with data from 1901
  const early = ys.filter((y) => y >= 1901 && y <= 1930);
  const late = ys.slice(-30);
  const change = early.length === 30 ? round(mean(late.map((y) => s.get(`${y}12`))) - mean(early.map((y) => s.get(`${y}12`)))) : "";
  avgRows.push([name, usps, ys[0], round(mean(norm.map((y) => s.get(`${y}12`)))), change]);
}
if (STATES.length !== 50) fail("states count");
avgRows.sort((a, b) => b[3] - a[3]);
const lastYear = years.at(-1);

const csv = (head, rows) => [head.join(","), ...rows.map((r) => r.map((c) => (/[",]/.test(String(c)) ? `"${c}"` : c)).join(","))].join("\n") + "\n";
mkdirSync(join(ROOT, "data"), { recursive: true });
writeFileSync(join(ROOT, "data/us-annual.csv"), csv(["year", "temp_f", "temp_c", "anomaly_f"], annualRows));
writeFileSync(join(ROOT, "data/us-monthly.csv"), csv(["date", "year", "month", "temp_f", "temp_c"], monthly));
writeFileSync(join(ROOT, "data/states-annual.csv"), csv(["state", "usps", "year", "temp_f", "temp_c"], stateRows));
writeFileSync(join(ROOT, "data/states-average.csv"), csv(["state", "usps", "first_year", "average_1991_2020_f", "change_since_1901_1930_f"], avgRows));
console.log(`us-annual ${annualRows.length} rows (${years[0]}-${lastYear}, 1901-2000 mean ${base.toFixed(2)} F); us-monthly ${monthly.length} (to ${monthly.at(-1)[0]}); states-annual ${stateRows.length}; states-average ${avgRows.length}`);
