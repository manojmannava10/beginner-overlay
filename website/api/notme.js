// Open /api/notme once in your own browser so your downloads aren't counted.
// Open /api/notme?undo to be counted again.

module.exports = (req, res) => {
  const undo = "undo" in req.query;
  const maxAge = undo ? 0 : 60 * 60 * 24 * 365 * 5;
  res.setHeader("Set-Cookie", `cn_skip=1; Max-Age=${maxAge}; Path=/; Secure; HttpOnly; SameSite=Lax`);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.end(undo ? "This browser's downloads will be counted again." : "Done. Downloads from this browser won't be counted.");
};
