// One command to put your real domain everywhere (canonical links, social tags, sitemap, robots).
// Usage:  node set-domain.js https://qorviantech.vercel.app.com
const fs = require("fs");
const path = require("path");
const domain = (process.argv[2] || "").replace(/\/$/, "");
if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) {
  console.log("Usage: node set-domain.js https://qorviantech.vercel.app.com");
  process.exit(1);
}
let changed = 0;
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    if (f === "node_modules" || f === ".git" || f === "backend") continue;
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(html|js|txt|xml|webmanifest)$/.test(f)) {
      const s = fs.readFileSync(p, "utf8");
      if (s.includes("https://qorviantech.vercel.app")) {
        fs.writeFileSync(
          p,
          s.split("https://qorviantech.vercel.app").join(domain),
        );
        changed++;
      }
    }
  }
})(".");
console.log(`Done: ${changed} files updated to ${domain}`);
