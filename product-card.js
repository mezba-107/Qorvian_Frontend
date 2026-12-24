/* Product card shared by the home, collection and product pages.
   Requires data.js. */
function stageHTML(p) {
  const name = escapeHTML(p.name);
  if (!p.cutout) {
    return p.image
      ? `<img class="stage-photo" src="${escapeHTML(cldThumb(p.image, 640))}" alt="${name}" loading="lazy" decoding="async" />`
      : gadgetSVG(p.tone, "0 0 300 180");
  }
  // e_trim crops the transparent border so every product stands on the floor line
  const cutout = cldThumb(p.cutout, 640).replace("/upload/", "/upload/e_trim/");
  const sign = String(p.brand || "Qorvian");
  const poster = p.image
    ? `<div class="stage-poster" style="background-image:url(&quot;${escapeHTML(cldThumb(p.image, 640))}&quot;)" aria-hidden="true"></div>`
    : "";
  return `
        <span class="stage-brand" style="--chars:${Math.max(sign.length, 4)}" aria-hidden="true">${escapeHTML(sign)}</span>
        <div class="stage-item"><img src="${escapeHTML(cutout)}" alt="${name}" loading="lazy" decoding="async" /></div>
        ${poster}`;
}

function productCardHTML(p) {
  const outOfStock = isProductOutOfStock(p);
  const name = escapeHTML(p.name);
  const { avg, count } = getProductRatingStats(p.id);
  const rating = count
    ? `<span class="rating"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L2 9.2l7.1-.6L12 2z"/></svg>${avg.toFixed(1)} (${count})</span>`
    : `<span class="rating">New</span>`;
  const saving = p.oldPrice > p.price ? p.oldPrice - p.price : 0;
  const classes = [
    "product-card",
    outOfStock && "out-of-stock",
    p.cutout && p.image && "has-poster",
  ]
    .filter(Boolean)
    .join(" ");
  return `
    <a class="${classes}" href="/product?id=${p.id}" data-id="${p.id}">
      ${outOfStock ? `<span class="stock-badge">Stock Out</span>` : discountBadgeHTML(p.discount)}
      <button type="button" class="wishlist-btn${isInWishlist(p.id) ? " active" : ""}" data-wishlist-toggle="${p.id}" aria-label="Save ${name}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>
      </button>
      <div class="thumb stage">${stageHTML(p)}</div>
      <div class="card-body">
        <div class="card-meta">
          <span class="brand-tag">${escapeHTML(p.brand || p.category || "")}</span>
          ${rating}
        </div>
        <h3 title="${name.replace(/"/g, "&quot;")}">${name}</h3>
        <div class="price-row">
          <span class="price">${formatBDT(p.price)}</span>
          ${saving ? `<span class="old-price">${formatBDT(p.oldPrice)}</span><span class="save">Save ${formatBDT(saving)}</span>` : ""}
        </div>
        <div class="card-actions">
          <button type="button" class="add-to-cart-btn" data-quick-add="${p.id}" aria-label="Add ${name} to cart"${outOfStock ? " disabled" : ""}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1.4"/><circle cx="18" cy="21" r="1.4"/><path d="M2 3h2l2.6 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L21 7H6"/></svg>
            <span class="btn-label">${outOfStock ? "Out of Stock" : "Add to Cart"}</span>
          </button>
          ${
            outOfStock
              ? ""
              : `<button type="button" class="buy-now-btn" data-buy-now-card="${p.id}" aria-label="Buy ${name} now">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 3 14h7l-1 8 11-14h-7l1-6Z"/></svg>
            Buy Now
          </button>`
          }
        </div>
      </div>
    </a>`;
}
