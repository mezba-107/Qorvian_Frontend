// Builds sitemap.xml with the static pages AND every product page.
// Run before each deploy:  node generate-sitemap.js https://qorviantech.vercel.app.com https://your-api.onrender.com/api
const fs = require("fs");
const [site, api] = process.argv.slice(2);
if (!site || !api) {
  console.log(
    "Usage: node generate-sitemap.js https://qorviantech.vercel.app.com https://your-api.onrender.com/api",
  );
  process.exit(1);
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
(async () => {
  const res = await fetch(`${api.replace(/\/$/, "")}/products?limit=1000`);
  if (!res.ok) throw new Error("Could not load products: HTTP " + res.status);
  const data = await res.json();
  const products = Array.isArray(data) ? data : data.products || [];
  const base = site.replace(/\/$/, "");
  const urls = [
    ["/", "daily", "1.0"],
    ["/Products/products.html", "daily", "0.9"],
  ["/Bucket/bucket.html", "weekly", "0.7"],
    ["/about.html", "yearly", "0.5"],
    ["/privacy.html", "yearly", "0.3"],
    ["/terms.html", "yearly", "0.3"],
    ...products.map((p) => [
      `/product?id=${p.id || p._id}`,
      "weekly",
      "0.8",
    ]),
  ];
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        ([u, f, p]) =>
          `  <url><loc>${esc(base + u)}</loc><changefreq>${f}</changefreq><priority>${p}</priority></url>`,
      )
      .join("\n") +
    `\n</urlset>\n`;
  fs.writeFileSync("sitemap.xml", xml);
  console.log(`sitemap.xml written with ${urls.length} URLs`);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
