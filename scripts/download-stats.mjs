// Shows the website's download counts (total and the last 14 days).
// Needs the database's URL and read-only token in website/.env.downloads (git-ignored, never deployed):
//   KV_REST_API_URL="..."
//   KV_REST_API_READ_ONLY_TOKEN="..."
// Copy them from Vercel: Storage, the Upstash database, then the .env.local tab ("Show secret").
// Usage: npm run downloads

import { existsSync, readFileSync } from "node:fs";

const envFile = new URL("../website/.env.downloads", import.meta.url);
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)="?(.*?)"?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token =
  process.env.KV_REST_API_READ_ONLY_TOKEN || process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
if (!url || !token || !url.startsWith("https://")) {
  console.error("No database keys found. Put KV_REST_API_URL and KV_REST_API_READ_ONLY_TOKEN in website/.env.downloads.");
  process.exit(1);
}

const days = [...Array(14)].map((_, i) => new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
const keys = ["downloads:total", ...days.map((d) => `downloads:${d}`)];
const res = await fetch(`${url}/pipeline`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}` },
  body: JSON.stringify(keys.map((k) => ["HGETALL", k])),
});
if (!res.ok) {
  console.error(`Upstash request failed: ${res.status}`);
  process.exit(1);
}
const results = await res.json();

const toObj = (arr) => Object.fromEntries((arr || []).flatMap((v, i, a) => (i % 2 ? [] : [[v, Number(a[i + 1])]])));
const label = (f) => f.replace("Champ-Notes-0.1.0-", "");

console.log("Total downloads (not counting your own browser):");
const total = toObj(results[0].result);
if (!Object.keys(total).length) console.log("  none yet");
for (const [f, n] of Object.entries(total)) console.log(`  ${label(f).padEnd(18)} ${n}`);

console.log("\nBy day:");
days.forEach((d, i) => {
  const day = toObj(results[i + 1].result);
  const parts = Object.entries(day).map(([f, n]) => `${label(f)} ${n}`);
  if (parts.length) console.log(`  ${d}  ${parts.join(", ")}`);
});
