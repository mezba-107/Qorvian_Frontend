// Live sitemap: static pages + EVERY product, built from the database each time (cached 1h).
// /sitemap.xml is rewritten here (see vercel.json), so new products show up without redeploying.
const { SITE, getJson, escXml } = require("./_shared");

const STATIC = [
  ["/", "daily", "1.0"],
  ["/Products/products.html", "daily", "0.9"],
  ["/Bucket/bucket.html", "weekly", "0.7"],
  ["/about.html", "yearly", "0.5"],
  ["/privacy.html", "yearly", "0.3"],
  ["/terms.html", "yearly", "0.3"],
];

module.exports = async (req, res) => {
  const products = [];
  let apiOk = true;
  try {
    for (let page = 1; page <= 20; page++) {
      const data = await getJson(`/products?limit=100&page=${page}`, 12000);
      const list = Array.isArray(data) ? data : data.products || [];
      products.push(...list);
      if (Array.isArray(data) || page >= (data.pages || 1)) break;
    }
  } catch (e) {
    // API unreachable (e.g. Render waking up): still return the static pages, but do NOT cache this degraded answer.
    apiOk = false;
  }
  if (!apiOk) {
    // Backend asleep/unreachable: answer 503 (not a thin 200) so Google retries later
    // and keeps the product URLs it already knows instead of "forgetting" them.
    res.statusCode = 503;
    res.setHeader("Retry-After", "600");
    res.setHeader("Cache-Control", "no-store");
    return res.end("Sitemap temporarily unavailable");
  }
  const urls = STATIC.map(
    ([p, f, pr]) => `  <url><loc>${escXml(SITE + p)}</loc><changefreq>${f}</changefreq><priority>${pr}</priority></url>`,
  );
  for (const p of products) {
    const id = p.id || p._id;
    if (!id) continue;
    const loc = `${SITE}/product?id=${encodeURIComponent(id)}`;
    const last = p.updatedAt ? `<lastmod>${new Date(p.updatedAt).toISOString()}</lastmod>` : "";
    const img = typeof p.image === "string" && /^https:\/\//.test(p.image)
      ? `<image:image><image:loc>${escXml(p.image)}</image:loc><image:title>${escXml(p.name || "")}</image:title></image:image>`
      : "";
    urls.push(`  <url><loc>${escXml(loc)}</loc>${last}<changefreq>weekly</changefreq><priority>0.8</priority>${img}</url>`);
  }
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
    urls.join("\n") +
    `\n</urlset>\n`;
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.end(xml);
};
