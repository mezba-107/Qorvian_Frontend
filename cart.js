/* ===================================================
   QORVIAN — SHARED CART + WISHLIST MODULE
   Used by every page (home, collection, product details,
   checkout). This is the ONLY place the cart drawer,
   wishlist drawer, toast, quick-add and buy-now logic
   lives — when the real backend is wired up, this is the
   only file that needs to change.

   Requires: data.js (CART, WISHLIST, PRODUCTS,
   getProductById, formatBDT, addToCart, updateCartQty,
   removeFromCart, getCartCount, getCartTotal,
   isInWishlist, toggleWishlist, removeFromWishlist,
   getWishlistCount)

   Optional hook: if a page defines a global
   `onCartChange()` function (e.g. checkout.js does, to
   re-render the order summary), it's called after every
   cart mutation made from these drawers.
=================================================== */

/* ---------- generic gadget illustration (placeholder art) ---------- */
let __gadgetGradId = 0;
function gadgetSVG(tone = "#1a1a1a", viewBox = "0 0 300 180", variant) {
  const light = "#F6F6F6";
  const accent = "#ff523b";
  const gid = `gadgetGrad${__gadgetGradId++}`;
  const gid2 = `gadgetDark${__gadgetGradId++}`;
  const gid3 = `gadgetSheen${__gadgetGradId++}`;

  // Pick a gadget type from the tone so each placeholder slide / product
  // gets a different device (headphones, watch, earbuds, phone, speaker,
  // power bank) instead of the same picture every time.
  const key = String(tone);
  let hash = 0;
  for (let i = 0; i < key.length; i++)
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  const kind = Number.isInteger(variant) ? ((variant % 6) + 6) % 6 : hash % 6;

  const fill = `url(#${gid})`;
  const dark = `url(#${gid2})`;
  const sheen = `url(#${gid3})`;

  const shapes = [
    // 0 — over-ear headphones
    `<path d="M62 112V92c0-44 36-72 88-72s88 28 88 72v20" fill="none" stroke="${fill}" stroke-width="14" stroke-linecap="round"/>
     <path d="M78 84c8-30 34-48 72-48" fill="none" stroke="${sheen}" stroke-width="6" stroke-linecap="round" opacity=".6"/>
     <rect x="44" y="96" width="42" height="64" rx="18" fill="${fill}"/>
     <rect x="214" y="96" width="42" height="64" rx="18" fill="${fill}"/>
     <rect x="52" y="106" width="22" height="44" rx="11" fill="${dark}"/>
     <rect x="226" y="106" width="22" height="44" rx="11" fill="${dark}"/>
     <circle cx="63" cy="128" r="4" fill="${accent}"/><circle cx="237" cy="128" r="4" fill="${accent}"/>`,
    // 1 — smartwatch
    `<rect x="124" y="6" width="52" height="40" rx="10" fill="${dark}"/>
     <rect x="124" y="134" width="52" height="40" rx="10" fill="${dark}"/>
     <rect x="96" y="34" width="108" height="112" rx="28" fill="${fill}"/>
     <rect x="106" y="44" width="88" height="92" rx="20" fill="#0b0b0d"/>
     <circle cx="150" cy="90" r="30" fill="none" stroke="#ffffff22" stroke-width="3"/>
     <path d="M150 90V68M150 90l16 9" stroke="${light}" stroke-width="4" stroke-linecap="round"/>
     <circle cx="150" cy="90" r="4" fill="${accent}"/>
     <rect x="203" y="70" width="8" height="22" rx="4" fill="${dark}"/>
     <path d="M110 52c14-6 40-8 60-4" stroke="${sheen}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>`,
    // 2 — earbuds + charging case
    `<rect x="86" y="82" width="128" height="78" rx="30" fill="${fill}"/>
     <path d="M86 112h128" stroke="#00000033" stroke-width="3"/>
     <circle cx="150" cy="112" r="5" fill="${accent}"/>
     <path d="M96 96c20-10 70-12 108 0" stroke="${sheen}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>
     <g transform="translate(66 14) rotate(-14 20 40)"><rect x="8" y="30" width="14" height="58" rx="7" fill="${light}"/><circle cx="18" cy="26" r="18" fill="${light}"/><circle cx="18" cy="26" r="8" fill="#00000022"/></g>
     <g transform="translate(184 14) rotate(14 20 40) scale(-1 1) translate(-40 0)"><rect x="8" y="30" width="14" height="58" rx="7" fill="${light}"/><circle cx="18" cy="26" r="18" fill="${light}"/><circle cx="18" cy="26" r="8" fill="#00000022"/></g>`,
    // 3 — smartphone
    `<rect x="98" y="8" width="104" height="164" rx="22" fill="${fill}"/>
     <rect x="105" y="15" width="90" height="150" rx="16" fill="#0b0b0d"/>
     <rect x="136" y="21" width="28" height="7" rx="3.5" fill="#1d1d22"/>
     <rect x="115" y="42" width="70" height="34" rx="8" fill="${accent}" opacity=".9"/>
     <rect x="115" y="86" width="32" height="32" rx="8" fill="#ffffff18"/>
     <rect x="153" y="86" width="32" height="32" rx="8" fill="#ffffff18"/>
     <rect x="115" y="126" width="70" height="8" rx="4" fill="#ffffff22"/>
     <rect x="115" y="142" width="46" height="8" rx="4" fill="#ffffff14"/>
     <path d="M108 30c-4 30-4 70 0 100" stroke="${sheen}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".4"/>`,
    // 4 — bluetooth speaker
    `<rect x="62" y="40" width="176" height="110" rx="46" fill="${fill}"/>
     <g fill="#0b0b0d" opacity=".55">
       ${Array.from({ length: 5 }, (_, r) => Array.from({ length: 11 }, (_, c) => `<circle cx="${89 + c * 12.2}" cy="${68 + r * 14}" r="3.2"/>`).join("")).join("")}
     </g>
     <rect x="128" y="132" width="44" height="8" rx="4" fill="${dark}"/>
     <circle cx="150" cy="136" r="2.5" fill="${accent}"/>
     <path d="M82 54c20-8 70-12 120-4" stroke="${sheen}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>`,
    // 5 — power bank
    `<rect x="82" y="30" width="136" height="120" rx="22" fill="${fill}"/>
     <rect x="94" y="42" width="112" height="96" rx="14" fill="${dark}" opacity=".55"/>
     <path d="M156 56l-18 34h14l-8 30 24-38h-15l9-26Z" fill="${accent}"/>
     <circle cx="194" cy="52" r="3" fill="${light}"/><circle cx="194" cy="64" r="3" fill="${light}" opacity=".5"/>
     <rect x="136" y="150" width="28" height="10" rx="3" fill="${dark}"/>
     <path d="M92 44c10-10 40-14 70-12" stroke="${sheen}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>`,
  ];

  return `
  <svg viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Gadget illustration">
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="0.15" y2="1">
        <stop offset="0%" stop-color="${tone}" stop-opacity=".92"/>
        <stop offset="55%" stop-color="${tone}"/>
        <stop offset="100%" stop-color="${tone}" stop-opacity=".72"/>
      </linearGradient>
      <linearGradient id="${gid2}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${tone}" stop-opacity=".95"/>
        <stop offset="100%" stop-color="#000" stop-opacity=".28"/>
      </linearGradient>
      <linearGradient id="${gid3}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff" stop-opacity=".55"/>
        <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <ellipse cx="150" cy="170" rx="104" ry="7" fill="rgba(0,0,0,.16)"/>
    ${shapes[kind]}
  </svg>`;
}

/* ---------- product thumbnail: real uploaded image if present,
   otherwise falls back to the generated placeholder art ---------- */
function productThumbHTML(p, viewBox = "0 0 300 180", fit = "cover") {
  if (p && p.image) {
    const alt = String(p.name || "Product photo").replace(/"/g, "&quot;");
    return `<img src="${escapeHTML(cldThumb(p.image, 400))}" alt="${alt}" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:${fit};display:block;" />`;
  }
  return gadgetSVG(p ? p.tone : undefined, viewBox);
}

/* ---------- product-card thumbnail (grid/promo cards only) ----------
   Real product photos aren't always cropped to a clean square — some
   are tall marketing posters with their own background baked in — so
   a plain object-fit:contain leaves a mismatched-colour gap around
   the photo that reads like an ugly border. To fix that without ever
   cropping the real photo, this renders a softly blurred, scaled-up
   copy of the same image as a full-bleed backdrop behind it — the
   "blurred letterbox" treatment used by Spotify/Apple Music album
   art — so the padding around the photo always matches the photo
   itself. Requires the CSS .thumb-bg / .thumb-fg rules (style.css,
   Products/products.css, Products/Product details.css). Cart,
   checkout, admin and header thumbs stay on the simpler
   productThumbHTML above on purpose — they're small and don't need it. */
function productCardThumbHTML(p, viewBox = "0 0 300 180") {
  if (p && p.image) {
    const alt = String(p.name || "Product photo").replace(/"/g, "&quot;");
    const thumb = cldThumb(p.image, 640);
    const safeUrl = String(thumb).replace(/"/g, "&quot;");
    return `
      <div class="thumb-bg" style="background-image:url(&quot;${safeUrl}&quot;);" aria-hidden="true"></div>
      <img class="thumb-fg" src="${escapeHTML(thumb)}" alt="${alt}" loading="lazy" decoding="async" />`;
  }
  return gadgetSVG(p ? p.tone : undefined, viewBox);
}

/* ---------- toast ---------- */
function showToast(message) {
  if (!document.getElementById("qv-toast-css")) {
    const st = document.createElement("style");
    st.id = "qv-toast-css";
    st.textContent = `
@media (max-width: 720px) {
  .toast {
    left: 14px !important;
    right: 14px !important;
    width: auto !important;
    max-width: 420px;
    margin: 0 auto;
    translate: none !important;
    transform: translateY(14px) !important;
    bottom: calc(18px + env(safe-area-inset-bottom, 0px)) !important;
    padding: 12px 16px 12px 12px !important;
    border-radius: 16px !important;
    gap: 12px !important;
    font-size: 13px !important;
    line-height: 1.4;
    text-align: left;
    justify-content: flex-start !important;
  }
  .toast.show {
    transform: translateY(0) !important;
  }
  .toast svg {
    flex: none;
    width: 26px !important;
    height: 26px !important;
    padding: 6px;
    border-radius: 50%;
    background: #ff523b;
    color: #fff !important;
  }
  .toast span {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    min-width: 0;
  }
}`;
    document.head.appendChild(st);
  }
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg><span></span>`;
    document.body.appendChild(toast);
  }
  toast.querySelector("span").textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove("show"), 2200);
}

/* ---------- confirm dialog (replaces window.confirm) ----------
   Usage: if (!(await confirmDialog("Delete this?"))) return;
   Resolves true on OK/Enter, false on Cancel/overlay click/Esc. */
function confirmDialog(message, opts = {}) {
  const {
    title = "Are you sure?",
    confirmText = "Yes, continue",
    cancelText = "Cancel",
    danger = true,
  } = opts;
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "confirm-overlay";
    overlay.innerHTML = `
      <div class="confirm-modal" role="alertdialog" aria-modal="true" aria-label="${esc(title)}">
        <h3>${esc(title)}</h3>
        <p>${esc(message)}</p>
        <div class="confirm-actions">
          <button type="button" class="confirm-btn confirm-cancel" data-confirm-cancel>${esc(cancelText)}</button>
          <button type="button" class="confirm-btn ${danger ? "confirm-danger" : "confirm-ok"}" data-confirm-ok>${esc(confirmText)}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";

    function settle(result) {
      overlay.classList.remove("show");
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      setTimeout(() => overlay.remove(), 200);
      resolve(result);
    }
    function onKey(e) {
      if (e.key === "Escape") settle(false);
      if (e.key === "Enter") settle(true);
    }
    overlay
      .querySelector("[data-confirm-ok]")
      .addEventListener("click", () => settle(true));
    overlay
      .querySelector("[data-confirm-cancel]")
      .addEventListener("click", () => settle(false));
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) settle(false);
    });
    document.addEventListener("keydown", onKey);

    requestAnimationFrame(() => overlay.classList.add("show"));
    overlay.querySelector("[data-confirm-ok]").focus();
  });
}

/* ===================================================
   DRAWER ANIMATIONS (cart + wishlist)
   - items slide in one by one when a drawer opens
   - delete: bin lid pops, row flashes red, slides out to the
     right with a puff of particles, then the gap closes smoothly
   Respects prefers-reduced-motion.
=================================================== */
(function () {
  const css = `
  .cart-items.qd-enter .cart-item{animation:qdIn .5s cubic-bezier(.2,.9,.3,1) both;animation-delay:calc(var(--qd-i,0) * 70ms + 120ms)}
  @keyframes qdIn{from{opacity:0;transform:translateX(34px) scale(.96)}to{opacity:1;transform:none}}
  .cart-items.qd-enter .cart-empty{animation:qdIn .5s .1s cubic-bezier(.2,.9,.3,1) both}
  .cart-empty svg{animation:qdFloat 3s ease-in-out infinite}
  @keyframes qdFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}

  .cart-items{overflow-x:hidden}
  .cart-item{position:relative;transform-origin:left center}
  .cart-item .cart-item-remove{transition:background .25s ease,color .25s ease,transform .25s cubic-bezier(.2,.9,.3,1.3)}
  .cart-item .cart-item-remove:hover{background:#ffe9e6;color:#e5380b;transform:scale(1.12)}
  .cart-item .cart-item-remove:active{transform:scale(.88)}
  .cart-item .cart-item-remove svg{overflow:visible}
  .cart-item .cart-item-remove .qd-lid{transform-box:fill-box;transform-origin:20% 100%;transition:transform .25s ease}
  .cart-item .cart-item-remove:hover .qd-lid{transform:rotate(-18deg) translateY(-1px)}

  .cart-item.qd-removing{pointer-events:none;overflow:hidden}
  .cart-item.qd-removing .cart-item-remove{background:#e5380b;color:#fff;box-shadow:0 0 0 6px rgba(229,56,11,.16);
    animation:qdShake .38s ease}
  .cart-item.qd-heart .cart-item-remove{background:#ff2d55;box-shadow:0 0 0 6px rgba(255,45,85,.16)}
  .cart-item.qd-removing .cart-item-remove .qd-lid{transform:rotate(-32deg) translate(-1px,-2px)}
  @keyframes qdShake{0%,100%{transform:rotate(0) scale(1)}25%{transform:rotate(-16deg) scale(1.25)}60%{transform:rotate(12deg) scale(1.2)}85%{transform:rotate(-4deg) scale(1.1)}}
  .qd-wash{position:absolute;inset:0;z-index:2;pointer-events:none;
    background:linear-gradient(90deg,rgba(255,82,59,0) 0%,rgba(255,82,59,.10) 45%,rgba(255,82,59,.34) 88%,rgba(255,255,255,.75) 99%,rgba(255,255,255,0) 100%)}
  .cart-item.qd-heart .qd-wash{background:linear-gradient(90deg,rgba(255,45,85,0) 0%,rgba(255,45,85,.10) 45%,rgba(255,45,85,.32) 88%,rgba(255,255,255,.75) 99%,rgba(255,255,255,0) 100%)}
  .cart-item-qty span{display:inline-block;will-change:transform,opacity}
  .cart-item-qty button{transition:background .2s ease,color .2s ease}
  .cart-item-qty button.qd-last:hover{background:#ffe1db;color:#e5380b}
  .cart-item-price,.cart-subtotal-row span:last-child{display:inline-block;transform-origin:right center}

  .qd-puff{position:fixed;z-index:2147483000;pointer-events:none;border-radius:50%;will-change:transform,opacity}

  @media (prefers-reduced-motion: reduce){
    .cart-items.qd-enter .cart-item,.cart-items.qd-enter .cart-empty,.cart-empty svg{animation:none !important}
  }`;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  const reduced = () =>
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function puffAt(cx, cy, kind, n) {
    const cols =
      kind === "heart"
        ? ["#ff2d55", "#ff6b81", "#ffb3c1", "#ffffff"]
        : ["#ff523b", "#ff8a4d", "#ffd23f", "#d4d4da", "#ffffff"];
    n = n || 12;
    for (let i = 0; i < n; i++) {
      const d = document.createElement("div");
      const sz = 4 + Math.random() * 6;
      d.className = "qd-puff";
      d.style.cssText = `left:${cx - sz / 2}px;top:${cy - sz / 2}px;width:${sz}px;height:${sz}px;background:${cols[i % cols.length]}`;
      document.body.appendChild(d);
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 26 + Math.random() * 34;
      const a = d.animate(
        [
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          {
            transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist - 10}px) scale(.1)`,
            opacity: 0,
          },
        ],
        {
          duration: 520 + Math.random() * 220,
          easing: "cubic-bezier(.2,.7,.3,1)",
        },
      );
      a.onfinish = () => d.remove();
    }
  }
  const mid = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  /* Delete animation (cart + wishlist rows)
     CART  : the product photo arcs across the row and gets swallowed by the trash can
             (lid open -> photo drops in -> lid SLAMS shut, can jolts, red shock ring + dust).
     FAV   : a heart pops over the photo, cracks down the middle and the two halves fall away.
     Then the empty row folds up so the rows underneath glide up, and done() does the real delete. */
  const QDX_CSS = `
  .cart-item.qd-removing .cart-item-remove{animation:none !important}
  .cart-item.qd-slam .cart-item-remove .qd-lid{transform:none !important;transition:transform .12s cubic-bezier(.5,2.2,.5,1) !important}
  .qdx-ring{position:fixed;z-index:2147483000;pointer-events:none;border-radius:50%;border:3px solid #e5380b;will-change:transform,opacity}
  .qdx-heart{position:fixed;z-index:2147483000;pointer-events:none;width:58px;height:58px;filter:drop-shadow(0 6px 10px rgba(255,45,85,.45))}
  .qdx-heart>div{position:absolute;inset:0;will-change:transform,opacity}
  .qdx-heart svg{display:block;width:100% !important;height:100% !important}
  .qdx-crack{position:fixed;z-index:2147483001;pointer-events:none;width:3px;height:46px;border-radius:3px;
    background:linear-gradient(180deg,transparent,#fff,transparent);box-shadow:0 0 12px 3px rgba(255,255,255,.9)}
  `;
  const QDX_HEART =
    '<svg viewBox="0 0 24 24"><path fill="#ff2d55" d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.5 3 5 6.4 5c2 0 3.6 1.1 4.6 2.7C12 6.1 13.6 5 15.6 5 19 5 20.8 8.5 19.5 11.8 17.5 16.4 12 21 12 21z"/><path fill="#fff" fill-opacity=".35" d="M7.2 7.2c-1.5.2-2.6 1.6-2.4 3.2.1.7.4 1.1.7.5.3-1.4 1.2-2.7 2.5-3 .5-.1.4-.8-.8-.7z"/></svg>';

  window.animateRemove = function (row, done, kind) {
    if (!row || row.classList.contains("qd-removing")) return;
    const wrap = row.parentElement;
    if (wrap) wrap.classList.remove("qd-enter");
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      done();
    };
    row.classList.add("qd-removing");
    if (kind === "heart") row.classList.add("qd-heart");
    if (reduced()) {
      row.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 200,
        fill: "forwards",
      }).onfinish = finish;
      setTimeout(finish, 400);
      return;
    }
    if (!document.getElementById("qdx-css")) {
      const st = document.createElement("style");
      st.id = "qdx-css";
      st.textContent = QDX_CSS;
      document.head.appendChild(st);
    }

    const cs = getComputedStyle(row);
    const h = row.offsetHeight;
    const thumb = row.querySelector(".cart-item-thumb");
    const info = row.querySelector(".cart-item-info");
    const price = row.querySelector(".cart-item-price");
    const btn = row.querySelector(".cart-item-remove");
    const F = { fill: "forwards" };

    // text + price drift away first so the photo has a clear path
    [info, price].forEach((el, k) => {
      if (!el) return;
      el.animate(
        [
          { transform: "none", opacity: 1, filter: "none" },
          { transform: "translateX(-26px)", opacity: 0, filter: "blur(4px)" },
        ],
        { duration: 300, delay: k * 40, easing: "ease-in", ...F },
      );
    });

    let foldAt;
    if (kind === "heart") {
      /* ---------- FAV: the heart cracks in two ---------- */
      foldAt = 760;
      const p = thumb ? mid(thumb) : { x: innerWidth / 2, y: innerHeight / 2 };
      if (thumb)
        thumb.animate(
          [
            { transform: "none", opacity: 1 },
            { transform: "scale(.82)", opacity: 0.35, offset: 0.5 },
            { transform: "scale(.6)", opacity: 0 },
          ],
          { duration: 420, delay: 60, easing: "ease-in", ...F },
        );
      const box = document.createElement("div");
      box.className = "qdx-heart";
      box.style.cssText = `left:${p.x - 29}px;top:${p.y - 29}px`;
      const L = document.createElement("div"),
        R = document.createElement("div");
      L.innerHTML = R.innerHTML = QDX_HEART;
      L.style.clipPath =
        "polygon(0 0,52% 0,44% 22%,56% 40%,46% 60%,54% 80%,50% 100%,0 100%)";
      R.style.clipPath =
        "polygon(52% 0,100% 0,100% 100%,50% 100%,54% 80%,46% 60%,56% 40%,44% 22%)";
      box.append(L, R);
      document.body.appendChild(box);
      // pop in (both halves together)
      const pop = [
        { transform: "scale(0) rotate(-20deg)", opacity: 0 },
        { transform: "scale(1.3) rotate(6deg)", opacity: 1, offset: 0.6 },
        { transform: "scale(1) rotate(0)", opacity: 1 },
      ];
      [L, R].forEach((el) =>
        el.animate(pop, { duration: 260, delay: 80, easing: "ease-out", ...F }),
      );
      // crack: white flash line, then the halves fall apart
      setTimeout(() => {
        const cr = document.createElement("div");
        cr.className = "qdx-crack";
        cr.style.cssText = `left:${p.x - 1.5}px;top:${p.y - 23}px`;
        document.body.appendChild(cr);
        cr.animate(
          [
            { transform: "scaleY(.2)", opacity: 1 },
            { transform: "scaleY(1.3)", opacity: 1, offset: 0.4 },
            { transform: "scaleY(1.3)", opacity: 0 },
          ],
          { duration: 220, easing: "ease-out" },
        ).onfinish = () => cr.remove();
        puffAt(p.x, p.y, "heart", 12);
        const fall = (el, dx, rot) =>
          el.animate(
            [
              { transform: "translate(0,0) rotate(0)", opacity: 1 },
              {
                transform: `translate(${dx * 0.5}px,-8px) rotate(${rot * 0.3}deg)`,
                opacity: 1,
                offset: 0.25,
              },
              {
                transform: `translate(${dx}px,90px) rotate(${rot}deg)`,
                opacity: 0,
              },
            ],
            { duration: 620, easing: "cubic-bezier(.4,0,.9,.6)", ...F },
          );
        fall(L, -30, -42);
        fall(R, 30, 38);
        setTimeout(() => box.remove(), 700);
      }, 380);
    } else {
      /* ---------- CART: the photo is swallowed by the trash can ---------- */
      foldAt = 800;
      if (thumb && btn) {
        const a = mid(thumb),
          b = mid(btn);
        const dx = b.x - a.x,
          dy = b.y - a.y;
        thumb.style.position = "relative";
        thumb.style.zIndex = "6";
        thumb.animate(
          [
            { transform: "none", opacity: 1, offset: 0 },
            {
              transform: `translate(${dx * 0.3}px,${dy * 0.3 - 30}px) scale(.85) rotate(-14deg)`,
              opacity: 1,
              offset: 0.42,
            },
            {
              transform: `translate(${dx * 0.8}px,${dy * 0.8 - 6}px) scale(.38) rotate(14deg)`,
              opacity: 1,
              offset: 0.85,
            },
            {
              transform: `translate(${dx}px,${dy}px) scale(.1) rotate(26deg)`,
              opacity: 0,
            },
          ],
          {
            duration: 500,
            delay: 90,
            easing: "cubic-bezier(.5,0,.75,.55)",
            ...F,
          },
        );
        // little dust trail behind the flying photo
        const t0 = performance.now() + 90;
        const trail = setInterval(() => {
          const now = performance.now();
          if (now < t0) return;
          if (now > t0 + 440) return clearInterval(trail);
          const q = mid(thumb);
          const d = document.createElement("div");
          const sz = 4 + Math.random() * 4;
          d.className = "qd-puff";
          d.style.cssText = `left:${q.x - sz / 2}px;top:${q.y - sz / 2}px;width:${sz}px;height:${sz}px;background:${Math.random() < 0.5 ? "#ff8a4d" : "#d4d4da"}`;
          document.body.appendChild(d);
          d.animate(
            [
              { transform: "scale(1)", opacity: 0.9 },
              { transform: "translate(-6px,8px) scale(.1)", opacity: 0 },
            ],
            { duration: 380, easing: "ease-out" },
          ).onfinish = () => d.remove();
        }, 35);
        // the trash can gulps it: lid slams, can jolts, red shock ring + dust
        setTimeout(() => {
          row.classList.add("qd-slam");
          btn.animate(
            [
              { transform: "scale(1) rotate(0)" },
              { transform: "scale(1.4) rotate(-12deg)", offset: 0.25 },
              { transform: "scale(.9) rotate(9deg)", offset: 0.55 },
              { transform: "scale(1.12) rotate(-4deg)", offset: 0.8 },
              { transform: "scale(1) rotate(0)" },
            ],
            { duration: 420, easing: "ease-out" },
          );
          const ring = document.createElement("div");
          ring.className = "qdx-ring";
          ring.style.cssText = `left:${b.x - 14}px;top:${b.y - 14}px;width:28px;height:28px`;
          document.body.appendChild(ring);
          ring.animate(
            [
              { transform: "scale(.6)", opacity: 0.9 },
              { transform: "scale(3.4)", opacity: 0 },
            ],
            { duration: 520, easing: "cubic-bezier(.2,.7,.3,1)" },
          ).onfinish = () => ring.remove();
          puffAt(b.x, b.y, kind, 12);
          // red wash sweeps over the row
          const wash = document.createElement("div");
          wash.className = "qd-wash";
          row.appendChild(wash);
          wash.animate(
            [
              { transform: "translateX(-102%)", opacity: 1 },
              { transform: "translateX(0)", opacity: 1, offset: 0.65 },
              { transform: "translateX(102%)", opacity: 0 },
            ],
            { duration: 420, easing: "cubic-bezier(.55,0,.35,1)", ...F },
          );
        }, 560);
      }
    }

    setTimeout(() => {
      const fold = row.animate(
        [
          {
            height: h + "px",
            paddingTop: cs.paddingTop,
            paddingBottom: cs.paddingBottom,
            borderBottomWidth: cs.borderBottomWidth,
          },
          {
            height: "0px",
            paddingTop: "0px",
            paddingBottom: "0px",
            borderBottomWidth: "0px",
          },
        ],
        {
          duration: 340,
          easing: "cubic-bezier(.65,0,.25,1)",
          fill: "forwards",
        },
      );
      fold.onfinish = finish;
    }, foldAt);
    setTimeout(finish, 1700); // safety net
  };

  /* ---------- quantity change animations ---------- */
  window.qdTween = function (el, to, fmt, dur) {
    if (!el) return;
    const from =
      el._qdVal != null
        ? el._qdVal
        : parseFloat(String(el.textContent).replace(/[^0-9.]/g, "")) || 0;
    el._qdVal = to;
    cancelAnimationFrame(el._qdRaf);
    if (reduced() || from === to) {
      el.textContent = fmt(to);
      return;
    }
    const t0 = performance.now();
    dur = dur || 420;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(from + (to - from) * e));
      if (p < 1) el._qdRaf = requestAnimationFrame(step);
    };
    el._qdRaf = requestAnimationFrame(step);
  };
  window.qdPulse = function (el, up) {
    if (!el || reduced()) return;
    const col = up ? "#16a34a" : "#e5380b";
    const base = getComputedStyle(el).color;
    el.animate(
      [
        { transform: "scale(1)", color: base },
        { transform: "scale(1.22)", color: col, offset: 0.35 },
        { transform: "scale(1)", color: base },
      ],
      { duration: 520, easing: "cubic-bezier(.3,1.3,.5,1)" },
    );
  };
  window.qdRoll = function (span, text, dir) {
    if (!span) return;
    span.dataset.val = text;
    if (reduced()) {
      span.textContent = text;
      return;
    }
    span.getAnimations().forEach((a) => a.cancel());
    const out = span.animate(
      [
        { transform: "translateY(0)", opacity: 1 },
        { transform: `translateY(${dir > 0 ? -80 : 80}%)`, opacity: 0 },
      ],
      { duration: 110, easing: "ease-in", fill: "forwards" },
    );
    out.onfinish = () => {
      span.textContent = span.dataset.val;
      out.cancel();
      span.animate(
        [
          { transform: `translateY(${dir > 0 ? 80 : -80}%)`, opacity: 0 },
          { transform: "translateY(0)", opacity: 1 },
        ],
        { duration: 300, easing: "cubic-bezier(.2,1.5,.4,1)" },
      );
    };
  };
  window.qdBump = function (el) {
    if (!el || reduced()) return;
    el.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(.78)", offset: 0.3 },
        { transform: "scale(1.15)", offset: 0.65 },
        { transform: "scale(1)" },
      ],
      { duration: 280, easing: "ease-out" },
    );
  };
})();

function fireCartChange() {
  if (typeof onCartChange === "function") onCartChange();
}

/* ===================================================
   CART DRAWER
=================================================== */
function buildCartDrawer() {
  if (document.querySelector("[data-cart-overlay]")) return;

  const overlay = document.createElement("div");
  overlay.className = "cart-overlay";
  overlay.setAttribute("data-cart-overlay", "");
  overlay.innerHTML = `
    <aside class="cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div class="cart-drawer-head">
        <h3>Your Cart<span class="cart-count-label" data-cart-count-label></span></h3>
        <button class="cart-close" type="button" data-cart-close aria-label="Close cart">&times;</button>
      </div>
      <div class="cart-items" data-cart-items></div>
      <div class="cart-drawer-foot" data-cart-foot></div>
    </aside>`;
  document.body.appendChild(overlay);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeCartDrawer();
  });
  overlay
    .querySelector("[data-cart-close]")
    .addEventListener("click", closeCartDrawer);

  document.querySelectorAll("[data-cart-toggle]").forEach((btn) => {
    btn.addEventListener("click", openCartDrawer);
  });
}

function renderCartDrawer(enter = false) {
  const itemsWrap = document.querySelector("[data-cart-items]");
  const footWrap = document.querySelector("[data-cart-foot]");
  const countLabel = document.querySelector("[data-cart-count-label]");
  if (!itemsWrap) return;

  countLabel.textContent = CART.length ? `(${getCartCount()})` : "";
  itemsWrap.classList.toggle("qd-enter", !!enter);

  if (!CART.length) {
    itemsWrap.innerHTML = `
      <div class="cart-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1.4"/><circle cx="18" cy="21" r="1.4"/><path d="M2 3h2l2.6 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L21 7H6"/></svg>
        <p>Your cart is empty</p>
      </div>`;
    footWrap.innerHTML = `<button class="btn btn-secondary btn-block" type="button" data-cart-continue>Continue Shopping</button>`;
    footWrap
      .querySelector("[data-cart-continue]")
      .addEventListener("click", closeCartDrawer);
    return;
  }

  itemsWrap.innerHTML = CART.map(
    (item, i) => `
    <div class="cart-item" style="--qd-i:${i}">
      <div class="cart-item-thumb">${productThumbHTML(item)}</div>
      <div class="cart-item-info">
        <h4>${escapeHTML(item.name)}</h4>
        ${item.noVariant ? "" : `<div class="cart-item-meta">Variant ${item.size}</div>`}
        <div class="cart-item-qty">
          <button type="button" class="${item.qty === 1 ? "qd-last" : ""}" data-cart-qty-minus="${i}" aria-label="Decrease quantity">−</button>
          <span>${item.qty}</span>
          <button type="button" data-cart-qty-plus="${i}" aria-label="Increase quantity">+</button>
        </div>
      </div>
      <div class="cart-item-side">
        <button class="cart-item-remove" type="button" data-cart-remove="${i}" aria-label="Remove item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g class="qd-lid"><path d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></g><path d="M18 7l-1 13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 7"/></svg>
        </button>
        <span class="cart-item-price">${formatBDT(item.price * item.qty)}</span>
      </div>
    </div>
  `,
  ).join("");

  footWrap.innerHTML = `
    <div class="cart-subtotal-row"><span>Subtotal</span><span>${formatBDT(getCartTotal())}</span></div>
    <a href="/Checkout/Checkout.html" class="btn btn-primary btn-block">Checkout</a>`;

  const subEl = () =>
    footWrap.querySelector(".cart-subtotal-row span:last-child");
  const popBadges = () =>
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      if (!el.getClientRects().length) return;
      el.classList.remove("qfx-pop");
      void el.offsetWidth;
      el.classList.add("qfx-pop");
      el.addEventListener(
        "animationend",
        () => el.classList.remove("qfx-pop"),
        { once: true },
      );
    });

  itemsWrap
    .querySelectorAll("[data-cart-qty-minus],[data-cart-qty-plus]")
    .forEach((btn) => {
      const plus = btn.hasAttribute("data-cart-qty-plus");
      btn.addEventListener("click", () => {
        const row = btn.closest(".cart-item");
        if (!row || row.classList.contains("qd-removing")) return;
        const i = Number(
          plus ? btn.dataset.cartQtyPlus : btn.dataset.cartQtyMinus,
        );
        const item = CART[i];
        if (!item) return;
        const next = item.qty + (plus ? 1 : -1);
        qdBump(btn);

        // quantity would hit 0 -> play the delete animation, then really remove it
        if (next <= 0) {
          qdTween(
            subEl(),
            getCartTotal() - item.price * item.qty,
            formatBDT,
            500,
          );
          qdPulse(subEl(), false);
          animateRemove(row, () => {
            removeFromCart(i);
            renderCartDrawer(!CART.length);
            fireCartChange();
          });
          return;
        }

        updateCartQty(i, next);
        qdRoll(
          row.querySelector(".cart-item-qty span"),
          String(next),
          plus ? 1 : -1,
        );
        const priceEl = row.querySelector(".cart-item-price");
        qdTween(priceEl, item.price * next, formatBDT);
        qdPulse(priceEl, plus);
        qdTween(subEl(), getCartTotal(), formatBDT);
        qdPulse(subEl(), plus);
        const label = document.querySelector("[data-cart-count-label]");
        if (label) {
          label.textContent = `(${getCartCount()})`;
          qdPulse(label, plus);
        }
        row
          .querySelector("[data-cart-qty-minus]")
          .classList.toggle("qd-last", next === 1);
        popBadges();
        fireCartChange();
      });
    });
  itemsWrap.querySelectorAll("[data-cart-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = Number(btn.dataset.cartRemove);
      const row = btn.closest(".cart-item");
      const item = CART[i];
      if (item && !row.classList.contains("qd-removing")) {
        qdTween(
          subEl(),
          getCartTotal() - item.price * item.qty,
          formatBDT,
          500,
        );
        qdPulse(subEl(), false);
      }
      animateRemove(row, () => {
        removeFromCart(i);
        renderCartDrawer(!CART.length);
        fireCartChange();
      });
    });
  });
}

function openCartDrawer() {
  buildCartDrawer();
  renderCartDrawer(true);
  document.querySelector("[data-cart-overlay]").classList.add("show");
  document.body.style.overflow = "hidden";
}
function closeCartDrawer() {
  const overlay = document.querySelector("[data-cart-overlay]");
  if (!overlay) return;
  overlay.classList.remove("show");
  document.body.style.overflow = "";
}
function initCartDrawer() {
  buildCartDrawer();
}

/* ---------- quick add-to-cart (product & promo cards) ---------- */
function initQuickAdd() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-quick-add]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const product = getProductById(btn.dataset.quickAdd);
    if (!product) return;
    if (isProductOutOfStock(product)) {
      showToast(`${product.name} is out of stock`);
      return;
    }
    addToCart(product, firstAvailableSize(product), 1);
    showToast(`Added ${product.name} to cart`);
    fireCartChange();
    // Product flies to the header cart, then the drawer opens.
    window.qorFx.flyToCart(btn, () => openCartDrawer());
  });
}

/* ---------- buy now (product & promo cards) ---------- */
function initBuyNow() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-buy-now-card]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const product = getProductById(btn.dataset.buyNowCard);
    if (!product) return;
    if (isProductOutOfStock(product)) {
      showToast(`${product.name} is out of stock`);
      return;
    }
    addToCart(product, firstAvailableSize(product), 1);
    window.qorFx.rushTo(btn, "/Checkout/Checkout.html", e);
  });
}

/* ===================================================
   WISHLIST DRAWER
=================================================== */
function buildWishlistDrawer() {
  if (document.querySelector("[data-wishlist-overlay]")) return;

  const overlay = document.createElement("div");
  overlay.className = "cart-overlay";
  overlay.setAttribute("data-wishlist-overlay", "");
  overlay.innerHTML = `
    <aside class="cart-drawer" role="dialog" aria-modal="true" aria-label="Wishlist">
      <div class="cart-drawer-head">
        <h3>Wishlist<span class="cart-count-label" data-wishlist-count-label></span></h3>
        <button class="cart-close" type="button" data-wishlist-close aria-label="Close wishlist">&times;</button>
      </div>
      <div class="cart-items" data-wishlist-items></div>
      <div class="cart-drawer-foot" data-wishlist-foot></div>
    </aside>`;
  document.body.appendChild(overlay);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeWishlistDrawer();
  });
  overlay
    .querySelector("[data-wishlist-close]")
    .addEventListener("click", closeWishlistDrawer);

  document.querySelectorAll("[data-wishlist-toggle-drawer]").forEach((btn) => {
    btn.addEventListener("click", openWishlistDrawer);
  });
}

function renderWishlistDrawer(enter = false) {
  const itemsWrap = document.querySelector("[data-wishlist-items]");
  const footWrap = document.querySelector("[data-wishlist-foot]");
  const countLabel = document.querySelector("[data-wishlist-count-label]");
  if (!itemsWrap) return;

  countLabel.textContent = WISHLIST.length ? `(${getWishlistCount()})` : "";
  itemsWrap.classList.toggle("qd-enter", !!enter);

  if (!WISHLIST.length) {
    itemsWrap.innerHTML = `
      <div class="cart-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>
        <p>Your wishlist is empty</p>
      </div>`;
    footWrap.innerHTML = `<button class="btn btn-secondary btn-block" type="button" data-wishlist-continue>Continue Shopping</button>`;
    footWrap
      .querySelector("[data-wishlist-continue]")
      .addEventListener("click", closeWishlistDrawer);
    return;
  }

  itemsWrap.innerHTML = WISHLIST.map(
    (item, i) => `
    <div class="cart-item" style="--qd-i:${i}">
      <div class="cart-item-thumb">${productThumbHTML(item)}</div>
      <div class="cart-item-info">
        <h4>${escapeHTML(item.name)}</h4>
        <div class="cart-item-meta">${formatBDT(item.price)}</div>
        <button type="button" class="wishlist-add-btn" data-wishlist-add="${escapeHTML(item.productId)}">Add to Cart</button>
      </div>
      <div class="cart-item-side">
        <button class="cart-item-remove" type="button" data-wishlist-remove="${escapeHTML(item.productId)}" aria-label="Remove item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g class="qd-lid"><path d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></g><path d="M18 7l-1 13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 7"/></svg>
        </button>
      </div>
    </div>
  `,
  ).join("");

  footWrap.innerHTML = "";

  itemsWrap.querySelectorAll("[data-wishlist-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.wishlistRemove;
      animateRemove(
        btn.closest(".cart-item"),
        () => {
          removeFromWishlist(id);
          syncWishlistButtons();
          renderWishlistDrawer(!WISHLIST.length);
        },
        "heart",
      );
    });
  });
  itemsWrap.querySelectorAll("[data-wishlist-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = getProductById(btn.dataset.wishlistAdd);
      if (!p) return;
      if (isProductOutOfStock(p)) {
        showToast(`${p.name} is out of stock`);
        return;
      }
      addToCart(p, firstAvailableSize(p), 1);
      showToast(`Added ${p.name} to cart`);
      fireCartChange();
      // Same animation as the other pages: button -> "Added" check, product
      // flies to the header cart, cart bounces, count pops. Drawer stays open.
      window.qorFx.flyToCart(btn);
    });
  });
}

function openWishlistDrawer() {
  buildWishlistDrawer();
  renderWishlistDrawer(true);
  document.querySelector("[data-wishlist-overlay]").classList.add("show");
  document.body.style.overflow = "hidden";
}
function closeWishlistDrawer() {
  const overlay = document.querySelector("[data-wishlist-overlay]");
  if (!overlay) return;
  overlay.classList.remove("show");
  document.body.style.overflow = "";
}
function initWishlistDrawer() {
  buildWishlistDrawer();
}

function syncWishlistButtons() {
  document.querySelectorAll("[data-wishlist-toggle]").forEach((btn) => {
    btn.classList.toggle("active", isInWishlist(btn.dataset.wishlistToggle));
  });
}

function initWishlistToggle() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wishlist-toggle]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const product = getProductById(btn.dataset.wishlistToggle);
    if (!product) return;
    const added = toggleWishlist(product);
    btn.classList.toggle("active", added);
    if (added) window.qorFx.wishlistAdded(btn);
    else window.qorFx.wishlistRemoved(btn);
    showToast(
      added
        ? `Added ${product.name} to wishlist`
        : `Removed ${product.name} from wishlist`,
    );
    renderWishlistDrawer();
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  await KIVIX_READY;
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    el.textContent = getCartCount();
  });
  document.querySelectorAll("[data-wishlist-count]").forEach((el) => {
    el.textContent = getWishlistCount();
  });
  initCartDrawer();
  initWishlistDrawer();
  initQuickAdd();
  initBuyNow();
  initWishlistToggle();
});

/* ===================================================
   DISCOUNT BADGE + ADD-TO-CART / WISHLIST ANIMATIONS  (v4)

   Badge   : 20%+ "hot"  -> flowing pink-red gradient, breathing glow,
                             shine sweep, twinkle
             50%+ "mega"  -> real fire: flickering flames on top, rising
                             embers, molten gradient, hot glow, shake
             (thresholds: discountBadgeHTML() in data.js)
   Cart    : press squish, green wipe + drawn check ("Added"), product
             image glides in an arc to the header cart, cart bounces,
             count pops. Clean - no confetti.
   Wishlist: heart springs, halo ring, little hearts float up, header
             heart bounces. Un-saving = quiet shrink.
   Respects prefers-reduced-motion. Injects its own CSS.
   =================================================== */
(function () {
  const css = `
  /* ---------- discount badges ---------- */
  /* 20%-49%  "hot"  : flowing pink-red gradient, soft breathing glow, shine, twinkle */
  .badge.badge-hot{position:absolute;overflow:hidden;isolation:isolate;color:#fff !important;
    font-size:12.5px;font-weight:800;letter-spacing:.03em;text-shadow:0 1px 2px rgba(120,0,30,.45);will-change:transform;
    background:linear-gradient(115deg,#ff2a4d,#ff2d8a,#ff6a2f,#ff2a4d) !important;background-size:300% 100%;
    box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -2px 4px rgba(120,0,30,.22),0 6px 16px -4px rgba(255,45,90,.6) !important;
    animation:qbFlow 3.2s linear infinite,qbHot 2.2s ease-in-out infinite}
  .pdp-price .badge.badge-hot{position:relative}
  .badge.badge-hot::after{content:"";position:absolute;top:0;bottom:0;left:0;width:50%;
    background:linear-gradient(105deg,transparent 0%,rgba(255,255,255,.75) 50%,transparent 100%);
    transform:translateX(-130%) skewX(-18deg);pointer-events:none;z-index:2;animation:qbShine 2.8s ease-in-out infinite}
  .badge.badge-hot::before{content:"\\2726";position:absolute;top:1px;right:4px;font-size:8px;line-height:1;color:#fff;
    z-index:1;text-shadow:none;animation:qbTwinkle 1.4s ease-in-out infinite}

  /* 50%+  "mega" : real fire - flickering flames on top, rising embers, molten gradient, hot glow */
  .badge.badge-mega{position:absolute;overflow:visible !important;isolation:isolate;background:none !important;
    box-shadow:none !important;padding:0 !important;border-radius:999px;color:#fff !important;will-change:transform;
    animation:qbShake 3.4s ease-in-out infinite}
  .pdp-price .badge.badge-mega{position:relative;margin:14px 6px 0}
  .product-card .badge.badge-mega{top:30px}
  .promo-card .badge.badge-mega{top:32px}
  .badge.badge-mega::before{content:"";position:absolute;inset:0;border-radius:999px;z-index:-1;
    animation:qbFireGlow 1.1s ease-in-out infinite alternate}
  .badge-mega .qb-body{position:relative;z-index:1;display:inline-flex;align-items:center;gap:4px;
    padding:5px 12px 5px 9px;border-radius:999px;overflow:hidden;font-size:13.5px;font-weight:800;letter-spacing:.03em;
    background:linear-gradient(120deg,#a00a0a,#e5380b,#ff8a00,#e5380b,#a00a0a);background-size:300% 100%;
    box-shadow:inset 0 1px 0 rgba(255,236,160,.65),inset 0 -3px 6px rgba(90,0,0,.38);
    text-shadow:0 1px 2px rgba(90,0,0,.75);animation:qbFlow 1.8s linear infinite}
  .badge-mega .qb-body::after{content:"";position:absolute;top:0;bottom:0;left:0;width:45%;
    background:linear-gradient(105deg,transparent 0%,rgba(255,255,255,.7) 50%,transparent 100%);
    transform:translateX(-130%) skewX(-18deg);pointer-events:none;animation:qbShine 2.2s ease-in-out infinite}
  .badge-mega .qb-ico{position:relative;z-index:1;width:13px;height:13px;flex:none;color:#fff3b0;
    filter:drop-shadow(0 0 3px rgba(255,200,40,.95));transform-origin:50% 90%;animation:qbFlame .5s ease-in-out infinite alternate}

  .badge-mega .qb-flames{position:absolute;left:7px;right:7px;bottom:calc(100% - 6px);height:28px;z-index:0;
    display:flex;justify-content:space-between;align-items:flex-end;pointer-events:none;
    filter:drop-shadow(0 0 5px rgba(255,120,0,.95))}
  .badge-mega .qb-flames i{position:relative;display:block;width:var(--w);height:calc(var(--w) * 1.35);
    transform-origin:50% 100%;animation:qbLick var(--d) ease-in-out infinite alternate;animation-delay:var(--l)}
  .badge-mega .qb-flames i::before{content:"";position:absolute;left:0;bottom:1px;width:100%;aspect-ratio:1;
    border-radius:0 50% 50% 50%;transform:rotate(45deg);
    background:radial-gradient(circle at 50% 62%,#fff8b8 0%,#ffd23f 26%,#ff8a00 58%,#ff3d00 100%)}
  .badge-mega .qb-flames i:nth-child(1){--w:9px;--d:.55s;--l:-.2s}
  .badge-mega .qb-flames i:nth-child(2){--w:13px;--d:.7s;--l:-.4s}
  .badge-mega .qb-flames i:nth-child(3){--w:17px;--d:.6s;--l:-.1s}
  .badge-mega .qb-flames i:nth-child(4){--w:13px;--d:.75s;--l:-.5s}
  .badge-mega .qb-flames i:nth-child(5){--w:9px;--d:.5s;--l:-.3s}

  .badge-mega .qb-embers{position:absolute;inset:0;z-index:2;pointer-events:none}
  .badge-mega .qb-embers b{position:absolute;bottom:60%;width:3px;height:3px;border-radius:50%;
    background:#ffd23f;box-shadow:0 0 5px 1px #ff8a00;opacity:0;animation:qbEmber var(--d) ease-out infinite;animation-delay:var(--l)}
  .badge-mega .qb-embers b:nth-child(1){left:18%;--dx:-6px;--d:1.5s;--l:0s}
  .badge-mega .qb-embers b:nth-child(2){left:42%;--dx:5px;--d:1.8s;--l:-.6s}
  .badge-mega .qb-embers b:nth-child(3){left:66%;--dx:-4px;--d:1.4s;--l:-1s}
  .badge-mega .qb-embers b:nth-child(4){left:84%;--dx:7px;--d:1.7s;--l:-.3s}

  @keyframes qbShine{0%{transform:translateX(-130%) skewX(-18deg)}35%,100%{transform:translateX(340%) skewX(-18deg)}}
  @keyframes qbFlow{from{background-position:0 0}to{background-position:300% 0}}
  @keyframes qbHot{
    0%,100%{transform:scale(1);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -2px 4px rgba(120,0,30,.22),0 6px 16px -4px rgba(255,45,90,.55),0 0 0 0 rgba(255,45,90,.55)}
    50%{transform:scale(1.06);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -2px 4px rgba(120,0,30,.22),0 8px 20px -3px rgba(255,45,90,.85),0 0 0 7px rgba(255,45,90,0)}}
  @keyframes qbFireGlow{
    from{box-shadow:0 0 10px 1px rgba(255,120,0,.7),0 0 22px 4px rgba(255,60,0,.32)}
    to{box-shadow:0 0 16px 3px rgba(255,170,0,.9),0 0 32px 9px rgba(255,60,0,.5)}}
  @keyframes qbTwinkle{0%,100%{opacity:.2;transform:scale(.6) rotate(0)}50%{opacity:1;transform:scale(1.3) rotate(45deg)}}
  @keyframes qbShake{0%,72%,100%{rotate:0deg}75%{rotate:-6deg}79%{rotate:5deg}83%{rotate:-4deg}87%{rotate:3deg}91%{rotate:-1deg}}
  @keyframes qbFlame{from{transform:scale(1,1) rotate(-8deg)}to{transform:scale(1.15,1.35) rotate(8deg)}}
  @keyframes qbLick{
    0%{transform:scale(.85,.7) skewX(-8deg)}35%{transform:scale(1.05,1.12) skewX(5deg)}
    70%{transform:scale(.92,.85) skewX(-4deg)}100%{transform:scale(1.1,1.22) skewX(7deg)}}
  @keyframes qbEmber{0%{transform:translate(0,4px) scale(1);opacity:0}15%{opacity:1}100%{transform:translate(var(--dx),-32px) scale(.25);opacity:0}}

  /* ---------- fly / fx layers ---------- */
  .qfx-fly{position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;will-change:transform,opacity;
    background-size:cover;background-position:center;background-color:#fff;
    border:3px solid #fff;box-shadow:0 16px 34px -8px rgba(0,0,0,.45)}
  .qfx-heartfly{background:none !important;border:0 !important;box-shadow:none !important;color:#ff2d55;
    filter:drop-shadow(0 4px 10px rgba(255,45,85,.65)) drop-shadow(0 0 6px rgba(255,107,129,.8))}
  .qfx-heartfly svg{width:100%;height:100%;display:block}
  .qfx-fly{box-shadow:0 18px 36px -8px rgba(0,0,0,.5),0 0 0 3px rgba(255,255,255,.9),0 0 22px rgba(255,120,60,.55)}
  .qfx-ring{position:fixed;z-index:2147483000;pointer-events:none;border-radius:50%;border:2px solid #ff523b;
    width:22px;height:22px;margin:-11px 0 0 -11px;will-change:transform,opacity}
  .qfx-float{position:fixed;z-index:2147483000;pointer-events:none;will-change:transform,opacity}
  .qfx-float svg{width:100%;height:100%;display:block}

  /* ---------- header bounce / count pop ---------- */
  @keyframes qfxBump{0%{transform:scale(1) rotate(0)}22%{transform:scale(1.22) rotate(-12deg)}48%{transform:scale(.92) rotate(8deg)}72%{transform:scale(1.07) rotate(-3deg)}100%{transform:scale(1) rotate(0)}}
  @keyframes qfxPop{0%{transform:scale(1)}35%{transform:scale(1.7)}65%{transform:scale(.9)}100%{transform:scale(1)}}
  @keyframes qfxGlow{0%{box-shadow:0 0 0 0 rgba(255,82,59,.75)}100%{box-shadow:0 0 0 12px rgba(255,82,59,0)}}
  .qfx-bump{animation:qfxBump .65s cubic-bezier(.3,1.3,.5,1)}
  .qfx-pop{animation:qfxPop .5s cubic-bezier(.3,1.5,.5,1),qfxGlow .65s ease-out}
  .qfx-press{animation:qfxPress .28s ease}
  @keyframes qfxPress{0%{transform:scale(1)}40%{transform:scale(.93)}100%{transform:scale(1)}}

  /* ---------- Add to Cart button ---------- */
  .qfx-busy{position:relative;overflow:hidden}
  .qfx-wipe{position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(135deg,#22c55e,#15803d);
    transform:scaleX(0);transform-origin:left;animation:qfxWipe .38s cubic-bezier(.6,0,.2,1) forwards}
  @keyframes qfxWipe{to{transform:scaleX(1)}}
  .qfx-added{border-color:#16a34a !important;color:#fff !important;box-shadow:0 12px 24px -10px rgba(22,163,74,.7) !important;pointer-events:none}
  .qfx-swapin{position:relative;z-index:1;display:inline-flex;align-items:center;gap:7px;animation:qfxSwap .35s .14s cubic-bezier(.2,.9,.3,1.2) both}
  @keyframes qfxSwap{from{opacity:0;transform:translateY(55%)}to{opacity:1;transform:none}}
  .qfx-added svg{stroke:#fff}
  .qfx-check{width:17px;height:17px;flex:none}
  .qfx-check circle{fill:none;stroke-width:2;stroke-dasharray:63;stroke-dashoffset:63;animation:qfxDraw .4s .2s ease forwards}
  .qfx-check path{fill:none;stroke-width:3;stroke-dasharray:22;stroke-dashoffset:22;animation:qfxDraw .28s .45s ease forwards}
  @keyframes qfxDraw{to{stroke-dashoffset:0}}

  /* ---------- wishlist heart ---------- */
  .wishlist-btn svg{transition:fill .25s ease}
  .product-card .wishlist-btn.active{background:#fff1ee}
  .qfx-halo{position:absolute;inset:0;border-radius:50%;pointer-events:none;border:2px solid #ff523b;animation:qfxHalo .6s ease-out forwards}
  @keyframes qfxHalo{0%{transform:scale(.7);opacity:.9}100%{transform:scale(2.2);opacity:0}}
  .qfx-heart-pop svg{animation:qfxHeart .7s cubic-bezier(.3,1.4,.5,1)}
  @keyframes qfxHeart{0%{transform:scale(1)}18%{transform:scale(.65)}42%{transform:scale(1.5)}62%{transform:scale(.9)}80%{transform:scale(1.12)}100%{transform:scale(1)}}
  .qfx-heart-off svg{animation:qfxUnheart .35s ease}
  @keyframes qfxUnheart{0%{transform:scale(1)}40%{transform:scale(.65)}100%{transform:scale(1)}}

  /* ---------- Add to Cart / Buy Now buttons (product cards, promo cards, product page) ---------- */
  .product-card .card-actions,.promo-card .card-actions{display:flex;align-items:stretch;gap:10px}
  .product-card .card-actions .add-to-cart-btn,.promo-card .card-actions .add-to-cart-btn,
  .product-card .card-actions .buy-now-btn,.promo-card .card-actions .buy-now-btn,
  .pdp-actions [data-add-cart],.pdp-actions [data-buy-now],.pdp-actions [data-preorder]{
    position:relative;overflow:hidden;isolation:isolate;flex:1;min-width:0;margin:0;
    display:inline-flex;align-items:center;justify-content:center;gap:8px;
    padding:12px 10px;border-radius:999px;font-family:inherit;font-size:12.5px;font-weight:700;letter-spacing:.01em;
    white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;
    transition:transform .25s cubic-bezier(.2,.9,.3,1.2),box-shadow .3s ease,color .3s ease,border-color .3s ease}
  .pdp-actions [data-add-cart],.pdp-actions [data-buy-now],.pdp-actions [data-preorder]{padding:16px 24px;font-size:15px;gap:10px}
  .product-card .card-actions button svg,.promo-card .card-actions button svg,.pdp-actions button svg{
    width:16px;height:16px;flex:none;transition:transform .35s cubic-bezier(.2,.9,.3,1.3)}

  /* Add to Cart : clean outline pill, dark fill slides up on hover */
  .product-card .card-actions .add-to-cart-btn,.pdp-actions [data-add-cart]{
    border:1.5px solid #dcdce0;background:linear-gradient(180deg,#fff,#f5f5f7);color:#16161a;
    box-shadow:inset 0 1px 0 #fff,0 6px 14px -10px rgba(11,11,12,.5)}
  .promo-card .card-actions .add-to-cart-btn{
    border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;
    box-shadow:inset 0 1px 0 rgba(255,255,255,.08)}
  .product-card .card-actions .add-to-cart-btn::before,.promo-card .card-actions .add-to-cart-btn::before,
  .pdp-actions [data-add-cart]::before{content:"";position:absolute;inset:0;z-index:-1;
    background:linear-gradient(135deg,#26262b,#0b0b0c);transform:translateY(102%);
    transition:transform .4s cubic-bezier(.16,1,.3,1)}
  .promo-card .card-actions .add-to-cart-btn::before{background:linear-gradient(135deg,#ffffff,#ececf0)}
  .product-card .card-actions .add-to-cart-btn:hover,.product-card:hover .card-actions .add-to-cart-btn:hover,
  .pdp-actions [data-add-cart]:hover{color:#fff;border-color:#0b0b0c;background:linear-gradient(180deg,#fff,#f5f5f7);
    transform:translateY(-2px);box-shadow:0 14px 24px -12px rgba(11,11,12,.6)}
  .promo-card .card-actions .add-to-cart-btn:hover{color:#0b0b0c;border-color:#fff;background:rgba(255,255,255,.06);
    transform:translateY(-2px);box-shadow:0 14px 26px -12px rgba(255,255,255,.35)}
  .product-card .card-actions .add-to-cart-btn:hover::before,.promo-card .card-actions .add-to-cart-btn:hover::before,
  .pdp-actions [data-add-cart]:hover::before{transform:translateY(0)}
  .product-card .card-actions .add-to-cart-btn:hover svg,.promo-card .card-actions .add-to-cart-btn:hover svg,
  .pdp-actions [data-add-cart]:hover svg{transform:translateX(3px) rotate(-10deg) scale(1.1)}
  .product-card:hover .card-actions .add-to-cart-btn:not(:hover){background:linear-gradient(180deg,#fff,#f5f5f7);
    color:#16161a;border-color:#dcdce0;box-shadow:inset 0 1px 0 #fff,0 6px 14px -10px rgba(11,11,12,.5)}

  /* Buy Now : glossy orange-red gradient, light sweep + lightning pop on hover */
  .product-card .card-actions .buy-now-btn,.promo-card .card-actions .buy-now-btn,
  .pdp-actions [data-buy-now],.pdp-actions [data-preorder]{
    border:0;color:#fff;text-shadow:0 1px 1px rgba(120,20,0,.35);
    background:linear-gradient(135deg,#ff6a3d 0%,#ff4a2e 52%,#e32d1c 100%);
    box-shadow:inset 0 1px 0 rgba(255,255,255,.4),inset 0 -2px 4px rgba(120,20,0,.2),0 10px 20px -8px rgba(255,74,46,.7)}
  .product-card .card-actions .buy-now-btn::after,.promo-card .card-actions .buy-now-btn::after,
  .pdp-actions [data-buy-now]::after,.pdp-actions [data-preorder]::after{content:"";position:absolute;top:0;bottom:0;left:-70%;width:45%;
    background:linear-gradient(105deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);
    transition:left .7s cubic-bezier(.16,1,.3,1);pointer-events:none}
  .product-card .card-actions .buy-now-btn:hover,.promo-card .card-actions .buy-now-btn:hover,
  .pdp-actions [data-buy-now]:hover,.pdp-actions [data-preorder]:hover{
    background:linear-gradient(135deg,#ff7a4d 0%,#ff5136 52%,#ec3321 100%);transform:translateY(-2px);
    box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -2px 4px rgba(120,20,0,.2),0 16px 26px -10px rgba(255,74,46,.85)}
  .product-card .card-actions .buy-now-btn:hover::after,.promo-card .card-actions .buy-now-btn:hover::after,
  .pdp-actions [data-buy-now]:hover::after,.pdp-actions [data-preorder]:hover::after{left:130%}
  .product-card .card-actions .buy-now-btn:hover svg,.promo-card .card-actions .buy-now-btn:hover svg,
  .pdp-actions [data-buy-now]:hover svg{animation:qbBolt .5s ease}
  @keyframes qbBolt{0%{transform:scale(1) rotate(0)}30%{transform:scale(1.35) rotate(-14deg)}60%{transform:scale(.95) rotate(8deg)}100%{transform:scale(1.1) rotate(0)}}

  .product-card .card-actions button:active,.promo-card .card-actions button:active,.pdp-actions button:active{
    transform:scale(.96);transition-duration:.1s}
  .product-card .card-actions button:focus-visible,.promo-card .card-actions button:focus-visible,.pdp-actions button:focus-visible{
    outline:3px solid rgba(255,82,59,.45);outline-offset:2px}
  .product-card .card-actions button:disabled,.promo-card .card-actions button:disabled,.pdp-actions button:disabled{
    opacity:.5;filter:grayscale(.6);cursor:not-allowed;transform:none;box-shadow:none}

  /* wishlist drawer "Add to Cart" pill */
  .wishlist-add-btn{display:inline-flex;align-items:center;justify-content:center;margin-top:8px;padding:7px 16px;border:0;
    border-radius:999px;font-family:inherit;font-size:12px;font-weight:700;color:#fff;cursor:pointer;
    background:linear-gradient(135deg,#ff6a3d,#e32d1c);box-shadow:0 8px 16px -8px rgba(255,74,46,.75);
    transition:transform .2s cubic-bezier(.2,.9,.3,1.2),box-shadow .25s ease}
  .wishlist-add-btn:hover{transform:translateY(-2px);box-shadow:0 12px 20px -8px rgba(255,74,46,.9)}
  .wishlist-add-btn:active{transform:scale(.95)}

  /* ---------- wishlist heart (cards) ---------- */
  .product-card .wishlist-btn{width:36px;height:36px;top:14px;right:14px;border:1px solid rgba(255,255,255,.7);
    background:rgba(255,255,255,.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#4a4a52;
    box-shadow:0 8px 18px -8px rgba(11,11,12,.45);cursor:pointer;
    transition:transform .25s cubic-bezier(.2,.9,.3,1.3),background .3s ease,color .3s ease,box-shadow .3s ease}
  .product-card .wishlist-btn svg{width:17px;height:17px;fill:transparent;transition:fill .3s ease,stroke .3s ease}
  .product-card .wishlist-btn:hover{color:#ff2d55;background:#fff;transform:scale(1.12);
    box-shadow:0 10px 20px -8px rgba(255,45,85,.55)}
  .product-card .wishlist-btn:hover svg{fill:rgba(255,45,85,.15)}
  .product-card .wishlist-btn:active{transform:scale(.9)}
  .product-card .wishlist-btn.active{color:#fff;border-color:transparent;
    background:linear-gradient(135deg,#ff6b81,#ff2d55);
    box-shadow:0 10px 20px -6px rgba(255,45,85,.75),0 0 0 4px rgba(255,45,85,.14)}
  .product-card .wishlist-btn.active svg{fill:#fff;stroke:#fff}
  .product-card .wishlist-btn.active:not(.qfx-heart-pop) svg{animation:qbHeartIdle 2.4s ease-in-out infinite}
  @keyframes qbHeartIdle{0%,100%{transform:scale(1)}14%{transform:scale(1.14)}28%{transform:scale(1)}42%{transform:scale(1.08)}56%{transform:scale(1)}}
  .product-card .wishlist-btn:focus-visible{outline:3px solid rgba(255,45,85,.45);outline-offset:2px}
  .qfx-plus{position:fixed;z-index:2147483000;pointer-events:none;font:800 13px/1 Archivo,system-ui,sans-serif;color:#fff;
    padding:4px 9px;border-radius:999px;background:linear-gradient(135deg,#22c55e,#15803d);
    box-shadow:0 8px 16px -4px rgba(22,163,74,.7)}

  @media (prefers-reduced-motion: reduce){
    .badge.badge-hot,.badge.badge-mega,.badge .qb-ico,.badge.badge-hot::before,.badge.badge-mega::before,
    .badge-mega .qb-body,.badge-mega .qb-flames i,.badge-mega .qb-embers b,
    .product-card .wishlist-btn.active svg{animation:none !important}
    .badge.badge-hot::after,.badge-mega .qb-body::after,.badge-mega .qb-embers{display:none}
    .product-card .card-actions button,.promo-card .card-actions button,.pdp-actions button{transition:none !important}
  }
  `;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const reduced = () =>
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const visible = (el) => el && el.getClientRects().length > 0;
  const HEART =
    '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.5 3 5 6.4 5c2 0 3.6 1.1 4.6 2.7C12 6.1 13.6 5 15.6 5 19 5 20.8 8.5 19.5 11.8 17.5 16.4 12 21 12 21z"/></svg>';

  function headerTarget(sel) {
    const badge =
      Array.from(document.querySelectorAll(sel)).find(visible) || null;
    return { badge, icon: badge ? badge.parentElement : null };
  }
  function center(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  function findImage(from) {
    let el = from;
    for (let i = 0; el && i < 7; i++, el = el.parentElement) {
      const img = el.querySelector && el.querySelector("img");
      if (img && visible(img)) return img;
    }
    return null;
  }
  const easeIO = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const clampPt = (p) => ({
    x: Math.min(Math.max(p.x, 24), innerWidth - 24),
    y: Math.max(p.y, 28),
  });

  function restart(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    el.addEventListener("animationend", () => el.classList.remove(cls), {
      once: true,
    });
  }
  function ringAt(pt, scale = 3) {
    const ring = document.createElement("div");
    ring.className = "qfx-ring";
    ring.style.left = pt.x + "px";
    ring.style.top = pt.y + "px";
    document.body.appendChild(ring);
    const a = ring.animate(
      [
        { transform: "scale(.6)", opacity: 0.9 },
        { transform: `scale(${scale})`, opacity: 0 },
      ],
      { duration: 560, easing: "cubic-bezier(.2,.7,.3,1)" },
    );
    a.onfinish = () => ring.remove();
  }

  // little hearts drifting up from a point
  function floatHearts(pt, n = 6) {
    const cols = [
      "#ff3b4e",
      "#ff6b81",
      "#ff8a74",
      "#ff5c8a",
      "#ffb199",
      "#ff3b6b",
    ];
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div");
      const sz = 10 + Math.random() * 8;
      el.className = "qfx-float";
      el.style.cssText = `left:${pt.x - sz / 2}px;top:${pt.y - sz / 2}px;width:${sz}px;height:${sz}px;color:${cols[i % cols.length]}`;
      el.innerHTML = HEART;
      document.body.appendChild(el);
      const dx = (Math.random() - 0.5) * 70;
      const dy = -(46 + Math.random() * 40);
      const rot = (Math.random() - 0.5) * 50;
      const a = el.animate(
        [
          { transform: "translate(0,0) scale(.3) rotate(0)", opacity: 0 },
          {
            transform: `translate(${dx * 0.4}px,${dy * 0.45}px) scale(1.1) rotate(${rot * 0.5}deg)`,
            opacity: 1,
            offset: 0.3,
          },
          {
            transform: `translate(${dx}px,${dy}px) scale(.8) rotate(${rot}deg)`,
            opacity: 0,
          },
        ],
        {
          duration: 850 + Math.random() * 350,
          delay: i * 45,
          easing: "cubic-bezier(.2,.7,.3,1)",
          fill: "backwards",
        },
      );
      a.onfinish = () => el.remove();
    }
  }

  // small spark burst radiating from a point
  function sparkBurst(pt, n = 9, cols, reach = 1) {
    cols = cols || ["#ff3b6b", "#ff8a74", "#ffd23f", "#ff5c8a", "#ffb199"];
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div");
      const sz = 4 + Math.random() * 3;
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const dist = (26 + Math.random() * 16) * reach;
      el.className = "qfx-float";
      el.style.cssText = `left:${pt.x - sz / 2}px;top:${pt.y - sz / 2}px;width:${sz}px;height:${sz}px;border-radius:50%;background:${cols[i % cols.length]};box-shadow:0 0 6px ${cols[i % cols.length]}`;
      document.body.appendChild(el);
      const a = el.animate(
        [
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          {
            transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist}px) scale(.2)`,
            opacity: 0,
          },
        ],
        {
          duration: 520 + Math.random() * 180,
          easing: "cubic-bezier(.2,.7,.3,1)",
        },
      );
      a.onfinish = () => el.remove();
    }
  }

  // glowing dot left behind a flying element
  function trailDot(x, y, color, sz) {
    const el = document.createElement("div");
    el.className = "qfx-float";
    el.style.cssText = `left:${x - sz / 2}px;top:${y - sz / 2}px;width:${sz}px;height:${sz}px;border-radius:50%;background:${color};box-shadow:0 0 9px ${color}`;
    document.body.appendChild(el);
    const a = el.animate(
      [
        { transform: "scale(1)", opacity: 0.8 },
        { transform: "scale(.1)", opacity: 0 },
      ],
      { duration: 520, easing: "ease-out" },
    );
    a.onfinish = () => el.remove();
  }

  // soft pink "+1" style label (reuses .qfx-plus)
  // green "+1" that rises from the header cart
  function plusOne(pt) {
    const el = document.createElement("div");
    el.className = "qfx-plus";
    el.textContent = "+1";
    el.style.left = pt.x + "px";
    el.style.top = pt.y + 14 + "px";
    document.body.appendChild(el);
    const a = el.animate(
      [
        { transform: "translate(-50%,0) scale(.6)", opacity: 0 },
        {
          transform: "translate(-50%,-14px) scale(1.1)",
          opacity: 1,
          offset: 0.3,
        },
        { transform: "translate(-50%,-36px) scale(1)", opacity: 0 },
      ],
      { duration: 950, easing: "cubic-bezier(.2,.7,.3,1)" },
    );
    a.onfinish = () => el.remove();
  }

  // arc flight: small lift-off, glowing trail, gentle spin, shrinks into the target
  function fly(node, from, to, size, opts, done) {
    const dur = opts.duration || 850;
    const lift = opts.lift || 120;
    const spin = opts.spin || 0;
    const trail = opts.trail || ["#ff523b", "#ff8a4d", "#ffd23f"];
    document.body.appendChild(node);
    const cx = (from.x + to.x) / 2 + (to.x < from.x ? -48 : 48);
    const cy = Math.min(from.y, to.y) - lift;
    const t0 = performance.now();
    let lastTrail = 0;
    let n = 0;
    function frame(now) {
      const raw = Math.min(1, (now - t0) / dur);
      const p = easeIO(raw);
      const x =
        (1 - p) * (1 - p) * from.x + 2 * (1 - p) * p * cx + p * p * to.x;
      const y =
        (1 - p) * (1 - p) * from.y + 2 * (1 - p) * p * cy + p * p * to.y;
      const lift0 = raw < 0.22 ? 0.2 * Math.sin((raw / 0.22) * Math.PI) : 0;
      const s = 1 - 0.8 * p + lift0;
      node.style.transform = `translate(${x - size / 2}px,${y - size / 2}px) scale(${s}) rotate(${spin * p}deg)`;
      if (opts.round !== false) node.style.borderRadius = 18 + 32 * p + "%";
      node.style.opacity = raw > 0.9 ? String(1 - (raw - 0.9) * 10) : "1";
      if (now - lastTrail > 26 && raw > 0.05 && raw < 0.95) {
        lastTrail = now;
        trailDot(
          x,
          y,
          trail[n++ % trail.length],
          Math.max(4, 11 * (1 - p * 0.6)),
        );
      }
      if (raw < 1) requestAnimationFrame(frame);
      else {
        node.remove();
        done && done();
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---- Add to Cart: a little cart rolls into the button, the item drops
          in, the cart fills up and then FLIES to the header cart ---- */
  const QAC_CSS = `
  .qac-go{position:relative !important;overflow:hidden !important;pointer-events:none;animation:none !important;
    background:linear-gradient(135deg,#26262b,#0b0b0c) !important;border-color:#0b0b0c !important;color:#fff !important;
    text-shadow:none !important;transition:none !important;box-shadow:0 14px 26px -12px rgba(11,11,12,.7) !important}
  .promo-card .qac-go{border-color:rgba(255,255,255,.35) !important}
  .qac-go::before,.qac-go::after{display:none !important}
  .qac-orig{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:inherit;white-space:nowrap}
  .qac-tap{position:absolute;z-index:0;border-radius:50%;pointer-events:none;
    background:radial-gradient(circle,rgba(255,82,59,.75),rgba(255,82,59,0) 70%);transform:scale(0);opacity:0}
  .qac-row{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;gap:9px;pointer-events:none;white-space:nowrap}
  .qac-slot{position:relative;flex:none}
  .qac-cartw{position:absolute;inset:0;transform:translateX(-300px)}
  .qac-cartw svg.qac-cart{display:block;width:100% !important;height:100% !important;overflow:visible;transition:none !important}
  .qac-cart .w{transform-box:fill-box;transform-origin:center}
  .qac-item{position:absolute;left:50%;top:0;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:#ffd23f;
    box-shadow:0 0 8px rgba(255,210,63,.9);opacity:0}
  .qac-line{position:absolute;right:100%;height:2px;border-radius:2px;opacity:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.85))}
  .qac-ok{position:absolute;inset:8%;transform:scale(0);opacity:0}
  .qac-ok svg{display:block;width:100% !important;height:100% !important;transition:none !important}
  .qac-ok path{stroke-dasharray:1;stroke-dashoffset:1}
  .qac-txt{font-weight:800;letter-spacing:.01em;opacity:0}
  .qfx-cartfly{display:flex;align-items:center;justify-content:center;background:#0b0b0c;border-radius:50%;
    box-shadow:0 14px 28px -6px rgba(0,0,0,.55),0 0 0 3px #ff523b,0 0 24px rgba(255,82,59,.7)}
  .qfx-cartfly svg{width:62%;height:62%;display:block;overflow:visible}
  `;
  const CART_SVG = (basket) =>
    '<svg class="qac-cart" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    `<path class="bk" d="M6.2 8h15.3l-2 7.3a2 2 0 0 1-1.9 1.5H9.4a2 2 0 0 1-2-1.6L5.2 4.2A1 1 0 0 0 4.2 3.4H2" fill="${basket}"/>` +
    '<g class="w"><circle cx="9.6" cy="20.2" r="1.8" fill="#0b0b0c"/><path d="M9.6 19v2.4M8.4 20.2h2.4" stroke-width="1.2"/></g>' +
    '<g class="w"><circle cx="17.4" cy="20.2" r="1.8" fill="#0b0b0c"/><path d="M17.4 19v2.4M16.2 20.2h2.4" stroke-width="1.2"/></g></svg>';
  const QAC_OK =
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#ff523b"/><path pathLength="1" d="M7 12.6l3.3 3.3L17 8.9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // onFull(point, cartSize) fires the moment the filled cart lifts off the button
  function morphAdded(btn, onFull) {
    if (!btn) return;
    if (btn.classList.contains("qac-go")) {
      onFull && onFull(center(btn), 26);
      return;
    }
    if (!document.getElementById("qac-css")) {
      const st = document.createElement("style");
      st.id = "qac-css";
      st.textContent = QAC_CSS;
      document.head.appendChild(st);
    }
    const html = btn.innerHTML;
    const r = btn.getBoundingClientRect();
    const W = r.width,
      H = r.height;
    const C = Math.round(Math.max(18, Math.min(28, H * 0.62))); // cart size
    btn.style.minWidth = W + "px";
    btn.style.minHeight = H + "px";
    btn.classList.add("qac-go");
    btn.innerHTML =
      '<span class="qac-tap"></span>' +
      '<span class="qac-orig">' +
      html +
      "</span>" +
      '<span class="qac-row">' +
      `<span class="qac-slot" style="width:${C}px;height:${C}px">` +
      '<span class="qac-cartw">' +
      '<i class="qac-line" style="width:16px;top:30%"></i><i class="qac-line" style="width:24px;top:55%"></i><i class="qac-line" style="width:12px;top:78%"></i>' +
      '<i class="qac-item"></i>' +
      CART_SVG("rgba(255,255,255,.14)") +
      "</span>" +
      '<span class="qac-ok">' +
      QAC_OK +
      "</span></span>" +
      '<span class="qac-txt">Added</span></span>';
    const q = (c) => btn.querySelector(c);
    const tap = q(".qac-tap"),
      orig = q(".qac-orig"),
      cartw = q(".qac-cartw"),
      item = q(".qac-item"),
      ok = q(".qac-ok"),
      txt = q(".qac-txt"),
      bk = q(".bk");
    const wheels = btn.querySelectorAll(".qac-cart .w");
    const lines = btn.querySelectorAll(".qac-line");
    const F = { fill: "forwards" };
    const away = -(W / 2 + C + 20);

    // 1) tap glow where it was pressed, label lifts away
    const R = Math.max(W, H) * 0.9;
    tap.style.cssText = `left:${W / 2 - R}px;top:${H / 2 - R}px;width:${R * 2}px;height:${R * 2}px`;
    tap.animate(
      [
        { transform: "scale(0)", opacity: 0.9 },
        { transform: "scale(1)", opacity: 0 },
      ],
      { duration: 650, easing: "cubic-bezier(.2,.7,.3,1)", ...F },
    );
    orig.animate(
      [
        { transform: "translateY(0)", opacity: 1 },
        { transform: "translateY(-10px)", opacity: 0 },
      ],
      { duration: 180, easing: "ease-in", ...F },
    );

    // 2) cart rolls in from the left (wheels spinning, speed lines)
    cartw.animate(
      [
        { transform: `translateX(${away}px) rotate(0)` },
        { transform: "translateX(5px) rotate(-5deg)", offset: 0.82 },
        { transform: "translateX(0) rotate(0)" },
      ],
      { duration: 430, delay: 60, easing: "cubic-bezier(.2,.75,.3,1)", ...F },
    );
    wheels.forEach((w) =>
      w.animate([{ transform: "rotate(0)" }, { transform: "rotate(900deg)" }], {
        duration: 430,
        delay: 60,
        easing: "cubic-bezier(.2,.75,.3,1)",
      }),
    );
    lines.forEach((l, i) =>
      l.animate(
        [{ opacity: 0 }, { opacity: 0.9, offset: 0.3 }, { opacity: 0 }],
        {
          duration: 380,
          delay: 60 + i * 30,
          ...F,
        },
      ),
    );

    // 3) the item drops into the basket
    const endY = C * 0.5 - 4.5;
    item.animate(
      [
        { transform: `translateY(${-H * 0.85}px) scale(1)`, opacity: 1 },
        {
          transform: `translateY(${endY}px) scale(.9)`,
          opacity: 1,
          offset: 0.78,
        },
        { transform: `translateY(${endY + 3}px) scale(.3)`, opacity: 0 },
      ],
      { duration: 230, delay: 400, easing: "cubic-bezier(.5,0,.9,.6)", ...F },
    );
    // 4) the cart takes the weight and glows orange = full
    cartw.animate(
      [
        { transform: "scale(1,1)" },
        { transform: "scale(1.18,.84)", offset: 0.3 },
        { transform: "scale(.94,1.1)", offset: 0.65 },
        { transform: "scale(1,1)" },
      ],
      { duration: 290, delay: 610, easing: "ease-out" },
    );
    bk.animate([{ fill: "rgba(255,255,255,.14)" }, { fill: "#ff523b" }], {
      duration: 240,
      delay: 620,
      ...F,
    });
    setTimeout(() => {
      sparkBurst(center(cartw), 8, ["#ff523b", "#ffd23f", "#ffffff"], 0.75);
    }, 620);
    txt.animate(
      [
        { opacity: 0, transform: "translateX(12px)" },
        { opacity: 1, transform: "translateX(0)" },
      ],
      { duration: 320, delay: 680, easing: "cubic-bezier(.2,1.2,.4,1)", ...F },
    );

    // 5) squat, then the full cart LIFTS OFF and flies to the header cart
    const LIFT = 900;
    cartw.animate(
      [
        { transform: "scale(1,1)" },
        { transform: "scale(1.15,.82)", offset: 0.6 },
        { transform: "scale(.88,1.2) translateY(-3px)" },
      ],
      { duration: 160, delay: LIFT - 160, easing: "ease-out", ...F },
    );
    cartw.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 60,
      delay: LIFT,
      ...F,
    });
    setTimeout(() => {
      const c = center(cartw);
      onFull && onFull({ x: c.x, y: c.y }, C);
    }, LIFT);
    // the empty slot gets an orange tick
    ok.animate(
      [
        { transform: "scale(0)", opacity: 0 },
        { transform: "scale(1.25)", opacity: 1, offset: 0.6 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: 340, delay: LIFT + 40, easing: "ease-out", ...F },
    );
    ok.querySelector("path").animate(
      [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      { duration: 280, delay: LIFT + 200, ...F },
    );

    // 6) back to normal
    setTimeout(() => {
      btn.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, ...F });
    }, 2150);
    setTimeout(() => {
      btn.getAnimations({ subtree: true }).forEach((an) => an.cancel());
      btn.classList.remove("qac-go");
      btn.style.minWidth = btn.style.minHeight = "";
      btn.innerHTML = html;
      btn.animate([{ transform: "scale(.92)" }, { transform: "scale(1)" }], {
        duration: 280,
        easing: "cubic-bezier(.3,1.5,.5,1)",
      });
    }, 2350);
  }

  /* ---- cart ---- */
  function flyToCart(srcEl, done) {
    const { icon, badge } = headerTarget("[data-cart-count]");
    if (srcEl) restart(srcEl, "qfx-press");
    if (reduced() || !icon || !srcEl) {
      done && done();
      return;
    }
    morphAdded(srcEl, (from) => {
      const size = 54;
      const node = document.createElement("div");
      node.className = "qfx-fly qfx-cartfly";
      node.style.width = node.style.height = size + "px";
      node.innerHTML = CART_SVG("#ff523b");
      const to = clampPt(center(icon));
      ringAt(from, 2.4);
      fly(
        node,
        from,
        to,
        size,
        { duration: 820, lift: 140, spin: -12, round: false },
        () => {
          restart(icon, "qfx-bump");
          restart(badge, "qfx-pop");
          ringAt(to, 3.4);
          setTimeout(() => ringAt(to, 2.2), 120);
          sparkBurst(
            to,
            10,
            ["#ff523b", "#ff8a4d", "#ffd23f", "#22c55e", "#ffffff"],
            0.9,
          );
          plusOne(to);
          done && done();
        },
      );
    });
  }

  /* ---- wishlist ---- */
  function wishlistAdded(btn) {
    restart(btn, "qfx-heart-pop");
    if (reduced()) return;
    const halo = document.createElement("span");
    halo.className = "qfx-halo";
    btn.appendChild(halo);
    setTimeout(() => halo.remove(), 650);
    const from = center(btn);
    sparkBurst(from, 9);
    const { icon, badge } = headerTarget("[data-wishlist-count]");
    if (!icon) {
      floatHearts(from, 6);
      return;
    }
    // a glowing heart lifts off the button and flies to the header heart
    const size = 30;
    const node = document.createElement("div");
    node.className = "qfx-fly qfx-heartfly";
    node.style.width = node.style.height = size + "px";
    node.innerHTML = HEART;
    const to = clampPt(center(icon));
    setTimeout(() => {
      fly(
        node,
        from,
        to,
        size,
        {
          duration: 800,
          lift: 100,
          spin: 24,
          round: false,
          trail: ["#ff2d55", "#ff6b81", "#ffb3c1"],
        },
        () => {
          restart(icon, "qfx-bump");
          restart(badge, "qfx-pop");
          ringAt(to, 3.2);
          sparkBurst(to, 9, ["#ff2d55", "#ff6b81", "#ffb3c1", "#ffffff"], 0.85);
          floatHearts(to, 4);
        },
      );
    }, 90);
  }
  function wishlistRemoved(btn) {
    restart(btn, "qfx-heart-off");
  }

  /* ===================================================
     BUY NOW + ORDER NOW  —  soft attention-grabber (idle only)
     A gentle glow ring that breathes + a light sweep every few seconds.
     Stops on hover (the normal hover effect takes over). No click effect.
  =================================================== */
  const bnCss = `
  .product-card .card-actions .buy-now-btn:not(:disabled),.promo-card .card-actions .buy-now-btn:not(:disabled),
  .pdp-actions [data-buy-now]:not(:disabled){animation:qbnGlow 2.8s ease-out infinite}
  .product-card .card-actions .buy-now-btn:not(:disabled)::after,.promo-card .card-actions .buy-now-btn:not(:disabled)::after,
  .pdp-actions [data-buy-now]:not(:disabled)::after{animation:qbnShine 4.5s ease-in-out infinite}
  .product-card .card-actions .buy-now-btn:hover,.promo-card .card-actions .buy-now-btn:hover,.pdp-actions [data-buy-now]:hover,
  .product-card .card-actions .buy-now-btn:hover::after,.promo-card .card-actions .buy-now-btn:hover::after,.pdp-actions [data-buy-now]:hover::after,
  .header-actions a.btn-primary.qbn-order:hover,.header-actions a.btn-primary.qbn-order:hover::after{animation:none}
  /* stagger so a grid of buttons doesn't pulse in lock-step */
  .product-card:nth-child(3n+2) .buy-now-btn,.product-card:nth-child(3n+2) .buy-now-btn::after{animation-delay:-.9s}
  .product-card:nth-child(3n) .buy-now-btn,.product-card:nth-child(3n) .buy-now-btn::after{animation-delay:-1.8s}

  .header-actions a.btn-primary.qbn-order{position:relative;overflow:hidden;isolation:isolate;animation:qbnGlowPlain 2.8s ease-out infinite}
  .header-actions a.btn-primary.qbn-order::after{content:"";position:absolute;top:0;bottom:0;left:-70%;width:45%;z-index:-1;pointer-events:none;
    background:linear-gradient(105deg,transparent,rgba(255,255,255,.5),transparent);transform:skewX(-20deg);animation:qbnShine 4.5s ease-in-out infinite}

  @keyframes qbnGlow{
    0%{box-shadow:inset 0 1px 0 rgba(255,255,255,.4),inset 0 -2px 4px rgba(120,20,0,.2),0 10px 20px -8px rgba(255,74,46,.7),0 0 0 0 rgba(255,74,46,.45)}
    70%,100%{box-shadow:inset 0 1px 0 rgba(255,255,255,.4),inset 0 -2px 4px rgba(120,20,0,.2),0 10px 20px -8px rgba(255,74,46,.7),0 0 0 10px rgba(255,74,46,0)}}
  @keyframes qbnGlowPlain{0%{box-shadow:0 0 0 0 rgba(255,82,59,.5)}70%,100%{box-shadow:0 0 0 11px rgba(255,82,59,0)}}
  @keyframes qbnShine{0%,62%{left:-70%}100%{left:140%}}
  @media (prefers-reduced-motion: reduce){
    .product-card .card-actions .buy-now-btn,.promo-card .card-actions .buy-now-btn,.pdp-actions [data-buy-now],
    .product-card .card-actions .buy-now-btn::after,.promo-card .card-actions .buy-now-btn::after,.pdp-actions [data-buy-now]::after,
    .header-actions a.btn-primary.qbn-order,.header-actions a.btn-primary.qbn-order::after{animation:none !important}
  }`;
  const bnStyle = document.createElement("style");
  bnStyle.textContent = bnCss;
  document.head.appendChild(bnStyle);

  // header "Order Now" gets the same soft glow
  function initOrderNow() {
    document
      .querySelectorAll('.header-actions a.btn-primary[href*="Checkout"]')
      .forEach((a) => a.classList.add("qbn-order"));
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", initOrderNow);
  else initOrderNow();

  /* ---------- click animation on Buy Now / Order Now ----------
     Stays inside the button (no full-screen takeover):
     the button wipes to dark, a little cart zooms across it with speed
     lines, sparks pop and the label turns into "Let's go", then the
     checkout page opens (and slides up gently). */
  const CCSS = `
  .qbc-go{position:relative !important;overflow:hidden !important;pointer-events:none;animation:none !important;color:#fff !important}
  .qbc-go::before,.qbc-go::after{display:none !important}
  .qbc-orig{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:inherit;white-space:nowrap}
  .qbc-stage{position:absolute;inset:0;z-index:2;pointer-events:none}
  .qbc-stage>*{position:absolute;left:50%;top:50%}
  .qbc-bag{z-index:3;transform-origin:50% 100%;transform:scale(0);opacity:0;filter:drop-shadow(0 3px 4px rgba(120,20,0,.35))}
  .qbc-bag svg{width:100%;height:100%;display:block;overflow:visible}
  .qbc-item{z-index:2;opacity:0}
  .qbc-item.i1{width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-radius:3px;background:#17171b}
  .qbc-item.i2{width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#ffd23f}
  .qbc-item.i3{width:14px;height:8px;margin:-4px 0 0 -7px;border-radius:4px;background:#fff}
  .qbc-line{height:2.5px;border-radius:3px;z-index:1;opacity:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.9))}
  .qbc-spk{z-index:4;width:12px;height:12px;margin:-6px 0 0 -6px;opacity:0;transform:scale(0)}
  .qbc-spk svg{width:100%;height:100%;display:block}
  .qbc-sweep{position:absolute !important;left:-60%;top:0;bottom:0;width:40%;z-index:3;pointer-events:none;
    background:linear-gradient(105deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg)}
  .qbc-done{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;gap:8px;
    pointer-events:none;white-space:nowrap;font-weight:800;letter-spacing:.01em;opacity:0}
  .qbc-done svg{width:15px;height:15px;flex:none}
  .qbc-go .qbc-bag svg,.qbc-go .qbc-spk svg{width:100% !important;height:100% !important;transition:none !important}
  .qbc-go .qbc-done svg{width:15px !important;height:15px !important;transition:none !important}
  @keyframes qtrRise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
  .qtr-rise{animation:qtrRise .55s cubic-bezier(.2,.9,.3,1.05) both}
  `;
  const BAG_ICO =
    '<svg viewBox="0 0 24 24"><path d="M9 8V6.4a3 3 0 0 1 6 0V8" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M5 8h14l-1 12.1a1.7 1.7 0 0 1-1.7 1.6H7.7A1.7 1.7 0 0 1 6 20.1L5 8z" fill="#fff"/>' +
    '<path d="M5.2 9.6h13.6" stroke="#ffd9cf" stroke-width="1.2"/>' +
    '<text x="12" y="19" text-anchor="middle" font-family="Archivo,Arial,sans-serif" font-weight="800" font-size="9" fill="#ff4a2e">Q</text></svg>';
  // red shopping basket, same idea as the Bucket page
  const BASKET_ICO =
    '<svg viewBox="0 0 24 24"><path d="M6.5 10C6.8 4.5 9 2.5 12 2.5s5.2 2 5.5 7.5" fill="none" stroke="#2b2b30" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M2.5 9h19v2.6h-19z" fill="#fff"/><path d="M4 11.6h16L18.4 20.4a1.6 1.6 0 0 1-1.6 1.3H7.2a1.6 1.6 0 0 1-1.6-1.3z" fill="#fff"/>' +
    '<path d="M8.5 14v5M12 14v5M15.5 14v5" stroke="#ff4a2e" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const SPARK_ICO =
    '<svg viewBox="0 0 24 24"><path d="M12 0c.8 6.6 5.4 11.2 12 12-6.6.8-11.2 5.4-12 12-.8-6.6-5.4-11.2-12-12C6.6 11.2 11.2 6.6 12 0z" fill="#fff"/></svg>';
  const ARR_ICO =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>';

  function rushTo(btn, url, ev) {
    const go = () => {
      window.location.href = url;
    };
    if (!btn || reduced() || btn.classList.contains("qbc-go")) return go();
    if (!document.getElementById("qbc-css")) {
      const st = document.createElement("style");
      st.id = "qbc-css";
      st.textContent = CCSS;
      document.head.appendChild(st);
    }
    const r = btn.getBoundingClientRect();
    const W = r.width,
      H = r.height;
    const B = Math.round(Math.min(36, H * 0.8)); // bag size
    const mouth = -B / 2 + B * 0.33; // y of the bag opening (from centre)
    const toBucket = /bucket/i.test(url);
    btn._qbcHtml = btn.innerHTML;
    btn.style.minWidth = W + "px";
    btn.style.minHeight = H + "px";
    btn.classList.add("qbc-go");
    const spk = [
      [-B * 0.8, -B * 0.55, 1],
      [B * 0.85, -B * 0.3, 0.8],
      [B * 0.35, -B * 0.95, 0.65],
    ]
      .map(
        (p) =>
          `<span class="qbc-spk" data-s="${p[2]}" style="margin-left:${p[0] - 6}px;margin-top:${p[1] - 6}px">${SPARK_ICO}</span>`,
      )
      .join("");
    const lines = [
      [-B - 16, 0, 32],
      [-B - 6, -9, 20],
      [-B - 10, 8, 24],
    ]
      .map(
        (l) =>
          `<i class="qbc-line" style="width:${l[2]}px;margin-left:${l[0]}px;margin-top:${l[1] - 1}px"></i>`,
      )
      .join("");
    btn.innerHTML =
      '<span class="qbc-orig">' +
      btn._qbcHtml +
      "</span>" +
      '<span class="qbc-stage">' +
      '<i class="qbc-item i1"></i><i class="qbc-item i2"></i><i class="qbc-item i3"></i>' +
      lines +
      spk +
      `<span class="qbc-bag" style="width:${B}px;height:${B}px;margin:${-B / 2}px 0 0 ${-B / 2}px">${toBucket ? BASKET_ICO : BAG_ICO}</span></span>` +
      '<span class="qbc-sweep"></span>' +
      '<span class="qbc-done">' +
      (toBucket ? "Let\u2019s fill it" : "Checkout") +
      ARR_ICO +
      "</span>";
    const q = (c) => btn.querySelector(c);
    const orig = q(".qbc-orig"),
      bag = q(".qbc-bag"),
      done = q(".qbc-done"),
      sweep = q(".qbc-sweep");
    const items = [q(".i1"), q(".i2"), q(".i3")];
    const lineEls = btn.querySelectorAll(".qbc-line");
    const sparks = btn.querySelectorAll(".qbc-spk");
    const F = { fill: "forwards" };

    // press
    btn.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(.94)", offset: 0.35 },
        { transform: "scale(1)" },
      ],
      { duration: 260, easing: "ease-out" },
    );
    // label leaves, bag pops in
    orig.animate(
      [
        { transform: "translateY(0)", opacity: 1 },
        { transform: "translateY(-12px)", opacity: 0 },
      ],
      { duration: 200, easing: "ease-in", ...F },
    );
    bag.animate(
      [
        { transform: "scale(0) rotate(-20deg)", opacity: 0 },
        { transform: "scale(1.2) rotate(6deg)", opacity: 1, offset: 0.6 },
        { transform: "scale(1) rotate(0)", opacity: 1 },
      ],
      { duration: 340, delay: 120, easing: "ease-out", ...F },
    );

    // three things arc into the bag (they slip behind its body = "inside")
    const fall = (el, delay, x0, spin) =>
      el.animate(
        [
          {
            transform: `translate(${x0}px,${-H * 0.95}px) rotate(0)`,
            opacity: 1,
          },
          {
            transform: `translate(${x0 * 0.45}px,${mouth - H * 0.32}px) rotate(${spin * 0.6}deg)`,
            opacity: 1,
            offset: 0.6,
          },
          {
            transform: `translate(0,${mouth + 6}px) rotate(${spin}deg)`,
            opacity: 1,
          },
        ],
        { duration: 250, delay, easing: "cubic-bezier(.5,0,.9,.6)", ...F },
      );
    const D = [300, 400, 500];
    fall(items[0], D[0], -W * 0.2, 140);
    fall(items[1], D[1], W * 0.2, -180);
    fall(items[2], D[2], -W * 0.08, 90);

    // bag squashes on every landing (bigger first, smaller after)
    [D[0] + 230, D[1] + 230, D[2] + 230].forEach((t, i) => {
      const k = [0.18, 0.13, 0.1][i];
      bag.animate(
        [
          { transform: "scale(1,1)" },
          { transform: `scale(${1 + k},${1 - k})`, offset: 0.28 },
          { transform: `scale(${1 - k * 0.5},${1 + k * 0.6})`, offset: 0.62 },
          { transform: "scale(1,1)" },
        ],
        { duration: 260, delay: t, easing: "ease-out" },
      );
    });

    // sparkles twinkle once the bag is full
    sparks.forEach((sp, i) => {
      const sc = parseFloat(sp.dataset.s);
      sp.animate(
        [
          { transform: "scale(0) rotate(0)", opacity: 0 },
          {
            transform: `scale(${sc * 1.3}) rotate(60deg)`,
            opacity: 1,
            offset: 0.45,
          },
          { transform: "scale(0) rotate(120deg)", opacity: 0 },
        ],
        { duration: 460, delay: 760 + i * 70, easing: "ease-out", ...F },
      );
    });

    // little anticipation squat, then the bag rockets off to the right
    const exit = W / 2 + B + 30;
    const T0 = 940;
    bag.animate(
      [
        { transform: "translateX(0) scale(1,1) rotate(0)" },
        { transform: "translateX(-5px) scale(1.14,.8) rotate(0)", offset: 0.2 },
        {
          transform: "translateX(-3px) scale(.9,1.14) rotate(-8deg)",
          offset: 0.34,
        },
        { transform: `translateX(${exit}px) scale(1.05,.95) rotate(4deg)` },
      ],
      { duration: 480, delay: T0, easing: "cubic-bezier(.55,0,.85,.45)", ...F },
    );
    items.forEach((el) =>
      el.animate([{ opacity: 0 }, { opacity: 0 }], {
        duration: 10,
        delay: T0 - 10,
        ...F,
      }),
    );
    lineEls.forEach((l, i) =>
      l.animate(
        [
          { transform: "translateX(0)", opacity: 0 },
          { transform: `translateX(${exit * 0.5}px)`, opacity: 1, offset: 0.4 },
          { transform: `translateX(${exit}px)`, opacity: 0 },
        ],
        { duration: 400, delay: T0 + 150 + i * 30, easing: "ease-in", ...F },
      ),
    );

    // "Checkout" slides in from the left; a shine sweeps the button
    done.animate(
      [
        { opacity: 0, transform: "translateX(-22px)" },
        { opacity: 1, transform: "translateX(0)" },
      ],
      {
        duration: 360,
        delay: T0 + 250,
        easing: "cubic-bezier(.2,1.15,.4,1)",
        ...F,
      },
    );
    done
      .querySelector("svg")
      .animate(
        [
          { transform: "translateX(-3px)" },
          { transform: "translateX(4px)" },
          { transform: "translateX(-3px)" },
        ],
        {
          duration: 650,
          delay: T0 + 620,
          iterations: 2,
          easing: "ease-in-out",
        },
      );
    sweep.animate([{ left: "-60%" }, { left: "140%" }], {
      duration: 520,
      delay: T0 + 330,
      easing: "ease-in-out",
      ...F,
    });

    // soft outside pulse when the bag fills up
    const c = center(btn);
    setTimeout(() => {
      ringAt(c, 3);
      sparkBurst(c, 10, ["#ffffff", "#ffd23f", "#ff8a4d"], 1.15);
    }, D[2] + 230);

    try {
      sessionStorage.setItem("qtr-arrive", "1");
    } catch (e) {}
    setTimeout(go, 1650);
  }
  // header "Order Now" + cart drawer "Checkout" -> same animation
  document.addEventListener("click", (e) => {
    const a = e.target.closest(
      '.header-actions a.btn-primary[href*="Checkout"], .cart-drawer-foot a.btn-primary[href*="Checkout"], .bk-till a[data-checkout]:not([aria-disabled="true"]), a.btn[href*="Bucket/bucket.html"]',
    );
    if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    rushTo(a, a.getAttribute("href"), e);
  });
  // back/forward cache: put the button back
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.querySelectorAll(".qbc-go").forEach((b) => {
      b.getAnimations({ subtree: true }).forEach((an) => an.cancel());
      b.classList.remove("qbc-go");
      b.style.minWidth = b.style.minHeight = b.style.boxShadow = "";
      if (b._qbcHtml != null) b.innerHTML = b._qbcHtml;
    });
  });
  // arriving on checkout from one of those buttons: content slides up softly
  (function arrive() {
    let flag = false;
    try {
      flag = sessionStorage.getItem("qtr-arrive") === "1";
      sessionStorage.removeItem("qtr-arrive");
    } catch (e) {}
    if (!flag || reduced() || !/Checkout/i.test(location.pathname)) return;
    const go = () =>
      document
        .querySelectorAll(".checkout-hero .container, [data-checkout-root]")
        .forEach((el, i) => {
          el.classList.add("qtr-rise");
          el.style.animationDelay = i * 90 + "ms";
        });
    if (!document.getElementById("qbc-css")) {
      const st = document.createElement("style");
      st.id = "qbc-css";
      st.textContent = CCSS;
      document.head.appendChild(st);
    }
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", go);
    else go();
  })();

  window.qorFx = {
    flyToCart,
    wishlistAdded,
    wishlistRemoved,
    rushTo,
    sparkBurst,
    ringAt,
  };
})();
