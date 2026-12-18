/* ===================================================
   QORVIAN ADMIN — Categories
   Categories created here become the filter buttons on the store's
   Collection page, and the Category dropdown in the product form.
=================================================== */
(async function () {
  const admin = await requireAdminAuth();
  if (!admin) return;
  initAdminShell(admin);

  const rowsEl = document.querySelector("[data-category-rows]");
  const emptyEl = document.querySelector("[data-category-empty]");
  const countEl = document.querySelector("[data-category-count]");
  const addForm = document.querySelector("[data-add-category-form]");
  const newInput = document.querySelector("[data-new-category]");

  const overlay = document.querySelector("[data-category-modal-overlay]");
  const renameForm = document.querySelector("[data-rename-form]");

  const canDelete = admin.role !== "Mod";

  function productCount(name) {
    return PRODUCTS.filter((p) => (p.categories || [p.category]).includes(name))
      .length;
  }

  function render() {
    countEl.textContent = CATEGORIES.length ? `(${CATEGORIES.length})` : "";
    if (!CATEGORIES.length) {
      rowsEl.innerHTML = "";
      emptyEl.hidden = false;
      return;
    }
    emptyEl.hidden = true;
    rowsEl.innerHTML = CATEGORIES.map((c) => {
      const n = productCount(c.name);
      return `
      <tr>
        <td data-label="Category"><div class="cell-name">${escapeHTML(c.name)}</div></td>
        <td data-label="Products">${n} product${n === 1 ? "" : "s"}</td>
        <td data-label="Actions">
          <div class="admin-row-actions">
            <button type="button" class="admin-btn-sm" data-rename-category="${c.id}">Rename</button>
            ${canDelete ? `<button type="button" class="admin-btn-sm danger" data-delete-category="${c.id}">Delete</button>` : ""}
          </div>
        </td>
      </tr>`;
    }).join("");
  }

  addForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = newInput.value.trim();
    if (!name) return;
    try {
      await addCategory(name);
    } catch (err) {
      showToast(err.message || "Couldn't add that category");
      return;
    }
    newInput.value = "";
    render();
    showToast("Category added");
  });

  function openRename(cat) {
    renameForm.id.value = cat.id;
    renameForm.name.value = cat.name;
    overlay.classList.add("show");
    document.body.style.overflow = "hidden";
    renameForm.name.focus();
    renameForm.name.select();
  }
  function closeRename() {
    overlay.classList.remove("show");
    document.body.style.overflow = "";
  }
  document
    .querySelectorAll("[data-close-category-modal]")
    .forEach((b) => b.addEventListener("click", closeRename));
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeRename();
  });

  renameForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = renameForm.id.value;
    const name = renameForm.name.value.trim();
    if (!name) return;
    try {
      await renameCategory(id, name);
    } catch (err) {
      showToast(err.message || "Couldn't rename that category");
      return;
    }
    closeRename();
    render();
    showToast("Category renamed");
  });

  rowsEl.addEventListener("click", async (e) => {
    const renameBtn = e.target.closest("[data-rename-category]");
    if (renameBtn) {
      const cat = CATEGORIES.find(
        (c) => String(c.id) === renameBtn.dataset.renameCategory,
      );
      if (cat) openRename(cat);
      return;
    }
    const delBtn = e.target.closest("[data-delete-category]");
    if (delBtn) {
      const cat = CATEGORIES.find(
        (c) => String(c.id) === delBtn.dataset.deleteCategory,
      );
      if (!cat) return;
      const n = productCount(cat.name);
      const note = n
        ? ` Its ${n} product${n === 1 ? "" : "s"} will stay in the store but become uncategorised.`
        : "";
      if (
        !(await confirmDialog(
          `Delete the category "${escapeHTML(cat.name)}"?${note}`,
        ))
      )
        return;
      try {
        await deleteCategory(cat.id);
      } catch (err) {
        showToast(err.message || "Couldn't delete that category");
        return;
      }
      render();
      showToast("Category deleted");
    }
  });

  try {
    await Promise.all([loadCategories(), loadProducts()]);
  } catch (e) {
    showToast("Couldn't load categories");
  }
  render();
})();
