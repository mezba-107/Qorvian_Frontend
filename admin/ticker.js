/* ===================================================
   QORVIAN ADMIN — Top ticker bar editor (Homepage page)
   Admin writes the items, reorders them, picks a speed and
   switches the bar on/off. Saved to /api/ticker; every
   storefront page builds its scrolling strip from it.
=================================================== */
(async function () {
  const admin = await requireAdminAuth();
  if (!admin) return;

  const DEFAULTS = [
    "Headphones",
    "Smart Watches",
    "Power Banks",
    "Gaming Gear",
    "Chargers",
    "Speakers",
  ];
  const MAX_ITEMS = 20;

  const listEl = document.querySelector("[data-tk-list]");
  const previewEl = document.querySelector("[data-tk-preview]");
  const countEl = document.querySelector("[data-tk-count]");
  const newInput = document.querySelector("[data-tk-new]");
  const addBtn = document.querySelector("[data-tk-add]");
  const speedSel = document.querySelector("[data-tk-speed]");
  const activeChk = document.querySelector("[data-tk-active]");
  const saveBtn = document.querySelector("[data-tk-save]");
  const resetBtn = document.querySelector("[data-tk-reset]");
  if (!listEl) return;

  /* ----- custom "Scroll speed" dropdown ----- */
  const dd = document.querySelector("[data-tk-dd]");
  const ddBtn = document.querySelector("[data-tk-dd-btn]");
  const ddLabel = document.querySelector("[data-tk-dd-label]");
  const ddOpts = [
    ...document.querySelectorAll("[data-tk-dd-menu] [role=option]"),
  ];

  function syncSpeedUI() {
    ddOpts.forEach((o) => {
      const on = o.dataset.value === speedSel.value;
      o.setAttribute("aria-selected", on ? "true" : "false");
      if (on) ddLabel.textContent = o.querySelector("b").textContent;
    });
  }
  function setDD(open) {
    dd.classList.toggle("open", open);
    ddBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  ddBtn.addEventListener("click", () => setDD(!dd.classList.contains("open")));
  ddOpts.forEach((o) =>
    o.addEventListener("click", () => {
      speedSel.value = o.dataset.value;
      syncSpeedUI();
      setDD(false);
      ddBtn.focus();
    }),
  );
  document.addEventListener("click", (e) => {
    if (!dd.contains(e.target)) setDD(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setDD(false);
  });
  syncSpeedUI();

  let items = [];

  function renderPreview() {
    const clean = items.map((t) => t.trim()).filter(Boolean);
    previewEl.classList.toggle("tk-preview-off", !activeChk.checked);
    previewEl.innerHTML = clean.length
      ? clean.map((t) => `<span>${escapeHTML(t)}</span>`).join("")
      : `<span style="color:#777">Nothing to show yet</span>`;
  }

  function render() {
    listEl.innerHTML = items
      .map(
        (t, i) => `
      <div class="tk-row" data-i="${i}">
        <input type="text" maxlength="40" value="${escapeHTML(t)}" data-tk-text />
        <button type="button" class="tk-ico" data-tk-up title="Move up" ${i === 0 ? "disabled" : ""}>&uarr;</button>
        <button type="button" class="tk-ico" data-tk-down title="Move down" ${i === items.length - 1 ? "disabled" : ""}>&darr;</button>
        <button type="button" class="tk-ico" data-tk-del title="Remove">&times;</button>
      </div>`,
      )
      .join("");
    if (!items.length) {
      listEl.innerHTML = `<div class="admin-empty" style="padding:14px 4px;text-align:left">No items yet &mdash; add your first one below.</div>`;
    }
    countEl.textContent = `${items.length} / ${MAX_ITEMS} items`;
    addBtn.disabled = items.length >= MAX_ITEMS;
    renderPreview();
  }

  listEl.addEventListener("input", (e) => {
    const row = e.target.closest("[data-i]");
    if (!row || !e.target.matches("[data-tk-text]")) return;
    items[Number(row.dataset.i)] = e.target.value;
    renderPreview();
  });

  listEl.addEventListener("click", (e) => {
    const row = e.target.closest("[data-i]");
    if (!row) return;
    const i = Number(row.dataset.i);
    if (e.target.closest("[data-tk-del]")) {
      items.splice(i, 1);
    } else if (e.target.closest("[data-tk-up]") && i > 0) {
      [items[i - 1], items[i]] = [items[i], items[i - 1]];
    } else if (e.target.closest("[data-tk-down]") && i < items.length - 1) {
      [items[i + 1], items[i]] = [items[i], items[i + 1]];
    } else {
      return;
    }
    render();
  });

  function addItem() {
    const v = newInput.value.trim();
    if (!v) return;
    if (items.length >= MAX_ITEMS) {
      showToast(`Max ${MAX_ITEMS} items`);
      return;
    }
    items.push(v);
    newInput.value = "";
    render();
    newInput.focus();
  }
  addBtn.addEventListener("click", addItem);
  newInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addItem();
    }
  });
  activeChk.addEventListener("change", renderPreview);

  resetBtn.addEventListener("click", () => {
    items = [...DEFAULTS];
    speedSel.value = "normal";
    syncSpeedUI();
    activeChk.checked = true;
    render();
    showToast("Default items restored \u2014 press Save to apply");
  });

  saveBtn.addEventListener("click", async () => {
    const clean = items.map((t) => t.trim()).filter(Boolean);
    if (activeChk.checked && !clean.length) {
      showToast("Add at least one item, or switch the bar off");
      return;
    }
    saveBtn.disabled = true;
    try {
      const saved = await saveTicker({
        active: activeChk.checked,
        items: clean,
        speed: speedSel.value,
      });
      items = [...saved.items];
      render();
      try {
        localStorage.removeItem("qv_ticker_v1");
      } catch (e) {}
      showToast("Ticker bar saved");
    } catch (err) {
      showToast(err.message || "Couldn't save the ticker bar");
    }
    saveBtn.disabled = false;
  });

  try {
    const t = await loadTicker();
    items = [...(t.items || [])];
    speedSel.value = t.speed || "normal";
    syncSpeedUI();
    activeChk.checked = t.active !== false;
  } catch (e) {
    items = [...DEFAULTS];
    activeChk.checked = true;
    showToast("Couldn't load the ticker bar");
  }
  render();
})();
