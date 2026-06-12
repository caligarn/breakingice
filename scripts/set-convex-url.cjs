// Bakes the production Convex URL into app/convexUrl.ts (see that file for
// why committing it is safe).
const fs = require("fs");
const url = process.argv[2];
if (!url || !/^https:\/\/[a-z0-9-]+\.convex\.cloud$/.test(url)) {
  console.error("refusing to bake suspicious url:", JSON.stringify(url));
  process.exit(1);
}
const path = "app/convexUrl.ts";
const src = fs.readFileSync(path, "utf8");
const next = src.replace(
  /FALLBACK_CONVEX_URL = "[^"]*"/,
  `FALLBACK_CONVEX_URL = "${url}"`
);
fs.writeFileSync(path, next);
console.log("baked", url, "into", path);
