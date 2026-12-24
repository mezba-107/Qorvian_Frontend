/* ===================================================
   QORVIAN — SHARED HEADER MODULE
   Used by every page (home, collection, product details,
   checkout). Handles:
     1) the Search icon in the nav (live product search)
     2) the Contact link in the nav (Facebook / WhatsApp
        popover instead of a page jump)

   Requires: data.js (PRODUCTS, formatBDT) and cart.js
   (gadgetSVG) to already be loaded on the page.
=================================================== */

/* ---- Contact links (Facebook Page / Messenger / WhatsApp) ---- */
const KIVIX_FACEBOOK_URL =
  "https://www.facebook.com/share/19sgbu2EA8/?mibextid=wwXIfr"; // your Facebook Page link
const KIVIX_MESSENGER_URL =
  "https://www.facebook.com/share/19sgbu2EA8/?mibextid=wwXIfr"; // Messenger link (tip: if you have m.me/YOUR-PAGE-USERNAME, put it here)
const KIVIX_WHATSAPP_URL = "https://wa.me/8801842385257"; // WhatsApp: 01842385257
/* ----------------------------------------------------- */

/* ===================================================
   SEARCH OVERLAY
=================================================== */
function buildSearchOverlay() {
  const existing = document.querySelector("[data-search-overlay]");
  if (existing) return existing;

  const overlay = document.createElement("div");
  overlay.className = "search-overlay";
  overlay.setAttribute("data-search-overlay", "");
  overlay.innerHTML = `
    <div class="search-modal" role="dialog" aria-modal="true" aria-label="Search gadgets">
      <div class="search-modal-head">
        <svg class="search-modal-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
        <input type="text" placeholder="Search gadgets, brands..." data-search-input autocomplete="off" />
        <button type="button" class="search-close" data-search-close aria-label="Close search">&times;</button>
      </div>
      <div class="search-results" data-search-results></div>
    </div>`;
  document.body.appendChild(overlay);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeSearchOverlay();
  });
  overlay
    .querySelector("[data-search-close]")
    .addEventListener("click", closeSearchOverlay);
  overlay
    .querySelector("[data-search-input]")
    .addEventListener("input", (e) => renderSearchResults(e.target.value));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSearchOverlay();
  });

  document.querySelectorAll("[data-search-toggle]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openSearchOverlay();
    });
  });

  return overlay;
}

function renderSearchResults(query) {
  const wrap = document.querySelector("[data-search-results]");
  if (!wrap) return;
  const q = query.trim().toLowerCase();

  if (!q) {
    wrap.innerHTML = `<p class="search-hint">Start typing to search our gadget collection.</p>`;
    return;
  }

  const list = typeof PRODUCTS !== "undefined" ? PRODUCTS : [];
  const matches = list.filter((p) => {
    const haystack =
      `${p.name} ${p.brand || ""} ${p.category || ""} ${p.tag || ""}`.toLowerCase();
    return haystack.includes(q);
  });

  if (!matches.length) {
    wrap.innerHTML = `<p class="search-hint">No gadgets found for &ldquo;${query}&rdquo;.</p>`;
    return;
  }

  wrap.innerHTML = matches
    .map((p) => {
      const thumb =
        typeof productThumbHTML === "function" ? productThumbHTML(p) : "";
      const price =
        typeof formatBDT === "function" ? formatBDT(p.price) : p.price;
      return `
      <a class="search-result-item" href="/product?id=${p.id}">
        <span class="search-result-thumb">${thumb}</span>
        <span class="search-result-info">
          <span class="search-result-name">${escapeHTML(p.name)}</span>
          <span class="search-result-brand">${escapeHTML(p.brand || p.category || "")}</span>
        </span>
        <span class="search-result-price">${price}</span>
      </a>`;
    })
    .join("");
}

function openSearchOverlay() {
  const overlay = buildSearchOverlay();
  document
    .querySelectorAll("[data-contact-popover]")
    .forEach((p) => (p.hidden = true));
  overlay.classList.add("show");
  document.body.style.overflow = "hidden";
  renderSearchResults("");
  const input = overlay.querySelector("[data-search-input]");
  input.value = "";
  setTimeout(() => input.focus(), 60);
}

function closeSearchOverlay() {
  const overlay = document.querySelector("[data-search-overlay]");
  if (!overlay) return;
  overlay.classList.remove("show");
  document.body.style.overflow = "";
}

/* ===================================================
   NAV CONTACT POPOVER (Facebook Messenger / WhatsApp)
=================================================== */
function buildContactPopover(wrap) {
  const link = wrap.querySelector("[data-contact-toggle]");
  if (!link || wrap.querySelector("[data-contact-popover]")) return;

  const popover = document.createElement("div");
  popover.className = "contact-popover";
  popover.setAttribute("data-contact-popover", "");
  popover.hidden = true;
  popover.innerHTML = `
    <a class="contact-popover-btn contact-fb" href="${KIVIX_MESSENGER_URL}" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5 3.66 9.16 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.9h-2.34v7.03C18.34 21.22 22 17.06 22 12.06Z"/></svg>
      <span>Message us on Facebook</span>
    </a>
    <a class="contact-popover-btn contact-wa" href="${KIVIX_WHATSAPP_URL}" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.37 5.07L2 22l5.06-1.33A9.94 9.94 0 0 0 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2Zm0 18.13c-1.6 0-3.1-.44-4.38-1.2l-.31-.18-3 .79.8-2.92-.2-.3A8.1 8.1 0 1 1 12 20.13Zm4.44-6.06c-.24-.12-1.44-.71-1.66-.79-.22-.08-.39-.12-.55.12s-.63.79-.78.95c-.14.16-.28.18-.53.06a6.62 6.62 0 0 1-1.94-1.2 7.28 7.28 0 0 1-1.34-1.67c-.14-.24 0-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.7 2.6 4.13 3.65.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.11-.22-.17-.46-.28Z"/></svg>
      <span>Chat on WhatsApp</span>
    </a>`;
  wrap.appendChild(popover);

  link.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    document.querySelectorAll("[data-contact-popover]").forEach((p) => {
      if (p !== popover) p.hidden = true;
    });
    closeSearchOverlay();
    popover.hidden = !popover.hidden;
  });
}

function initContactMenus() {
  document.querySelectorAll("[data-contact-menu]").forEach(buildContactPopover);

  document.addEventListener("click", () => {
    document
      .querySelectorAll("[data-contact-popover]")
      .forEach((p) => (p.hidden = true));
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  await KIVIX_READY;
  buildSearchOverlay();
  initContactMenus();
});

/* ===================================================
   MOBILE MENU (replaces the old 3-line dropdown)
   - the hamburger becomes a 2-bar button that morphs into an X
   - opens a slide-in side drawer built from the page's own
     <nav class="main-nav"> links (so links stay in sync)
   - works on every page that loads header.js; no HTML edits
=================================================== */
(function () {
  const ICONS = {
    bucket:
      '<path d="M4 9h16l-1.6 10.2a1 1 0 0 1-1 .8H6.6a1 1 0 0 1-1-.8L4 9Z"/><path d="M8 9l3-5M16 9l-3-5"/>',
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    collection:
      '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
    offers:
      '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
    reviews:
      '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9L12 2.5Z"/>',
    about:
      '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r=".6"/>',
    contact:
      '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/>',
  };
  const FB =
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5 3.66 9.16 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.9h-2.34v7.03C18.34 21.22 22 17.06 22 12.06Z"/></svg>';
  const WA =
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.37 5.07L2 22l5.06-1.33A9.94 9.94 0 0 0 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2Zm0 18.13c-1.6 0-3.1-.44-4.38-1.2l-.31-.18-3 .79.8-2.92-.2-.3A8.1 8.1 0 1 1 12 20.13Zm4.44-6.06c-.24-.12-1.44-.71-1.66-.79-.22-.08-.39-.12-.55.12s-.63.79-.78.95c-.14.16-.28.18-.53.06a6.62 6.62 0 0 1-1.94-1.2 7.28 7.28 0 0 1-1.34-1.67c-.14-.24 0-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.7 2.6 4.13 3.65.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.11-.22-.17-.46-.28Z"/></svg>';

  const CSS = `
.nav-toggle{width:40px!important;height:40px!important;border-radius:50%!important;background:#1c1c1d!important;transition:background-color .2s ease}
.nav-toggle:hover,.nav-toggle[aria-expanded="true"]{background:#2a2a2b!important}
.qv-burger{position:relative;width:20px;height:14px;display:block}
.qv-burger i{position:absolute;right:0;height:2px;border-radius:2px;background:currentColor;transition:transform .35s cubic-bezier(.16,1,.3,1),width .3s ease,top .3s ease}
.qv-burger i:nth-child(1){top:2px;width:20px}
.qv-burger i:nth-child(2){top:10px;width:12px;background:#ff523b}
.nav-toggle[aria-expanded="true"] .qv-burger i{top:6px;width:20px}
.nav-toggle[aria-expanded="true"] .qv-burger i:nth-child(1){transform:rotate(45deg)}
.nav-toggle[aria-expanded="true"] .qv-burger i:nth-child(2){transform:rotate(-45deg)}

.qv-menu-overlay{position:fixed;inset:0;z-index:340;background:rgba(0,0,0,.7);opacity:0;pointer-events:none;transition:opacity .3s ease}
.qv-menu-overlay.show{opacity:1;pointer-events:auto}
.qv-menu{position:absolute;top:0;left:0;right:0;max-height:100%;overflow-y:auto;background:#0b0b0c;color:#fff;border-radius:0 0 28px 28px;border-bottom:1px solid #26262a;transform:translateY(-102%);transition:transform .42s cubic-bezier(.16,1,.3,1);font-family:"Archivo",system-ui,sans-serif}
.qv-menu-overlay.show .qv-menu{transform:translateY(0)}
.qv-menu-head{display:flex;align-items:center;justify-content:space-between;height:64px;padding:0 16px;background:#0b0b0c;border-bottom:1px solid #1d1d1e}
.qv-menu-head img{height:32px;width:auto;display:block;margin-left:2px}
.qv-menu-close{width:40px;height:40px;border-radius:50%;border:none;background:#1c1c1d;color:#fff;font-size:22px;line-height:1;display:flex;align-items:center;justify-content:center;cursor:pointer}
.qv-menu-body{padding:18px 16px 22px}

.qv-search{display:flex;align-items:center;gap:10px;width:100%;margin-bottom:14px;padding:13px 16px;border-radius:14px;border:1px solid #1f1f21;background:#151516;color:#8a8a8a;font:inherit;font-size:13.5px;text-align:left;cursor:pointer}
.qv-search svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}

.qv-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.qv-tile{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:18px;min-height:118px;padding:14px;border:1px solid #1f1f21;border-radius:20px;background:#151516;color:#fff;font:inherit;text-align:left;text-decoration:none;cursor:pointer;opacity:0;transform:translateY(14px);transition:background-color .2s ease,border-color .2s ease}
.qv-menu-overlay.show .qv-tile{opacity:1;transform:none;transition:opacity .4s ease,transform .45s cubic-bezier(.16,1,.3,1),background-color .2s ease,border-color .2s ease;transition-delay:calc(var(--i)*50ms + 120ms),calc(var(--i)*50ms + 120ms),0s,0s}
.qv-tile:active{background:#1e1e20}
.qv-ti{width:42px;height:42px;border-radius:50%;background:#242426;color:#ff523b;display:flex;align-items:center;justify-content:center}
.qv-ti svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.qv-tt{display:block;font-size:15.5px;font-weight:600;line-height:1.2}
.qv-ts{display:block;margin-top:3px;font-size:11.5px;font-weight:400;color:#8a8a8a;line-height:1.2}
.qv-go{position:absolute;top:14px;right:14px;width:18px;height:18px;fill:none;stroke:#5a5a5d;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:stroke .2s ease,transform .25s ease}
.qv-tile:active .qv-go{transform:translate(2px,-2px)}
.qv-tile.is-active{background:#ff523b;border-color:#ff523b}
.qv-tile.is-active .qv-ti{background:#fff;color:#ff523b}
.qv-tile.is-active .qv-ts{color:rgba(255,255,255,.82)}
.qv-tile.is-active .qv-go{stroke:#fff}
.qv-tile.is-open{background:#fff;border-color:#fff;color:#0b0b0c}
.qv-tile.is-open .qv-ti{background:#f1f1f1}
.qv-tile.is-open .qv-ts{color:#666}
.qv-tile.is-open .qv-go{stroke:#0b0b0c;transform:rotate(90deg)}

.qv-contact-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
.qv-contact-row[hidden]{display:none}
.qv-contact-row a{display:flex;align-items:center;justify-content:center;gap:9px;padding:14px 8px;border-radius:16px;border:1px solid #1f1f21;background:#151516;color:#fff;font-size:13.5px;font-weight:600;text-decoration:none}
.qv-contact-row a:active{background:#1e1e20}
.qv-contact-row svg{width:19px;height:19px;flex:none}
.qv-contact-row .qv-fb svg{color:#4c9bff}
.qv-contact-row .qv-wa svg{color:#25d366}

.qv-menu-foot{margin-top:16px}
.qv-cta-wrap{display:block!important}
.qv-menu-foot .header-actions .btn-primary.qv-menu-cta{display:flex!important;margin-left:0;width:100%;padding:15px;font-size:14.5px}
.qv-menu-note{margin-top:10px;text-align:center;font-size:11.5px;color:#777}
@media (min-width:1101px){.qv-menu-overlay{display:none}}
@media (prefers-reduced-motion:reduce){.qv-menu,.qv-tile{transition:none!important}}
`;

  let overlay = null;
  let toggleBtn = null;

  const SUBS = {
    home: "Back to start",
    collection: "Shop all gadgets",
    bucket: "Build your kit",
    offers: "Hot deals",
    reviews: "Customer love",
    about: "Our story",
    contact: "Get in touch",
  };
  const GO =
    '<svg class="qv-go" viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg>';

  function svgIcon(key) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[key] || ICONS.home}</svg>`;
  }
  function iconKey(label) {
    const t = label.toLowerCase();
    if (t.includes("collection")) return "collection";
    if (t.includes("bucket")) return "bucket";
    if (t.includes("offer")) return "offers";
    if (t.includes("review")) return "reviews";
    if (t.includes("about")) return "about";
    if (t.includes("contact")) return "contact";
    return "home";
  }

  function buildMenu() {
    if (overlay) return overlay;
    const nav = document.querySelector(".main-nav");
    const logo = document.querySelector(".site-header .logo img");

    overlay = document.createElement("div");
    overlay.className = "qv-menu-overlay";
    overlay.setAttribute("data-qv-menu", "");

    const menu = document.createElement("aside");
    menu.className = "qv-menu";
    menu.setAttribute("role", "dialog");
    menu.setAttribute("aria-modal", "true");
    menu.setAttribute("aria-label", "Main menu");

    const head = document.createElement("div");
    head.className = "qv-menu-head";
    const home = document.createElement("a");
    home.href = "/index.html";
    if (logo) {
      const img = document.createElement("img");
      img.src = "/assets/logo-full-light.png";
      img.alt = "QORVIAN";
      home.appendChild(img);
    } else {
      home.textContent = "QORVIAN";
      home.style.cssText = "color:#fff;font-weight:700;text-decoration:none";
    }
    const close = document.createElement("button");
    close.type = "button";
    close.className = "qv-menu-close";
    close.setAttribute("aria-label", "Close menu");
    close.innerHTML = "&times;";
    head.append(home, close);

    const body = document.createElement("div");
    body.className = "qv-menu-body";

    const search = document.createElement("button");
    search.type = "button";
    search.className = "qv-search";
    search.innerHTML =
      '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><span>Search gadgets, brands...</span>';
    search.addEventListener("click", () => {
      setOpen(false);
      setTimeout(openSearchOverlay, 250);
    });

    // tiles come from the page's own nav links
    const grid = document.createElement("div");
    grid.className = "qv-grid";
    let i = 0;
    if (nav) {
      nav.querySelectorAll("a").forEach((a) => {
        const text = a.textContent.trim();
        if (!text || a.closest("[data-contact-menu]")) return;
        const tile = document.createElement("a");
        tile.className = "qv-tile";
        tile.href = a.getAttribute("href");
        tile.style.setProperty("--i", i++);
        if (a.classList.contains("active")) tile.classList.add("is-active");
        const key = iconKey(text);
        tile.innerHTML = `<span class="qv-ti">${svgIcon(key)}</span><span><span class="qv-tt"></span><span class="qv-ts">${SUBS[key]}</span></span>${GO}`;
        tile.querySelector(".qv-tt").textContent = text;
        tile.addEventListener("click", () => setOpen(false));
        grid.appendChild(tile);
      });
    }

    // Contact tile reveals Facebook / WhatsApp buttons
    const contactTile = document.createElement("button");
    contactTile.type = "button";
    contactTile.className = "qv-tile";
    contactTile.style.setProperty("--i", i++);
    contactTile.setAttribute("aria-expanded", "false");
    contactTile.innerHTML = `<span class="qv-ti">${svgIcon("contact")}</span><span><span class="qv-tt">Contact</span><span class="qv-ts">${SUBS.contact}</span></span>${GO}`;
    grid.appendChild(contactTile);

    const fbUrl =
      typeof KIVIX_FACEBOOK_URL !== "undefined" ? KIVIX_FACEBOOK_URL : "#";
    const waUrl =
      typeof KIVIX_WHATSAPP_URL !== "undefined" ? KIVIX_WHATSAPP_URL : "#";
    const contactRow = document.createElement("div");
    contactRow.className = "qv-contact-row";
    contactRow.hidden = true;
    contactRow.innerHTML = `
      <a class="qv-fb" href="${fbUrl}" target="_blank" rel="noopener">${FB}<span>Facebook</span></a>
      <a class="qv-wa" href="${waUrl}" target="_blank" rel="noopener">${WA}<span>WhatsApp</span></a>`;
    contactTile.addEventListener("click", () => {
      const open = contactRow.hidden;
      contactRow.hidden = !open;
      contactTile.classList.toggle("is-open", open);
      contactTile.setAttribute("aria-expanded", String(open));
    });

    const foot = document.createElement("div");
    foot.className = "qv-menu-foot";
    foot.innerHTML = `
      <div class="header-actions qv-cta-wrap"><a class="btn btn-primary qbn-order qv-menu-cta" href="/Checkout/Checkout.html">Order Now</a></div>
      <p class="qv-menu-note">Cash on Delivery · All over Bangladesh</p>`;

    body.append(search, grid, contactRow, foot);
    menu.append(head, body);
    overlay.appendChild(menu);
    document.body.appendChild(overlay);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) setOpen(false);
    });
    close.addEventListener("click", () => setOpen(false));
    return overlay;
  }

  function setOpen(open) {
    buildMenu();
    overlay.classList.toggle("show", open);
    if (toggleBtn) toggleBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }

  function init() {
    toggleBtn = document.querySelector(".nav-toggle");
    if (!toggleBtn) return;

    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    toggleBtn.innerHTML = '<span class="qv-burger"><i></i><i></i></span>';
    toggleBtn.setAttribute("aria-label", "Open menu");
    toggleBtn.setAttribute("aria-expanded", "false");
    toggleBtn.setAttribute("aria-haspopup", "dialog");
  }

  // Capture phase: runs before each page's old dropdown handler,
  // so that old handler never fires.
  document.addEventListener(
    "click",
    (e) => {
      const btn = e.target.closest && e.target.closest(".nav-toggle");
      if (!btn) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      toggleBtn = btn;
      setOpen(!(overlay && overlay.classList.contains("show")));
    },
    true,
  );

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay && overlay.classList.contains("show"))
      setOpen(false);
  });
  window.addEventListener("resize", () => {
    if (
      window.innerWidth > 1100 &&
      overlay &&
      overlay.classList.contains("show")
    )
      setOpen(false);
  });

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* Hide the wishlist / cart counter while it is 0. */
(function () {
  function watch() {
    document
      .querySelectorAll(".header-actions .cart-badge")
      .forEach((badge) => {
        const sync = () =>
          badge.classList.toggle("is-zero", !Number(badge.textContent));
        new MutationObserver(sync).observe(badge, {
          childList: true,
          characterData: true,
          subtree: true,
        });
        sync();
      });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", watch);
  else watch();
})();
