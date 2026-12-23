// Counts a download, then sends the visitor on to the file on GitHub Releases.
// Stores only a number per file per day. No IPs, cookies or other personal data.
// Visitors with the "cn_skip" cookie (set by /api/notme on the owner's own browser) aren't counted.

const RELEASE = "https://github.com/manojmannava10/champ-notes/releases/download/v0.1.0/";
const FILES = new Set([
  "Champ-Notes-0.1.0-mac-arm64.dmg",
  "Champ-Notes-0.1.0-mac-x64.dmg",
  "Champ-Notes-0.1.0-windows-x64.exe",
  "SHA256SUMS.txt",
]);
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python|httpclient|monitor/i;

async function count(file) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return;
  const day = new Date().toISOString().slice(0, 10);
  await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify([
      ["HINCRBY", "downloads:total", file, 1],
      ["HINCRBY", `downloads:${day}`, file, 1],
    ]),
    signal: AbortSignal.timeout(1500),
  });
}

module.exports = async (req, res) => {
  const file = String(req.query.file || "");
  if (!FILES.has(file)) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }

  const skip = /(?:^|;\s*)cn_skip=1(?:;|$)/.test(req.headers.cookie || "");
  const bot = BOTS.test(req.headers["user-agent"] || "");
  if (req.method === "GET" && !skip && !bot) {
    try {
      await count(file);
    } catch {
      // Never block a download because counting failed.
    }
  }

  res.statusCode = 302;
  res.setHeader("Location", RELEASE + file);
  res.setHeader("Cache-Control", "no-store");
  res.end();
};
