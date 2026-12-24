/* ===================================================
   QORVIAN — PRODUCTS / COLLECTION PAGE ONLY
   Independent from script.js and Product details.js —
   editing this file will not affect the other two pages.
   Requires: data.js (PRODUCTS, CART, getProductById, formatBDT, ...)
=================================================== */

function renderGrid(targetSelector, list, totalMatching) {
  const el = document.querySelector(targetSelector);
  if (!el) return;
  el.innerHTML = list.map((p) => productCardHTML(p)).join("");

  const countEl = document.querySelector("[data-result-count]");
  if (countEl) {
    const total = totalMatching !== undefined ? totalMatching : PRODUCTS.length;
    countEl.textContent = `Showing ${list.length} of ${total} gadgets`;
  }
}

/* ---------- mobile nav toggle ---------- */
function initNavToggle() {
  const btn = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".main-nav");
  if (!btn || !nav) return;
  btn.addEventListener("click", () => {
    const open = nav.classList.toggle("open-mobile");
    if (open) {
      nav.style.cssText =
        "display:flex;position:absolute;top:64px;left:0;right:0;background:#000;flex-direction:column;padding:16px 24px;gap:16px;border-top:1px solid #222;";
    } else {
      nav.style.cssText = "";
    }
  });
}

/* ---------- category + price filter, out-of-stock-last sort, pagination ---------- */
const PAGE_SIZE = 8;
let visibleCount = PAGE_SIZE;
let currentCategoryFilter = "all";
let currentPriceSort = "default";

function filterProducts(f) {
  if (f === "all") return PRODUCTS;
  if (f === "offers") return PRODUCTS.filter((p) => p.discount);
  return PRODUCTS.filter((p) => (p.categories || [p.category]).includes(f));
}

function sortByPrice(list, mode) {
  if (mode === "low-high") return [...list].sort((a, b) => a.price - b.price);
  if (mode === "high-low") return [...list].sort((a, b) => b.price - a.price);
  return list;
}

// Out-of-stock items always sink to the end of the grid, whatever
// category filter or price sort is active — applied last so it wins
// over (but doesn't undo) the price ordering above, since Array.sort
// is stable in every modern browser.
function sortOutOfStockLast(list) {
  return [...list].sort(
    (a, b) => Number(isProductOutOfStock(a)) - Number(isProductOutOfStock(b)),
  );
}

function getFilteredSortedList() {
  const byCategory = filterProducts(currentCategoryFilter);
  const priceSorted = sortByPrice(byCategory, currentPriceSort);
  return sortOutOfStockLast(priceSorted);
}

// Re-renders the grid from current filter/price/pagination state —
// call this instead of renderGrid directly whenever any of those change.
function renderProductsPage() {
  const fullList = getFilteredSortedList();
  const visible = fullList.slice(0, visibleCount);
  renderGrid("[data-grid]", visible, fullList.length);

  const viewMoreRow = document.querySelector("[data-view-more-row]");
  const viewMoreBtn = document.querySelector("[data-view-more]");
  if (viewMoreRow) viewMoreRow.hidden = fullList.length <= PAGE_SIZE;
  if (viewMoreBtn) {
    viewMoreBtn.textContent =
      visibleCount >= fullList.length ? "View Less" : "View More";
  }
}

// Builds one chip per admin-created category (Admin → Categories), in the
// order the admin created them. Names are always escaped / read back via
// dataset, so a category like  Phone "Cases" & Covers  can't break the page.
function renderCategoryChips() {
  const wrap = document.querySelector("[data-category-chips]");
  if (!wrap) return;
  wrap.innerHTML = (typeof CATEGORIES !== "undefined" ? CATEGORIES : [])
    .map(
      (c) =>
        `<button class="filter-chip" data-filter="${escapeHTML(c.name).replace(/"/g, "&quot;")}">${escapeHTML(c.name)}</button>`,
    )
    .join("");
}

function applyFilter(filterValue) {
  const chips = [...document.querySelectorAll("[data-filters] .filter-chip")];
  const chip = chips.find((c) => c.dataset.filter === filterValue);
  if (!chip) return;
  chips.forEach((c) => c.classList.remove("active"));
  chip.classList.add("active");
  currentCategoryFilter = filterValue;
  visibleCount = PAGE_SIZE;
  renderProductsPage();
}

function initFilters() {
  // One delegated listener — chips are created dynamically.
  const row = document.querySelector("[data-filters]");
  if (row) {
    row.addEventListener("click", (e) => {
      const chip = e.target.closest(".filter-chip");
      if (chip) applyFilter(chip.dataset.filter);
    });
  }

  // Nav / footer "Offers" links point here as /Products/products.html#offers —
  // land straight on the Offers filter (discounted gadgets only) instead of
  // just scrolling to the section. A link like products.html?category=Speakers
  // opens straight on that category.
  const wanted = new URLSearchParams(window.location.search).get("category");
  if (wanted) {
    applyFilter(wanted);
  } else if (window.location.hash === "#offers") {
    applyFilter("offers");
  }
}

function initPriceFilter() {
  const select = document.querySelector("[data-price-filter]");
  if (!select) return;
  select.addEventListener("change", () => {
    currentPriceSort = select.value;
    visibleCount = PAGE_SIZE;
    renderProductsPage();
  });
  buildSortDropdown(select);
}

/* Custom-styled dropdown that drives the (hidden) native <select>.
   The browser's own option list can't be styled, so we draw ours and
   just set select.value + fire "change" — the filter logic above is
   untouched. */
function buildSortDropdown(select) {
  if (select.dataset.enhanced) return;
  select.dataset.enhanced = "1";
  select.classList.add("is-enhanced");

  const wrap = document.createElement("div");
  wrap.className = "qv-dd";
  wrap.innerHTML = `
    <button type="button" class="qv-dd-btn" aria-haspopup="listbox" aria-expanded="false">
      <svg class="qv-dd-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3"/></svg>
      <span class="qv-dd-label"></span>
      <svg class="qv-dd-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
    </button>
    <ul class="qv-dd-list" role="listbox" hidden></ul>`;
  select.insertAdjacentElement("afterend", wrap);

  const btn = wrap.querySelector(".qv-dd-btn");
  const label = wrap.querySelector(".qv-dd-label");
  const list = wrap.querySelector(".qv-dd-list");
  const CHECK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

  list.innerHTML = [...select.options]
    .map(
      (o) =>
        `<li role="option" tabindex="-1" data-value="${o.value}"><span>${o.textContent}</span>${CHECK}</li>`,
    )
    .join("");

  function sync() {
    const opt = select.options[select.selectedIndex];
    label.textContent = opt ? opt.textContent : "";
    wrap.classList.toggle("is-set", select.value !== "default");
    list.querySelectorAll("li").forEach((li) => {
      const on = li.dataset.value === select.value;
      li.classList.toggle("is-selected", on);
      li.setAttribute("aria-selected", String(on));
    });
  }
  function setOpen(open) {
    list.hidden = !open;
    wrap.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", String(open));
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(list.hidden);
  });
  list.addEventListener("click", (e) => {
    const li = e.target.closest("li[data-value]");
    if (!li) return;
    select.value = li.dataset.value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    sync();
    setOpen(false);
  });
  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
  select.addEventListener("change", sync);
  sync();
}

function initViewMore() {
  const btn = document.querySelector("[data-view-more]");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const fullList = getFilteredSortedList();
    if (visibleCount >= fullList.length) {
      // everything's already showing — collapse back to the first page
      visibleCount = PAGE_SIZE;
      renderProductsPage();
      document
        .querySelector("[data-grid]")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      visibleCount += PAGE_SIZE;
      renderProductsPage();
    }
  });
}

/* ---------- products page bootstrap ---------- */
document.addEventListener("DOMContentLoaded", async () => {
  await KIVIX_READY;
  initNavToggle();

  renderCategoryChips();
  renderProductsPage();
  initFilters();
  initPriceFilter();
  initViewMore();
});
