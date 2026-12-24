/* QORVIAN Bucket page: conveyor belt -> bucket -> checkout (uses CART from data.js) */
const $ = (s) => document.querySelector(s);

// Live Server has no /product rewrite, so open the page file directly there
const detailUrl = (id) =>
  `${/^(localhost|127\.)/.test(location.hostname) ? "/Products/Product%20details.html" : "/product"}?id=${encodeURIComponent(id)}`;
// e_trim: Cloudinary cuts the empty border around a cutout so the product fills the space
const photo = (p) =>
  p?.cutout ? p.cutout.replace("/image/upload/", "/image/upload/e_trim/") : p?.image || "";

function variantFor(p) {
  return (p.sizes || []).find((s) => !isSizeOutOfStock(p, s));
}
function inCart(p, size) {
  return CART.find((i) => String(i.productId) === String(p.id) && i.size === size)?.qty || 0;
}

function renderBasket() {
  const units = CART.flatMap((i, n) => Array(i.qty).fill({ i, n }));
  $("[data-inside]").innerHTML =
    units
      .slice(-6)
      .map(({ i, n }) => `<img src="${escapeHTML(photo(byId(String(i.productId))) || i.image)}" data-n="${n}" draggable="false" alt="${escapeHTML(i.name)}" title="Drag back to the shop to remove">`)
      .join("") + (units.length > 6 ? `<b>+${units.length - 6}</b>` : "");
  $("[data-lines]").innerHTML = CART.length
    ? CART.map((i, n) => {
        const name = escapeHTML(i.name);
        return `<li><img src="${escapeHTML(photo(byId(String(i.productId))) || i.image)}" alt=""><span>${name}</span><div class="bk-qty"><button type="button" data-step="-1" data-n="${n}" aria-label="One less ${name}">−</button><b>${i.qty}</b><button type="button" data-step="1" data-n="${n}" aria-label="One more ${name}">+</button></div><strong>${formatBDT(i.price * i.qty)}</strong><button type="button" class="bk-x" data-remove="${n}" aria-label="Remove ${name}">×</button></li>`;
      }).join("")
    : '<li class="bk-empty">Your bucket is empty.</li>';
  $("[data-total]").textContent = formatBDT(getCartTotal());
  $("[data-checkout]").setAttribute("aria-disabled", String(!CART.length));
}

function addToBucket(p, from) {
  const size = variantFor(p);
  const stock = getSizeStock(p, size);
  if (stock !== null && inCart(p, size) >= stock) return showToast("No more stock for this item");
  addToCart(p, size, 1);
  renderBasket();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!from) return bumpBasket();
  const a = from.getBoundingClientRect();
  const b = $("[data-basket]").getBoundingClientRect();
  const img = document.createElement("img");
  img.className = "bk-fly";
  img.src = photo(p);
  img.style.cssText = `left:${a.left + 40}px;top:${a.top + 20}px`;
  document.body.appendChild(img);
  const dx = b.left + b.width / 2 - a.left - 95;
  const dy = b.top + b.height * 0.4 - a.top - 75;
  img.animate(
    [
      { transform: "none" },
      { transform: `translate(${dx * 0.55}px,${Math.min(0, dy * 0.2) - 50}px) scale(1.12) rotate(-6deg)`, offset: 0.45 },
      { transform: `translate(${dx}px,${dy}px) scale(.5) rotate(4deg)` },
    ],
    { duration: 700, easing: "cubic-bezier(.45,0,.25,1)" },
  ).onfinish = () => { img.remove(); bumpBasket(); };
}

function bumpBasket() {
  $("[data-basket]").animate(
    [{ transform: "none" }, { transform: "translateY(5px) scale(1.03,.96)" }, { transform: "translateY(-3px)" }, { transform: "none" }],
    { duration: 380, easing: "ease-out" },
  );
}

function renderShelves() {
  const items = PRODUCTS.filter(photo);
  if (!items.length) return;
  let n = 0;
  document.querySelectorAll("[data-niche]").forEach((niche) => {
    niche.innerHTML = niche.dataset.niche
      .split(",")
      .map((count) => `<div class="bk-shelf">${Array.from({ length: Number(count) }, () => {
        const p = items[n++ % items.length];
        return `<a href="${detailUrl(p.id)}" title="${escapeHTML(p.name)}"><span class="bk-pic"><img class="${p.cutout ? "cut" : ""}" src="${escapeHTML(photo(p))}" alt="${escapeHTML(p.name)}"></span><b>${formatBDT(p.price)}</b></a>`;
      }).join("")}</div>`)
      .join("");
  });
}

/* drag (mouse + touch) into the basket; double click / double tap opens details */
function beltGestures(track, basket) {
  let start = null, ghost = null, last = { id: null, t: 0 };
  const over = (e) => {
    const r = basket.getBoundingClientRect();
    return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
  };
  const end = () => {
    ghost?.remove();
    ghost = start = null;
    basket.classList.remove("over");
    track.classList.remove("dragging");
  };
  const open = (id) => (location.href = detailUrl(id));
  track.addEventListener("pointerdown", (e) => {
    const item = e.target.closest(".bk-item");
    if (item && e.button === 0 && !e.target.closest(".bk-add")) start = { id: item.dataset.id, x: e.clientX, y: e.clientY };
  });
  window.addEventListener("pointermove", (e) => {
    if (!start) return;
    if (!ghost) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return;
      ghost = document.createElement("img");
      ghost.className = "bk-fly";
      ghost.src = photo(byId(start.id));
      document.body.appendChild(ghost);
      track.classList.add("dragging");
    }
    ghost.style.cssText = `left:${e.clientX - 55}px;top:${e.clientY - 55}px`;
    basket.classList.toggle("over", over(e));
  });
  window.addEventListener("pointerup", (e) => {
    if (!start) return;
    const { id } = start;
    if (ghost) {
      if (over(e)) addToBucket(byId(id));
    } else if (last.id === id && Date.now() - last.t < 450) {
      open(id);
    } else last = { id, t: Date.now() };
    end();
  });
  window.addEventListener("pointercancel", end);
  track.addEventListener("click", (e) => {
    const item = e.target.closest(".bk-add")?.closest(".bk-item");
    if (item) addToBucket(byId(item.dataset.id), item);
  });
  // tabbing to an off-screen item scrolls the clipped belt; put it back afterwards
  track.addEventListener("focusout", () => (track.parentElement.scrollLeft = 0));
  track.addEventListener("keydown", (e) => {
    const item = e.target.closest(".bk-grab")?.closest(".bk-item");
    if (!item) return;
    if (e.key === "Enter") { e.preventDefault(); open(item.dataset.id); }
    if (e.key === " ") { e.preventDefault(); addToBucket(byId(item.dataset.id), item); }
  });
}

/* drag an item out of the basket and drop it on the shop or belt to remove it */
function basketGestures() {
  const shop = $(".bk-shop");
  let drag = null;
  const over = (e) => e.clientY < shop.getBoundingClientRect().bottom;
  const end = () => {
    drag?.ghost.remove();
    drag = null;
    shop.classList.remove("drop");
  };
  $("[data-inside]").addEventListener("pointerdown", (e) => {
    const img = e.target.closest("img");
    if (!img || e.button !== 0) return;
    e.preventDefault();
    const ghost = img.cloneNode();
    ghost.className = "bk-fly";
    ghost.style.cssText = `left:${e.clientX - 55}px;top:${e.clientY - 55}px`;
    document.body.appendChild(ghost);
    drag = { n: Number(img.dataset.n), ghost };
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    drag.ghost.style.cssText = `left:${e.clientX - 55}px;top:${e.clientY - 55}px`;
    shop.classList.toggle("drop", over(e));
  });
  window.addEventListener("pointerup", (e) => {
    if (!drag) return;
    if (over(e) && CART[drag.n]) {
      updateCartQty(drag.n, CART[drag.n].qty - 1);
      renderBasket();
      showToast("Removed from your bucket");
    }
    end();
  });
  window.addEventListener("pointercancel", end);
}

function renderBelt() {
  const list = PRODUCTS.filter((p) => variantFor(p) !== undefined).slice(0, 20);
  const track = $("[data-track]");
  if (!list.length) {
    track.innerHTML = '<p class="bk-note">No gadgets in stock right now.</p>';
    track.style.animation = "none";
    return;
  }
  const set = Array(Math.ceil(14 / list.length)).fill(list).flat();
  track.innerHTML = [...set, ...set]
    .map((p, n) => {
      const name = escapeHTML(p.name);
      const copy = n >= list.length;
      const tab = copy ? ' tabindex="-1"' : "";
      return `<div class="bk-item" data-id="${escapeHTML(p.id)}"${copy ? ' aria-hidden="true"' : ""}><button type="button" class="bk-grab"${tab} aria-label="${name}. Enter for details, Space to add"><i class="bk-plate"><img class="${p.cutout ? "cut" : ""}" src="${escapeHTML(photo(p))}" alt="" draggable="false"></i></button><div class="bk-tag"><p><span>${name}</span><b>${formatBDT(p.price)}</b></p><button type="button" class="bk-add"${tab} aria-label="Add ${name} to bucket">+</button></div></div>`;
    })
    .join("");
  track.style.setProperty("--dur", set.length * 4.1 + "s");
}

const byId = (id) => PRODUCTS.find((p) => String(p.id) === id);

function onCartChange() {
  renderBasket();
}

document.addEventListener("DOMContentLoaded", async () => {
  const navBtn = $(".nav-toggle");
  navBtn?.addEventListener("click", () => {
    const nav = $(".main-nav");
    nav.style.cssText = nav.classList.toggle("open-mobile")
      ? "display:flex;position:absolute;top:64px;left:0;right:0;background:#000;flex-direction:column;padding:16px 24px;gap:16px"
      : "";
  });
  await KIVIX_READY;
  $("[data-rollers]").innerHTML = "<i></i>".repeat(Math.ceil(Math.max(screen.width, innerWidth) / 56) + 1);
  renderShelves();
  renderBelt();
  renderBasket();

  const track = $("[data-track]");
  const basket = $("[data-basket]");
  beltGestures(track, basket);
  basketGestures();
  const main = $(".bk");
  const fit = () => main.style.setProperty("--top", `${main.getBoundingClientRect().top + window.scrollY}px`);
  fit();
  window.addEventListener("resize", fit);
  $("[data-lines]").addEventListener("click", (e) => {
    const step = e.target.closest("[data-step]");
    if (step) {
      const n = Number(step.dataset.n), by = Number(step.dataset.step), line = CART[n];
      const stock = getSizeStock(byId(String(line.productId)), line.size);
      if (by > 0 && stock !== null && line.qty >= stock) return showToast("No more stock for this item");
      updateCartQty(n, line.qty + by);
      renderBasket();
      $(`[data-step="${by}"][data-n="${n}"]`)?.focus();
      return;
    }
    const btn = e.target.closest("[data-remove]");
    if (!btn) return;
    removeFromCart(Number(btn.dataset.remove));
    renderBasket();
  });
  $("[data-belt-pause]").addEventListener("click", (e) => {
    const paused = track.classList.toggle("paused");
    e.target.textContent = paused ? "Start belt" : "Pause belt";
    e.target.setAttribute("aria-pressed", paused);
  });
});
