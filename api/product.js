// Server-side SEO for product pages.
// /product?id=XYZ is rewritten here (see vercel.json); the old /Products/Product details.html?id=XYZ links 308-redirect to it. We fetch the product,
// put its real title / description / canonical / Open Graph / JSON-LD into the HTML <head>, and
// return the normal page. Google, Facebook, WhatsApp and Messenger read these tags WITHOUT running
// JavaScript, so shared product links now show the right photo, name and price.
// If anything fails we just return the untouched page, so the shop never breaks because of this.
const fs = require("fs");
const path = require("path");
const { SITE, getJson, escAttr } = require("./_shared");

function loadTemplate() {
  const rel = path.join("Products", "Product details.html");
  const candidates = [path.join(process.cwd(), rel), path.join(__dirname, "..", rel)];
  for (const p of candidates) {
    try {
      return fs.readFileSync(p, "utf8");
    } catch (e) {}
  }
  return null;
}

const swap = (html, re, tag) => (re.test(html) ? html.replace(re, tag) : html);

// Product names are often very long; Google shows ~60 chars of a title and ~155 of a description.
function seoText(product) {
  const name = String(product.name || "Gadget").replace(/\s+/g, " ").trim();
  let short = name.split(/\s+[–—|]\s+|\s+-\s+|\s*[(\[]|:\s/)[0].trim();
  if (short.length < 12) short = name;
  if (short.length > 55) short = short.slice(0, 55).replace(/\s+\S*$/, "");
  let title = `${short} Price in Bangladesh | Qorvian`;
  if (title.length > 65) title = `${short} | Qorvian`;
  const raw = String(product.description || "").replace(/\s+/g, " ").trim();
  let desc = `Buy ${short} in Bangladesh for ৳${product.price}. ${raw || "Cash on delivery all over Bangladesh."}`;
  if (desc.length > 155) desc = desc.slice(0, 152).replace(/\s+\S*$/, "") + "…";
  return { name, title, desc, raw };
}

function buildSeo(product) {
  const { name, title, desc, raw } = seoText(product);
  const id = String(product.id || product._id);
  const url = `${SITE}/product?id=${encodeURIComponent(id)}`;
  const gallery = [product.image, ...(Array.isArray(product.gallery) ? product.gallery : [])]
    .filter((u) => typeof u === "string" && /^https:\/\//.test(u))
    .slice(0, 6);
  const image = gallery[0] || `${SITE}/assets/og-image.png`;
  const stockVals = product.stock && typeof product.stock === "object" ? Object.values(product.stock) : [];
  const inStock = stockVals.length === 0 || stockVals.some((v) => Number(v) > 0);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    sku: id,
    image: gallery.length ? gallery : [image],
    description: (raw || desc).slice(0, 500),
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "BDT",
      price: String(product.price),
      itemCondition: "https://schema.org/NewCondition",
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: "Qorvian" },
    },
  };
  return { title, desc, url, image, ld };
}

module.exports = async (req, res) => {
  const template = loadTemplate();
  if (!template) {
    res.statusCode = 500;
    return res.end("Page template missing");
  }
  let html = template;
  try {
    const id = String((req.query && req.query.id) || "");
    if (/^[a-f0-9]{24}$/i.test(id)) {
      const product = await getJson(`/products/${id}`);
      if (product && product.name) {
        const s = buildSeo(product);
        const t = escAttr(s.title);
        const d = escAttr(s.desc);
        const u = escAttr(s.url);
        const i = escAttr(s.image);
        html = swap(html, /<title>[\s\S]*?<\/title>/, `<title>${t}</title>`);
        html = swap(html, /<meta\s+name="description"[^>]*>/, `<meta name="description" content="${d}" />`);
        html = swap(html, /<link\s+rel="canonical"[^>]*>/, `<link rel="canonical" href="${u}" />`);
        html = swap(html, /<meta\s+property="og:title"[^>]*>/, `<meta property="og:title" content="${t}" />`);
        html = swap(html, /<meta\s+property="og:description"[^>]*>/, `<meta property="og:description" content="${d}" />`);
        html = swap(html, /<meta\s+property="og:url"[^>]*>/, `<meta property="og:url" content="${u}" />`);
        html = swap(html, /<meta\s+property="og:image"[^>]*>/, `<meta property="og:image" content="${i}" />`);
        html = swap(html, /<meta\s+name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${t}" />`);
        html = swap(html, /<meta\s+name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${d}" />`);
        html = swap(html, /<meta\s+name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${i}" />`);
        // Product photos are not 1200x630, so drop the fixed size hints when we use one.
        if (s.image !== `${SITE}/assets/og-image.png`) {
          html = html.replace(/<meta\s+property="og:image:(width|height)"[^>]*>\s*/g, "");
        }
        const ldJson = JSON.stringify(s.ld).replace(/</g, "\\u003c");
        html = html.replace("</head>", `    <script type="application/ld+json" id="qv-ld">${ldJson}</script>\n  </head>`);
        res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
      } else {
        res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
      }
    } else {
      res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    }
  } catch (e) {
    // API asleep / slow / error: fall back to the normal page (client-side SEO still runs).
    html = template;
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(html);
};
