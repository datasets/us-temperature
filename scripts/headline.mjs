// Print the headline numbers the README and views quote, as JSON, rounded the way they are quoted.
//   node scripts/headline.mjs            print
//   node scripts/headline.mjs --check    exit 1 if they differ from scripts/headline.json (the quoted values)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const rows = (f) => readFileSync(join(ROOT, "data", f), "utf8").trim().split("\n").slice(1).map((l) => l.split(","));
const a = rows("us-annual.csv").map(([y, f, , an]) => [Number(y), Number(f), Number(an)]);
const sorted = [...a].sort((x, y) => y[1] - x[1]);
const last = a.at(-1);
const ch = rows("states-average.csv").filter((r) => r[4] !== "").map((r) => [r[0], Number(r[4])]).sort((x, y) => y[1] - x[1]);
const h = {
  warmestYear: sorted[0][0], warmestF: Math.round(sorted[0][1] * 10) / 10, warmestAnomalyF: Math.round(sorted[0][2] * 10) / 10,
  latestYear: last[0], latestRank: sorted.findIndex((r) => r[0] === last[0]) + 1,
  mostWarmingState: ch[0][0], mostWarmingF: Math.round(ch[0][1] * 10) / 10,
  leastWarmingState: ch.at(-1)[0], leastWarmingF: Math.round(ch.at(-1)[1] * 10) / 10,
};
if (process.argv.includes("--check")) {
  const want = JSON.parse(readFileSync(join(ROOT, "scripts/headline.json"), "utf8"));
  const moved = Object.keys(h).filter((k) => h[k] !== want[k]).map((k) => `${k}: quoted ${want[k]}, data ${h[k]}`);
  if (moved.length) { console.log(moved.join("\n")); process.exit(1); }
  console.log("Headline numbers unchanged");
} else console.log(JSON.stringify(h, null, 2));
