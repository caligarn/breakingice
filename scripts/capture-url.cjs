// Used as the `--cmd` of `npx convex deploy` purely to capture the production
// deployment URL the CLI injects via --cmd-url-env-var-name.
const fs = require("fs");
const url = process.env.NEXT_PUBLIC_CONVEX_URL;
if (!url) {
  console.error("NEXT_PUBLIC_CONVEX_URL was not provided by convex deploy");
  process.exit(1);
}
fs.writeFileSync("prod_url.txt", url);
console.log("captured deployment url:", url);
