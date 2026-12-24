/* ===================================================
   QORVIAN ADMIN — Products
=================================================== */
(async function () {
  const admin = await requireAdminAuth();
  if (!admin) return;
  initAdminShell(admin);

  const rowsEl = document.querySelector("[data-product-rows]");
  const emptyEl = document.querySelector("[data-product-empty]");
  const countEl = document.querySelector("[data-product-count]");
  const searchInput = document.querySelector("[data-product-search]");

  const overlay = document.querySelector("[data-product-modal-overlay]");
  const form = document.querySelector("[data-product-form]");
  const modalTitle = document.querySelector("[data-product-modal-title]");

  const mainImageInput = document.querySelector("[data-main-image-input]");
  const mainImagePreview = document.querySelector("[data-main-image-preview]");
  const mainImageValue = document.querySelector("[data-main-image-value]");
  const removeMainImageBtn = document.querySelector("[data-remove-main-image]");
  const galleryInput = document.querySelector("[data-gallery-input]");
  const galleryGrid = document.querySelector("[data-gallery-grid]");
  const galleryValue = document.querySelector("[data-gallery-value]");

  const stockToggle = document.querySelector("[data-stock-track-toggle]");
  const stockGrid = document.querySelector("[data-stock-grid]");
  const stockValue = document.querySelector("[data-stock-value]");
  const hasVariants = document.querySelector("[data-has-variants]");
  const qtyWrap = document.querySelector("[data-qty-wrap]");
  const variantFields = document.querySelectorAll("[data-variant-field]");
  function applyVariantMode() {
    const v = hasVariants.checked;
    variantFields.forEach((el) => (el.style.display = v ? "" : "none"));
    qtyWrap.style.display = v ? "none" : "";
    form.sizes.required = v;
    form.defaultSize.required = v;
  }
  hasVariants.addEventListener("change", applyVariantMode);

  let query = "";
  let mainImage = "";
  let cutout = "";
  function renderCutout() {
    document.querySelector("[data-cutout-preview]").innerHTML = cutout
      ? `<img src="${escapeHTML(cutout)}" alt="Bucket page photo" />`
      : `<span class="admin-image-empty">No image</span>`;
    document.querySelector("[data-remove-cutout]").hidden = !cutout;
  }
  document.querySelector("[data-cutout-input]").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      cutout = await uploadImage(file, "products");
      renderCutout();
    } catch (err) {
      showToast(err.message || "Couldn't upload that image");
    }
  });
  document.querySelector("[data-remove-cutout]").addEventListener("click", () => {
    cutout = "";
    renderCutout();
  });
  let gallery = [];
  let stockMap = {}; // { "40": 5, "41": 0, ... } — only meaningful while tracking is on

  function renderMainImagePreview() {
    mainImageValue.value = mainImage;
    if (mainImage) {
      mainImagePreview.innerHTML = `<img src="${escapeHTML(mainImage)}" alt="Main product image" />`;
      removeMainImageBtn.hidden = false;
    } else {
      mainImagePreview.innerHTML = `<span class="admin-image-empty">No image</span>`;
      removeMainImageBtn.hidden = true;
    }
  }

  function renderGalleryPreview() {
    galleryValue.value = JSON.stringify(gallery);
    galleryGrid.innerHTML = gallery
      .map(
        (src, i) => `
      <div class="admin-gallery-thumb">
        <img src="${escapeHTML(src)}" alt="Gallery image ${i + 1}" />
        <button type="button" class="admin-gallery-remove" data-remove-gallery="${i}" aria-label="Remove image">&times;</button>
      </div>`,
      )
      .join("");
  }

  mainImageInput.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    mainImageInput.value = "";
    if (!file) return;
    try {
      mainImage = await uploadImage(file, "products");
      renderMainImagePreview();
    } catch (err) {
      showToast(err.message || "Couldn't upload that image");
    }
  });
  removeMainImageBtn.addEventListener("click", () => {
    mainImage = "";
    renderMainImagePreview();
  });

  galleryInput.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    galleryInput.value = "";
    if (!files.length) return;
    const room = 8 - gallery.length;
    if (room <= 0) {
      showToast("You can add up to 8 gallery images");
      return;
    }
    const toAdd = files.slice(0, room);
    if (files.length > toAdd.length) {
      showToast(`Only added ${toAdd.length} image(s) — 8 max`);
    }
    for (const file of toAdd) {
      try {
        gallery.push(await uploadImage(file, "products"));
      } catch (err) {
        showToast(err.message || "Couldn't upload one of those images");
      }
    }
    renderGalleryPreview();
  });
  galleryGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove-gallery]");
    if (!btn) return;
    gallery.splice(Number(btn.dataset.removeGallery), 1);
    renderGalleryPreview();
  });

  /* ---------- stock per size ---------- */
  function parseSizesFromField() {
    return (form.sizes.value || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function renderStockGrid() {
    const sizes = parseSizesFromField();
    const tracking = stockToggle.checked;
    stockGrid.hidden = !tracking;
    if (!tracking || !sizes.length) {
      stockGrid.innerHTML = "";
      return;
    }
    stockGrid.innerHTML = sizes
      .map((size) => {
        const qty = stockMap[size] ?? "";
        return `
        <div class="admin-stock-item${Number(qty) === 0 ? " is-empty" : ""}" data-stock-item="${size}">
          <label>Size ${size}</label>
          <input type="number" min="0" step="1" inputmode="numeric" placeholder="0" value="${qty}" data-stock-input="${size}" />
        </div>`;
      })
      .join("");
  }

  function collectStock() {
    if (!stockToggle.checked) return null; // untracked = always available
    const sizes = parseSizesFromField();
    const stock = {};
    sizes.forEach((size) => {
      const input = stockGrid.querySelector(`[data-stock-input="${size}"]`);
      const n = input ? Number(input.value) : 0;
      stock[size] = Number.isFinite(n) && n > 0 ? n : 0;
    });
    return stock;
  }

  stockToggle.addEventListener("change", renderStockGrid);
  form.sizes.addEventListener("input", renderStockGrid);
  form.sizes.addEventListener("blur", renderStockGrid);
  stockGrid.addEventListener("input", (e) => {
    const input = e.target.closest("[data-stock-input]");
    if (!input) return;
    const size = input.dataset.stockInput;
    stockMap[size] = input.value;
    const item = input.closest("[data-stock-item]");
    if (item) item.classList.toggle("is-empty", Number(input.value) === 0);
  });

  // Form fields: "price" = Normal Price, "oldPrice" = Discount Price (optional).
  // Entry order doesn't matter: the higher value is always the regular price.
  function calcPricing(a, b) {
    const normal = Number(a) || 0;
    const other = Number(b) || 0;
    if (normal && other && normal !== other) {
      const hi = Math.max(normal, other);
      const lo = Math.min(normal, other);
      return {
        price: lo,
        oldPrice: hi,
        discount: Math.round(((hi - lo) / hi) * 100),
      };
    }
    return { price: normal, oldPrice: null, discount: 0 };
  }

  function recalcDiscount() {
    const r = calcPricing(form.price.value, form.oldPrice.value);
    form.discount.value = r.discount ? r.discount : "";
  }
  form.price.addEventListener("input", recalcDiscount);
  form.oldPrice.addEventListener("input", recalcDiscount);

  function sizesWithStockHTML(p) {
    if (hasNoVariants(p)) {
      if (!p.stock) return `<span class="admin-size-chip">Unlimited</span>`;
      return isProductOutOfStock(p)
        ? `<span class="admin-size-chip is-out">Out of stock</span>`
        : `<span class="admin-size-chip">Qty<small>${getSizeStock(p, 1)}</small></span>`;
    }
    const chips = (p.sizes || []).map((s) => {
      if (!p.stock) return `<span class="admin-size-chip">${s}</span>`;
      return isSizeOutOfStock(p, s)
        ? `<span class="admin-size-chip is-out" title="Out of stock">${s}</span>`
        : `<span class="admin-size-chip">${s}<small>${getSizeStock(p, s)}</small></span>`;
    });
    return `<div class="admin-size-list">${chips.join("")}</div>`;
  }

  function renderRows() {
    const q = query.trim().toLowerCase();
    const list = PRODUCTS.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.brand || "").toLowerCase().includes(q) ||
        (p.categories || [p.category || ""]).some((c) =>
          (c || "").toLowerCase().includes(q),
        ),
    );

    countEl.textContent = PRODUCTS.length;

    if (!list.length) {
      rowsEl.innerHTML = "";
      emptyEl.hidden = false;
      return;
    }
    emptyEl.hidden = true;

    rowsEl.innerHTML = list
      .map(
        (p) => `
      <tr>
        <td data-label="Product">
          <div class="admin-cell-with-thumb admin-product-cell">
            <div class="admin-product-photo">
              <button type="button" class="admin-thumb admin-product-thumb" data-zoom-product="${p.id}" title="Click to enlarge" aria-label="Enlarge photo of ${escapeHTML(p.name).replace(/"/g, "&quot;")}">${productThumbHTML(p, "0 0 300 180", "contain")}</button>
              ${p.discount ? `<span class="admin-product-discount">-${p.discount}%</span>` : ""}
            </div>
            <div class="admin-product-info">
              <div class="cell-name admin-product-name" title="${escapeHTML(p.name).replace(/"/g, "&quot;")}">${escapeHTML(p.name)}</div>
              <div class="admin-product-meta">
                ${p.brand ? `<span class="admin-product-brand">${escapeHTML(p.brand)}</span>` : ""}
                <span class="admin-product-id">#${String(p.id).slice(-6).toUpperCase()}</span>
              </div>
            </div>
          </div>
        </td>
        <td data-label="Category">${
          (p.categories || []).length
            ? `<div class="admin-cat-list">${p.categories
                .map(
                  (c) =>
                    `<span class="admin-badge approved">${escapeHTML(c)}</span>`,
                )
                .join("")}</div>`
            : "—"
        }</td>
        <td data-label="Price" class="cell-name"><div class="admin-price-stack"><span>${formatBDT(p.price)}</span>${
          p.oldPrice
            ? `<div class="cell-sub" style="text-decoration:line-through">${formatBDT(p.oldPrice)}</div>`
            : ""
        }${p.discount ? `<div class="cell-sub" style="color:var(--red-deep);font-weight:700">-${p.discount}%</div>` : ""}</div></td>
        <td data-label="Tag"><div class="admin-tag-stack">${p.tag ? `<span class="admin-badge approved">${escapeHTML(p.tag)}</span>` : "—"}${isProductOutOfStock(p) ? `<span class="admin-badge cancelled">Stock Out</span>` : ""}</div></td>
        <td data-label="Sizes">${sizesWithStockHTML(p)}</td>
        <td data-label="Actions">
          <div class="admin-row-actions">
            <button type="button" class="admin-btn-sm" data-edit-product="${p.id}">Edit</button>
            ${admin.role !== "Mod" ? `<button type="button" class="admin-btn-sm danger" data-delete-product="${p.id}">Delete</button>` : ""}
          </div>
        </td>
      </tr>`,
      )
      .join("");
  }

  /* ---------- category picker (several allowed) + inline "New category" ---------- */
  const catPicks = document.querySelector("[data-category-picks]");
  const newCatToggle = document.querySelector("[data-new-cat-toggle]");
  const newCatRow = document.querySelector("[data-new-cat-row]");
  const newCatInput = document.querySelector("[data-new-cat-input]");
  const newCatSave = document.querySelector("[data-new-cat-save]");

  function getPickedCategories() {
    return [...catPicks.querySelectorAll("input:checked")].map((i) => i.value);
  }
  // selected = array of category names to tick. A deleted category simply
  // isn't in the list any more, so it drops out on its own.
  function fillCategoryPicks(selected) {
    const picked = new Set(selected || []);
    if (!CATEGORIES.length) {
      catPicks.innerHTML = `<span class="cell-sub">No categories yet — add one below.</span>`;
      return;
    }
    catPicks.innerHTML = CATEGORIES.map(
      (c) =>
        `<label class="cat-pick"><input type="checkbox" name="categories" value="${escapeHTML(c.name).replace(/"/g, "&quot;")}"${picked.has(c.name) ? " checked" : ""} /><span>${escapeHTML(c.name)}</span></label>`,
    ).join("");
  }
  function hideNewCategoryRow() {
    newCatRow.style.display = "none";
    newCatInput.value = "";
  }
  newCatToggle.addEventListener("click", () => {
    const open = newCatRow.style.display === "none";
    newCatRow.style.display = open ? "flex" : "none";
    if (open) newCatInput.focus();
  });
  async function saveNewCategory() {
    const name = newCatInput.value.trim();
    if (!name) return;
    const existing = CATEGORIES.find(
      (c) => c.name.toLowerCase() === name.toLowerCase(),
    );
    try {
      const cat = existing || (await addCategory(name));
      fillCategoryPicks([...new Set([...getPickedCategories(), cat.name])]);
      hideNewCategoryRow();
      showToast(existing ? "Category selected" : "Category added");
    } catch (err) {
      showToast(err.message || "Couldn't add that category");
    }
  }
  newCatSave.addEventListener("click", saveNewCategory);
  newCatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault(); // don't submit the whole product form
      saveNewCategory();
    }
  });

  function openModal(product) {
    form.reset();
    if (product) {
      modalTitle.textContent = "Edit Product";
      form.id.value = product.id;
      form.name.value = product.name;
      form.brand.value = product.brand || "";
      fillCategoryPicks(product.categories || []);
      form.tag.value = product.tag || "";
      // Show Normal Price (higher) + Discount Price (lower) like the labels say.
      const hi = Math.max(product.price || 0, product.oldPrice || 0);
      const lo = Math.min(product.price || 0, product.oldPrice || Infinity);
      form.price.value = hi;
      form.oldPrice.value = product.oldPrice && lo < hi ? lo : "";
      recalcDiscount();
      form.tone.value = product.tone || "#1a1a1a";
      form.toneColor.value = product.tone || "#1a1a1a";
      form.description.value = product.description || "";
      form.features.value = (product.features || []).join("\n");
      form.sizes.value = (product.sizes || []).join(", ");
      form.defaultSize.value = product.defaultSize || "";
      mainImage = product.image || "";
      cutout = product.cutout || "";
      gallery = (product.gallery || []).slice(0, 8);
      stockToggle.checked = !!product.stock;
      stockMap = { ...(product.stock || {}) };
      hasVariants.checked = !hasNoVariants(product);
      form.simpleQty.value =
        hasNoVariants(product) && product.stock ? getSizeStock(product, 1) : "";
      if (!hasVariants.checked) {
        form.sizes.value = "";
        form.defaultSize.value = "";
      }
    } else {
      modalTitle.textContent = "Add Product";
      form.id.value = "";
      fillCategoryPicks([]);
      form.tone.value = "#1a1a1a";
      form.toneColor.value = "#1a1a1a";
      mainImage = "";
      cutout = "";
      gallery = [];
      stockToggle.checked = false;
      stockMap = {};
      hasVariants.checked = false;
      form.simpleQty.value = "";
    }
    applyVariantMode();
    hideNewCategoryRow();
    renderMainImagePreview();
    renderCutout();
    renderGalleryPreview();
    renderStockGrid();
    overlay.classList.add("show");
    document.body.style.overflow = "hidden";
    formSnapshot = getFormState();
  }
  function closeModal() {
    hideDiscardConfirm();
    overlay.classList.remove("show");
    document.body.style.overflow = "";
  }

  // ---- unsaved-changes guard ----
  // Snapshot of everything the admin can change in the form, taken when the
  // modal opens. If it differs when they try to close, ask before discarding.
  let formSnapshot = "";
  function getFormState() {
    const data = {};
    new FormData(form).forEach((v, k) => {
      if (typeof v !== "string") return;
      // checkboxes (categories) share one name — keep all of them
      data[k] = k in data ? [].concat(data[k], v) : v;
    });
    return JSON.stringify({ data, cutout, mainImage, gallery, stockMap });
  }
  function isDirty() {
    return getFormState() !== formSnapshot;
  }

  const confirmEl = document.createElement("div");
  confirmEl.className = "admin-confirm-overlay";
  confirmEl.innerHTML = `
    <div class="admin-confirm" role="alertdialog" aria-modal="true">
      <div class="admin-confirm-icon">!</div>
      <h4>Discard changes?</h4>
      <p>You have unsaved changes. If you leave now, everything you entered will be lost.</p>
      <div class="admin-confirm-actions">
        <button type="button" class="btn btn-secondary" data-confirm-keep>Keep editing</button>
        <button type="button" class="btn btn-primary" data-confirm-discard>Discard</button>
      </div>
    </div>`;
  document.body.appendChild(confirmEl);
  function showDiscardConfirm() {
    confirmEl.classList.add("show");
  }
  function hideDiscardConfirm() {
    confirmEl.classList.remove("show");
  }
  confirmEl
    .querySelector("[data-confirm-keep]")
    .addEventListener("click", hideDiscardConfirm);
  confirmEl
    .querySelector("[data-confirm-discard]")
    .addEventListener("click", closeModal);
  confirmEl.addEventListener("click", (e) => {
    if (e.target === confirmEl) hideDiscardConfirm();
  });

  // Called for Cancel, outside click and Esc. Save still uses closeModal().
  function requestClose() {
    if (confirmEl.classList.contains("show")) return;
    if (isDirty()) showDiscardConfirm();
    else closeModal();
  }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !overlay.classList.contains("show")) return;
    if (confirmEl.classList.contains("show")) hideDiscardConfirm();
    else requestClose();
  });

  document
    .querySelector("[data-open-add-product]")
    .addEventListener("click", () => openModal(null));
  document
    .querySelectorAll("[data-close-product-modal]")
    .forEach((btn) => btn.addEventListener("click", requestClose));
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) requestClose();
  });

  form.toneColor.addEventListener("input", () => {
    form.tone.value = form.toneColor.value;
  });
  form.tone.addEventListener("input", () => {
    if (/^#[0-9a-fA-F]{6}$/.test(form.tone.value)) {
      form.toneColor.value = form.tone.value;
    }
  });

  searchInput.addEventListener("input", (e) => {
    query = e.target.value;
    renderRows();
  });

  rowsEl.addEventListener("click", async (e) => {
    const editBtn = e.target.closest("[data-edit-product]");
    if (editBtn) {
      const product = getProductById(editBtn.dataset.editProduct);
      if (product) openModal(product);
      return;
    }
    const delBtn = e.target.closest("[data-delete-product]");
    if (delBtn) {
      const product = getProductById(delBtn.dataset.deleteProduct);
      if (!product) return;
      if (
        !(await confirmDialog(
          `Delete "${product.name}"? This can't be undone.`,
        ))
      )
        return;
      try {
        await deleteProduct(product.id);
      } catch (err) {
        showToast(err.message || "Couldn't delete that product");
        return;
      }
      renderRows();
      showToast("Product deleted");
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const id = fd.get("id");
    const { price, oldPrice, discount } = calcPricing(
      fd.get("price"),
      fd.get("oldPrice"),
    );
    const simple = !hasVariants.checked;
    const simpleQty = String(fd.get("simpleQty") || "").trim();
    const sizes = simple
      ? [1]
      : fd
          .get("sizes")
          .split(",")
          .map((s) => Number(s.trim()))
          .filter((n) => !Number.isNaN(n));
    const features = fd
      .get("features")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: fd.get("name").trim(),
      brand: fd.get("brand").trim(),
      categories: fd
        .getAll("categories")
        .map((c) => String(c).trim())
        .filter(Boolean),
      category: (fd.getAll("categories")[0] || "").trim(),
      tag: fd.get("tag").trim(),
      price,
      oldPrice,
      discount,
      tone: fd.get("tone").trim() || "#1a1a1a",
      image: mainImage || "",
      cutout,
      gallery: gallery.slice(),
      description: fd.get("description").trim(),
      features,
      sizes,
      defaultSize: simple ? 1 : Number(fd.get("defaultSize")),
      stock: simple
        ? simpleQty === ""
          ? null
          : { 1: Math.max(0, Math.floor(Number(simpleQty)) || 0) }
        : collectStock(),
    };

    try {
      if (id) {
        await updateProduct(id, payload);
        showToast("Product updated");
      } else {
        await addProduct(payload);
        showToast("Product added");
      }
    } catch (err) {
      showToast(err.message || "Couldn't save that product");
      return;
    }
    closeModal();
    renderRows();
  });

  try {
    await Promise.all([loadProducts(), loadCategories()]);
  } catch (e) {
    showToast("Couldn't load products");
  }
  /* ---------- click a thumbnail: photo viewer, gallery as a slideshow ---------- */
  const zoomEl = document.createElement("div");
  zoomEl.className = "admin-zoom-overlay";
  zoomEl.innerHTML = `
    <div class="admin-zoom-box" role="dialog" aria-modal="true" aria-label="Product photos">
      <button type="button" class="admin-zoom-close" aria-label="Close">&times;</button>
      <div class="admin-zoom-stage">
        <div class="admin-zoom-track"></div>
        <span class="admin-zoom-count"></span>
        <button type="button" class="admin-zoom-nav prev" aria-label="Previous photo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </button>
        <button type="button" class="admin-zoom-nav next" aria-label="Next photo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
        </button>
      </div>
      <div class="admin-zoom-dots"></div>
      <div class="admin-zoom-caption"></div>
    </div>`;
  document.body.appendChild(zoomEl);

  const zBox = zoomEl.querySelector(".admin-zoom-box");
  const zStage = zoomEl.querySelector(".admin-zoom-stage");
  const zTrack = zoomEl.querySelector(".admin-zoom-track");
  const zCount = zoomEl.querySelector(".admin-zoom-count");
  const zDotsEl = zoomEl.querySelector(".admin-zoom-dots");
  let zTotal = 0;
  let zIndex = 0;

  function zoomGo(i, animate = true) {
    if (!zTotal) return;
    zIndex = ((i % zTotal) + zTotal) % zTotal;
    zTrack.style.transition = animate
      ? "transform 0.35s cubic-bezier(0.65, 0, 0.35, 1)"
      : "none";
    zTrack.style.transform = `translateX(-${zIndex * 100}%)`;
    zCount.textContent = `${zIndex + 1} / ${zTotal}`;
    [...zDotsEl.children].forEach((d, di) =>
      d.classList.toggle("active", di === zIndex),
    );
  }

  function openZoom(p) {
    // main photo first, then the gallery photos (no duplicates, no blanks)
    const urls = [...new Set([p.image, ...(p.gallery || [])].filter(Boolean))];
    const big = (u) => (typeof cldThumb === "function" ? cldThumb(u, 1100) : u);
    zTrack.innerHTML = urls.length
      ? urls
          .map(
            (u) =>
              `<div class="admin-zoom-slide"><img src="${escapeHTML(big(u)).replace(/"/g, "&quot;")}" alt="" draggable="false" /></div>`,
          )
          .join("")
      : `<div class="admin-zoom-slide">${productThumbHTML(p, "0 0 300 180", "contain")}</div>`;
    zTotal = Math.max(urls.length, 1);
    zDotsEl.innerHTML =
      zTotal > 1
        ? Array.from(
            { length: zTotal },
            (_, i) =>
              `<button type="button" aria-label="Photo ${i + 1}" data-zoom-dot="${i}"></button>`,
          ).join("")
        : "";
    zBox.classList.toggle("is-single", zTotal < 2);
    zoomEl.querySelector(".admin-zoom-caption").textContent = p.name;
    zoomEl.classList.add("show");
    zoomGo(0, false);
  }
  function closeZoom() {
    zoomEl.classList.remove("show");
  }

  zoomEl.addEventListener("click", (e) => {
    if (e.target === zoomEl || e.target.closest(".admin-zoom-close")) {
      closeZoom();
      return;
    }
    if (e.target.closest(".admin-zoom-nav.prev")) zoomGo(zIndex - 1);
    else if (e.target.closest(".admin-zoom-nav.next")) zoomGo(zIndex + 1);
    const dot = e.target.closest("[data-zoom-dot]");
    if (dot) zoomGo(Number(dot.dataset.zoomDot));
  });
  document.addEventListener("keydown", (e) => {
    if (!zoomEl.classList.contains("show")) return;
    if (e.key === "Escape") closeZoom();
    else if (e.key === "ArrowRight") zoomGo(zIndex + 1);
    else if (e.key === "ArrowLeft") zoomGo(zIndex - 1);
  });

  // swipe / drag with finger or mouse
  let zDragId = null;
  let zStartX = 0;
  let zDx = 0;
  zStage.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".admin-zoom-nav") || zTotal < 2) return;
    zDragId = e.pointerId;
    zStartX = e.clientX;
    zDx = 0;
    zStage.setPointerCapture(e.pointerId);
    zTrack.style.transition = "none";
  });
  zStage.addEventListener("pointermove", (e) => {
    if (e.pointerId !== zDragId) return;
    zDx = e.clientX - zStartX;
    zTrack.style.transform = `translateX(calc(${-zIndex * 100}% + ${zDx}px))`;
  });
  function zEnd(e) {
    if (e.pointerId !== zDragId) return;
    zDragId = null;
    if (Math.abs(zDx) > 50) zoomGo(zIndex + (zDx < 0 ? 1 : -1));
    else zoomGo(zIndex);
    zDx = 0;
  }
  zStage.addEventListener("pointerup", zEnd);
  zStage.addEventListener("pointercancel", zEnd);

  rowsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-zoom-product]");
    if (!btn) return;
    const p = PRODUCTS.find((x) => String(x.id) === btn.dataset.zoomProduct);
    if (p) openZoom(p);
  });

  renderRows();
})();
