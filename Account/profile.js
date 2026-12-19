/* ===================================================
   QORVIAN — MY ACCOUNT PAGE
   /Account/profile.html only.
   Requires: data.js (getCurrentCustomer, updateCustomerProfile,
   updateCustomerAvatar, changeCustomerPassword, deleteCustomerAccount,
   getCustomerAddresses, addCustomerAddress, updateCustomerAddress,
   deleteCustomerAddress, setDefaultCustomerAddress, getCustomerOrders,
   requestOrderCancellation, customerLogout, formatBDT), cart.js
   (showToast), auth.js (openAuthModal, refreshAccountUI,
   customerAvatarHTML).
=================================================== */

/* ---------- mobile nav toggle (same pattern as every other page) ---------- */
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

const ZONE_LABELS = { inside: "Inside Dhaka", outside: "Outside Dhaka" };
const STATUS_LABELS = {
  Pending: "Pending",
  Approved: "Processing",
  Done: "Delivered",
  Cancelled: "Cancelled",
};

let activeTab = "info";
(function () {
  const t = new URLSearchParams(location.search).get("tab");
  if (["info", "addresses", "settings", "orders", "loyalty"].includes(t))
    activeTab = t;
})();
let addressFormMode = null; // null | "add" | <address id string> (editing that address)
let deleteAccountOpen = false;

function isEditingAddress() {
  return typeof addressFormMode === "string" && addressFormMode !== "add";
}

function initials(customer) {
  const name = (customer.firstName || customer.name || "?").trim();
  return (name.charAt(0) || "?").toUpperCase();
}
function avatarLgHTML(customer) {
  if (customer.avatar) {
    return `<img src="${escapeHTML(customer.avatar)}" alt="Profile photo" />`;
  }
  return initials(customer);
}
function avatarSmHTML(customer) {
  if (customer.avatar) {
    return `<img src="${escapeHTML(customer.avatar)}" alt="Profile photo" />`;
  }
  return initials(customer);
}

/* ===================================================
   TOP-LEVEL RENDER
=================================================== */
function renderAccountPage() {
  const root = document.querySelector("[data-account-root]");
  if (!root) return;
  const customer = getCurrentCustomer();

  if (!customer) {
    root.innerHTML = `
      <div class="account-guest">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>
        <h2>You're not logged in</h2>
        <p>Login or create an account to view your profile, saved addresses and order history.</p>
        <button type="button" class="btn btn-primary" data-guest-login>Login</button>
        <button type="button" class="btn btn-secondary" data-guest-signup>Create Account</button>
      </div>`;
    root
      .querySelector("[data-guest-login]")
      .addEventListener("click", () => openAuthModal("login"));
    root
      .querySelector("[data-guest-signup]")
      .addEventListener("click", () => openAuthModal("signup"));
    return;
  }

  root.innerHTML = `
    <div class="account-grid">
      <aside class="account-sidebar">
        <div class="account-sidebar-user">
          <div class="account-sidebar-avatar">${avatarSmHTML(customer)}</div>
          <div style="min-width:0">
            <div class="account-sidebar-name">${escapeHTML(customer.firstName || customer.name || "Customer")} ${escapeHTML(customer.lastName || "")}</div>
            <div class="account-sidebar-email">${escapeHTML(customer.email || customer.phone || "")}</div>
          </div>
        </div>
        <nav class="account-nav">
          <button type="button" data-account-tab="info" class="${activeTab === "info" ? "active" : ""}">
            <span class="account-nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg></span>
            <span class="account-nav-label">Profile</span>
          </button>
          <button type="button" data-account-tab="addresses" class="${activeTab === "addresses" ? "active" : ""}">
            <span class="account-nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 10.4c0 6.4-8.8 11.6-8.8 11.6S3.2 16.8 3.2 10.4a8.8 8.8 0 0 1 17.6 0Z"/><circle cx="12" cy="10.4" r="3"/></svg></span>
            <span class="account-nav-label">Addresses</span>
          </button>
          <button type="button" data-account-tab="settings" class="${activeTab === "settings" ? "active" : ""}">
            <span class="account-nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg></span>
            <span class="account-nav-label">Settings</span>
          </button>
          <button type="button" data-account-tab="orders" class="${activeTab === "orders" ? "active" : ""}">
            <span class="account-nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16l-1.5 12.5a1 1 0 0 1-1 .9H6.5a1 1 0 0 1-1-.9L4 7Z"/><path d="M8 7V5a4 4 0 0 1 8 0v2"/></svg></span>
            <span class="account-nav-label">My Orders</span>
          </button>
          <button type="button" data-account-tab="loyalty" class="${activeTab === "loyalty" ? "active" : ""}">
            <span class="account-nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.9 6.3L21.5 9l-4.8 4.6L18 20l-6-3.4L6 20l1.3-6.4L2.5 9l6.6-.7L12 2Z"/></svg></span>
            <span class="account-nav-label">Loyalty</span>
            ${customer.loyaltyRewardReady ? `<span class="account-nav-badge">1</span>` : ""}
          </button>
        </nav>
        <div class="account-nav-logout">
          <button type="button" data-account-logout>
            <span class="account-nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg></span>
            <span class="account-nav-label">Logout</span>
          </button>
        </div>
      </aside>

      <div>
        <div class="account-panel ${activeTab === "info" ? "active" : ""}" data-account-panel="info">
          ${infoPanelHTML(customer)}
        </div>
        <div class="account-panel ${activeTab === "addresses" ? "active" : ""}" data-account-panel="addresses">
          ${addressesPanelHTML(customer)}
        </div>
        <div class="account-panel ${activeTab === "settings" ? "active" : ""}" data-account-panel="settings">
          ${settingsPanelHTML(customer)}
        </div>
        <div class="account-panel ${activeTab === "orders" ? "active" : ""}" data-account-panel="orders">
          ${ordersPanelHTML(customer)}
        </div>
        <div class="account-panel ${activeTab === "loyalty" ? "active" : ""}" data-account-panel="loyalty">
          ${loyaltyPanelHTML(customer)}
        </div>
      </div>
    </div>`;
  enablePasswordToggles(root);
}

/* ===================================================
   PANEL 1 — PROFILE INFO
=================================================== */
function infoPanelHTML(customer) {
  const joined = customer.createdAt
    ? new Date(customer.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "—";
  return `
    <div class="account-card">
      <h3>Profile Photo</h3>
      <p class="card-sub">Shown on the account icon in the site navigation.</p>
      <div class="account-avatar-row">
        <div class="account-avatar-lg">${avatarLgHTML(customer)}</div>
        <div class="account-avatar-actions">
          <input type="file" accept="image/*" data-avatar-input hidden />
          <button type="button" class="btn btn-secondary" data-avatar-upload-trigger>Upload Photo</button>
          ${customer.avatar ? `<button type="button" class="btn btn-secondary" data-avatar-remove>Remove Photo</button>` : ""}
        </div>
      </div>
    </div>
    <div class="account-card">
      <h3>Profile Information</h3>
      <p class="card-sub">Your account details on file.</p>
      <div class="info-list">
        <div class="info-row"><span class="label">Full Name</span><span class="value">${escapeHTML(customer.firstName || "")} ${escapeHTML(customer.lastName || "")}</span></div>
        <div class="info-row"><span class="label">Email</span><span class="value">${escapeHTML(customer.email || "—")}</span></div>
        <div class="info-row"><span class="label">Phone</span><span class="value">${escapeHTML(customer.phone || "—")}</span></div>
        <div class="info-row"><span class="label">Member Since</span><span class="value">${joined}</span></div>
      </div>
    </div>`;
}

/* ===================================================
   PANEL 2 — ADDRESSES
=================================================== */
function addressCardHTML(a) {
  return `
    <div class="address-card ${a.isDefault ? "is-default" : ""}">
      <div class="address-card-head">
        <span class="address-label-tag">${escapeHTML(a.label)}</span>
        ${a.isDefault ? `<span class="address-default-tag">Default</span>` : ""}
      </div>
      <div class="name-line">${escapeHTML(a.fullName)}</div>
      <div class="phone-line">${escapeHTML(a.phone)}</div>
      <div class="addr-line">${escapeHTML(a.addressLine)}${a.city ? `, ${escapeHTML(a.city)}` : ""} &middot; ${ZONE_LABELS[a.zone] || a.zone}</div>
      <div class="address-card-actions">
        ${!a.isDefault ? `<button type="button" data-default-address="${a.id}">Set as Default</button>` : ""}
        <button type="button" data-edit-address="${a.id}">Edit</button>
        <button type="button" class="danger" data-delete-address="${a.id}">Delete</button>
      </div>
    </div>`;
}

function addressFormHTML(customer) {
  const editing = isEditingAddress()
    ? getCustomerAddresses(customer.id).find(
        (a) => String(a.id) === addressFormMode,
      )
    : null;
  return `
    <form class="address-form ${addressFormMode !== null ? "show" : ""}" data-address-form>
      <div class="field-grid">
        <label class="field">
          <span>Label</span>
          <select name="label" style="font-family:inherit;font-size:14px;padding:13px 15px;border:1.5px solid var(--line);border-radius:var(--radius-sm);">
            <option value="Home" ${editing?.label === "Home" ? "selected" : ""}>Home</option>
            <option value="Office" ${editing?.label === "Office" ? "selected" : ""}>Office</option>
            <option value="Other" ${editing?.label === "Other" ? "selected" : ""}>Other</option>
          </select>
        </label>
        <label class="field">
          <span>Full Name *</span>
          <input type="text" name="fullName" required value="${escapeHTML(editing?.fullName || "")}" placeholder="Recipient's name" autocomplete="name" maxlength="100" />
        </label>
        <label class="field">
          <span>Phone Number *</span>
          <input type="tel" name="phone" required value="${escapeHTML(editing?.phone || "")}" placeholder="01XXXXXXXXX" inputmode="tel" autocomplete="tel" maxlength="20" pattern="[0-9+\-\s]{6,20}" title="Enter a valid phone number, e.g. 01712345678" />
        </label>
        <label class="field">
          <span>Delivery Zone *</span>
          <select name="zone" style="font-family:inherit;font-size:14px;padding:13px 15px;border:1.5px solid var(--line);border-radius:var(--radius-sm);">
            <option value="inside" ${editing?.zone === "inside" || !editing ? "selected" : ""}>Inside Dhaka</option>
            <option value="outside" ${editing?.zone === "outside" ? "selected" : ""}>Outside Dhaka</option>
          </select>
        </label>
        <label class="field">
          <span>City / District *</span>
          <input type="text" name="city" required value="${escapeHTML(editing?.city || "")}" placeholder="e.g. Dhanmondi, Dhaka" autocomplete="address-level2" maxlength="80" />
        </label>
        <label class="field field-full">
          <span>Full Address *</span>
          <textarea name="addressLine" rows="3" required placeholder="House, road, area" maxlength="300">${escapeHTML(editing?.addressLine || "")}</textarea>
        </label>
      </div>
      <label class="checkbox-field">
        <input type="checkbox" name="isDefault" ${editing?.isDefault ? "checked" : ""} />
        Set as default address
      </label>
      <div class="address-form-actions">
        <button type="submit" class="btn btn-primary">${isEditingAddress() ? "Save Changes" : "Save Address"}</button>
        <button type="button" class="btn btn-secondary" data-address-cancel>Cancel</button>
      </div>
    </form>`;
}

function addressesPanelHTML(customer) {
  const addresses = getCustomerAddresses(customer.id);
  return `
    <div class="account-card">
      <h3>Delivery Addresses</h3>
      <p class="card-sub">Save addresses here so you can pick one at checkout instead of typing it every time.</p>
      ${
        addresses.length
          ? `<div class="address-list">${addresses.map(addressCardHTML).join("")}</div>`
          : `<div class="address-empty">You haven't saved any delivery address yet.</div>`
      }
      ${addressFormMode === null ? `<button type="button" class="btn btn-secondary" data-address-add-toggle>+ Add New Address</button>` : ""}
      ${addressFormHTML(customer)}
    </div>`;
}

/* ===================================================
   PANEL 3 — SETTINGS
=================================================== */
function settingsPanelHTML(customer) {
  return `
    <div class="account-card">
      <h3>Edit Profile</h3>
      <p class="card-sub">Update your name, email and phone number.</p>
      <form data-profile-form>
        <div class="field-grid">
          <label class="field"><span>First Name</span><input type="text" name="firstName" value="${escapeHTML(customer.firstName || "")}" autocomplete="given-name" maxlength="50" /></label>
          <label class="field"><span>Last Name</span><input type="text" name="lastName" value="${escapeHTML(customer.lastName || "")}" autocomplete="family-name" maxlength="50" /></label>
          <label class="field"><span>Email</span><input type="email" name="email" value="${escapeHTML(customer.email || "")}" autocomplete="email" maxlength="120" /></label>
          <label class="field"><span>Phone</span><input type="tel" name="phone" value="${escapeHTML(customer.phone || "")}" inputmode="tel" autocomplete="tel" maxlength="20" pattern="[0-9+\-\s]{6,20}" title="Enter a valid phone number, e.g. 01712345678" /></label>
        </div>
        <button type="submit" class="btn btn-primary">Update Profile</button>
      </form>
    </div>

    <div class="account-card">
      <h3>${customer.hasPassword ? "Change Password" : "Set a Password"}</h3>
      <p class="card-sub">${
        customer.hasPassword
          ? "Choose a new password for your account."
          : "You signed in with Google, so you don't have a password yet. Set one to also be able to log in with your email, and to manage your account below."
      }</p>
      <form data-password-form>
        ${customer.hasPassword ? '<label class="field"><span>Current Password *</span><input type="password" name="currentPassword" required autocomplete="current-password" maxlength="128" /></label>' : ""}
        <label class="field"><span>New Password *</span><input type="password" name="newPassword" required minlength="8" autocomplete="new-password" maxlength="128" /></label>
        <label class="field"><span>Confirm New Password *</span><input type="password" name="confirmPassword" required minlength="8" autocomplete="new-password" maxlength="128" /></label>
        <button type="submit" class="btn btn-primary">${customer.hasPassword ? "Change Password" : "Set Password"}</button>
      </form>
    </div>

    <div class="account-card danger-zone">
      <h3>Delete Account</h3>
      <p class="card-sub">This permanently deletes your account. This can't be undone.</p>
      ${
        deleteAccountOpen
          ? `<form data-delete-account-form>
              ${
                customer.hasPassword
                  ? '<label class="field"><span>Enter your password to confirm *</span><input type="password" name="password" required autocomplete="current-password" maxlength="128" /></label>'
                  : "<p class=\"card-sub\">You signed in with Google and haven't set a password, so we'll just ask you to confirm below.</p>"
              }
              <div class="address-form-actions">
                <button type="submit" class="btn btn-primary" style="background:var(--red);box-shadow:none;">Permanently Delete</button>
                <button type="button" class="btn btn-secondary" data-delete-cancel>Cancel</button>
              </div>
            </form>`
          : `<button type="button" class="btn btn-secondary" data-delete-account-toggle>Delete My Account</button>`
      }
    </div>`;
}

/* ===================================================
   PANEL 4 — ORDERS
=================================================== */
function orderStatusBadgeHTML(order) {
  const cls = String(order.status || "Pending").toLowerCase();
  const label = STATUS_LABELS[order.status] || order.status;
  return `<span class="order-status-badge ${cls}">${label}</span>`;
}

function orderCardHTML(order) {
  const itemCount = order.items.reduce((n, i) => n + i.qty, 0);
  const itemsLine = order.items
    .map(
      (i) =>
        `${escapeHTML(i.name)} (Variant ${escapeHTML(i.size)} &times; ${i.qty})`,
    )
    .join(", ");
  const canRequestCancel = order.status === "Pending" && !order.cancelRequested;
  const cancelBtn =
    order.status === "Pending"
      ? `<button type="button" class="account-order-cancel-btn" data-cancel-order="${order.id}" ${order.cancelRequested ? "disabled" : ""}>
          ${order.cancelRequested ? "Cancellation Requested" : "Request Cancellation"}
        </button>`
      : "";
  return `
    <div class="account-order-card">
      <div class="account-order-head">
        <div>
          <div class="account-order-id">Order ${order.displayId || `#${String(order.id).slice(-6).toUpperCase()}`}</div>
          <div class="account-order-date">${new Date(order.date).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</div>
        </div>
        <div>${orderStatusBadgeHTML(order)}${order.cancelRequested && order.status === "Pending" ? `<span class="cancel-requested-tag">Cancellation pending</span>` : ""}</div>
      </div>
      <div class="account-order-meta">${itemCount} item(s) &middot; Delivering to: ${escapeHTML(order.address)}</div>
      <div class="account-order-items">${itemsLine}</div>
      <div class="account-order-foot">
        <span class="account-order-total">${formatBDT(order.total)}</span>
        ${cancelBtn}
      </div>
    </div>`;
}

const PREORDER_STATUS_LABELS = {
  Pending: "Pending",
  Contacted: "Contacted",
  Fulfilled: "Fulfilled",
  Cancelled: "Cancelled",
};
// Reuses the existing pending/approved/done/cancelled badge colours
// (order-status-badge classes) rather than adding new ones.
const PREORDER_STATUS_BADGE_CLASS = {
  Pending: "pending",
  Contacted: "approved",
  Fulfilled: "done",
  Cancelled: "cancelled",
};
function preOrderStatusBadgeHTML(preOrder) {
  const cls = PREORDER_STATUS_BADGE_CLASS[preOrder.status] || "pending";
  const label = PREORDER_STATUS_LABELS[preOrder.status] || preOrder.status;
  return `<span class="order-status-badge ${cls}">${label}</span>`;
}
function preOrderCardHTML(p) {
  return `
    <div class="account-order-card">
      <div class="account-order-head">
        <div>
          <div class="account-order-id">Pre-order ${p.displayId || `#${String(p.id).slice(-6).toUpperCase()}`}</div>
          <div class="account-order-date">${new Date(p.date).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</div>
        </div>
        <div>${preOrderStatusBadgeHTML(p)}</div>
      </div>
      <div class="account-order-meta">${p.qty} item(s)${p.address ? ` &middot; Delivering to: ${escapeHTML(p.address)}` : ""}</div>
      <div class="account-order-items">${escapeHTML(p.productName)}${p.size ? ` (Variant ${escapeHTML(String(p.size))} &times; ${p.qty})` : ` (Qty ${p.qty})`}</div>
      <div class="account-order-foot">
        <span class="account-order-total">${formatBDT(p.price * p.qty)}</span>
      </div>
    </div>`;
}

function ordersPanelHTML(customer) {
  const orders = getCustomerOrders(customer.id);
  const preOrders = getCustomerPreOrders(customer.id);
  return `
    <div class="account-card">
      <h3>Order History</h3>
      <p class="card-sub">Every order placed while logged in, with live status.</p>
      ${
        orders.length
          ? `<div class="account-order-list">${orders.map(orderCardHTML).join("")}</div>`
          : `<div class="account-orders-empty">You haven't placed any orders yet.<br/><a href="/Products/products.html" class="btn btn-primary" style="margin-top:16px">Browse Collection</a></div>`
      }
    </div>

    <div class="account-card">
      <h3>Pre-order History</h3>
      <p class="card-sub">Stock-out items you've requested to be notified about.</p>
      ${
        preOrders.length
          ? `<div class="account-order-list">${preOrders.map(preOrderCardHTML).join("")}</div>`
          : `<div class="account-orders-empty">You haven't requested any pre-orders yet.</div>`
      }
    </div>`;
}

/* ===================================================
   PANEL 5 — LOYALTY (buy 5 items, 6th at 70% off)
=================================================== */
function loyaltyPanelHTML(customer) {
  const TOTAL = 5;
  const stamps = Math.min(customer.loyaltyStamps || 0, TOTAL);
  const ready = !!customer.loyaltyRewardReady;
  const filled = ready ? TOTAL : stamps;
  const left = TOTAL - filled;
  const percent = Math.round((filled / TOTAL) * 100);
  // the connecting line runs from the first stamp towards the reward badge
  const lineFill = ready ? 100 : (Math.max(0, filled - 1) / TOTAL) * 100;
  const RING = 2 * Math.PI * 52;

  const svg = (path, sw = 1.9) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  const checkIcon = svg('<path d="M20 6 9 17l-5-5"/>', 2.8);
  const giftIcon = svg(
    '<rect x="3" y="8" width="18" height="13" rx="1.5"/><path d="M12 8v13M3 12.5h18"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  );
  const starIcon = svg(
    '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/>',
  );
  const boxIcon = svg(
    '<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  );
  const truckIcon = svg(
    '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
  );
  const tagIcon = svg(
    '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
  );

  const stampsHTML = Array.from({ length: TOTAL })
    .map((_, i) => {
      const done = i < filled;
      const isNext = !ready && i === filled;
      return `
        <div class="loyalty-step ${done ? "is-done" : ""} ${isNext ? "is-next" : ""}">
          <div class="loyalty-stamp">${done ? checkIcon : `<span>${i + 1}</span>`}</div>
          <small>${done ? "Collected" : isNext ? "Next up" : `Item ${i + 1}`}</small>
        </div>`;
    })
    .join("");

  return `
    <div class="loyalty-wrap">
      <section class="loyalty-hero ${ready ? "is-ready" : ""}">
        <div class="loyalty-hero-copy">
          <span class="loyalty-eyebrow">${starIcon} QORVIAN Loyalty</span>
          <h3>Buy 5, get the 6th<br /><em>at 70% off</em></h3>
          <p>Every item delivered fills a stamp. Fill all 5 and your next item unlocks a 70% discount at checkout — then the card starts filling again.</p>
          <div class="loyalty-chips">
            <span class="loyalty-chip">${filled} / ${TOTAL} stamps</span>
            <span class="loyalty-chip ${ready ? "is-hot" : ""}">${
              ready
                ? "Reward ready to use"
                : `${left} more ${left === 1 ? "item" : "items"} to go`
            }</span>
          </div>
        </div>
        <div class="loyalty-ring" role="img" aria-label="${filled} of ${TOTAL} stamps collected">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle class="ring-bg" cx="60" cy="60" r="52" />
            <circle class="ring-fg" cx="60" cy="60" r="52"
              stroke-dasharray="${RING.toFixed(1)}"
              stroke-dashoffset="${(RING * (1 - percent / 100)).toFixed(1)}" />
          </svg>
          <div class="loyalty-ring-center">
            <strong>${filled}</strong>
            <span>of ${TOTAL}</span>
          </div>
        </div>
      </section>

      ${
        ready
          ? `<div class="loyalty-reward-banner">
              <span class="loyalty-reward-icon">${giftIcon}</span>
              <div>
                <strong>Reward unlocked!</strong>
                <span>Your next item is 70% off — check the box for it at checkout.</span>
              </div>
            </div>`
          : ""
      }

      <section class="account-card loyalty-card">
        <div class="loyalty-card-title">
          <h4>Your stamp card</h4>
          <span>${percent}% complete</span>
        </div>
        <div class="loyalty-track">
          <div class="loyalty-line"><i style="width:${lineFill}%"></i></div>
          ${stampsHTML}
          <div class="loyalty-step loyalty-step-reward ${ready ? "is-done is-ready" : ""}">
            <div class="loyalty-stamp">${giftIcon}<b>70%</b></div>
            <small>${ready ? "Unlocked" : "Your reward"}</small>
          </div>
        </div>
      </section>

      <section class="loyalty-how">
        <div class="loyalty-how-item">
          <span class="loyalty-how-icon">${boxIcon}</span>
          <div><strong>1. Order your gadgets</strong><p>Shop as usual — no codes or sign-ups needed.</p></div>
        </div>
        <div class="loyalty-how-item">
          <span class="loyalty-how-icon">${truckIcon}</span>
          <div><strong>2. Collect a stamp</strong><p>Every item delivered fills one stamp on your card.</p></div>
        </div>
        <div class="loyalty-how-item">
          <span class="loyalty-how-icon">${tagIcon}</span>
          <div><strong>3. Unlock 70% off</strong><p>With 5 stamps, your next item is 70% off at checkout.</p></div>
        </div>
      </section>
    </div>`;
}

/* ===================================================
   EVENTS (delegated on the root, bound once)
=================================================== */
function bindAccountEvents() {
  const root = document.querySelector("[data-account-root]");
  if (!root) return;

  root.addEventListener("click", async (e) => {
    const customer = getCurrentCustomer();

    /* ---- sidebar tabs ---- */
    const tabBtn = e.target.closest("[data-account-tab]");
    if (tabBtn) {
      activeTab = tabBtn.dataset.accountTab;
      addressFormMode = null;
      deleteAccountOpen = false;
      renderAccountPage();
      return;
    }

    /* ---- logout ---- */
    const logoutBtn = e.target.closest("[data-account-logout]");
    if (logoutBtn) {
      playLogoutGoodbye();
      return;
    }

    if (!customer) return;

    /* ---- avatar ---- */
    if (e.target.closest("[data-avatar-upload-trigger]")) {
      root.querySelector("[data-avatar-input]").click();
      return;
    }
    if (e.target.closest("[data-avatar-remove]")) {
      await updateCustomerAvatar(customer.id, "");
      showToast("Profile photo removed");
      refreshAccountUI();
      renderAccountPage();
      return;
    }

    /* ---- addresses ---- */
    if (e.target.closest("[data-address-add-toggle]")) {
      addressFormMode = "add";
      renderAccountPage();
      root
        .querySelector("[data-address-form]")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (e.target.closest("[data-address-cancel]")) {
      addressFormMode = null;
      renderAccountPage();
      return;
    }
    const editBtn = e.target.closest("[data-edit-address]");
    if (editBtn) {
      addressFormMode = editBtn.dataset.editAddress;
      renderAccountPage();
      root
        .querySelector("[data-address-form]")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const defaultBtn = e.target.closest("[data-default-address]");
    if (defaultBtn) {
      try {
        await setDefaultCustomerAddress(
          customer.id,
          defaultBtn.dataset.defaultAddress,
        );
      } catch (err) {
        showToast(err.message || "Couldn't update default address");
        return;
      }
      showToast("Default address updated");
      renderAccountPage();
      return;
    }
    const deleteBtn = e.target.closest("[data-delete-address]");
    if (deleteBtn) {
      if (!(await confirmDialog("Delete this address?"))) return;
      try {
        await deleteCustomerAddress(
          customer.id,
          deleteBtn.dataset.deleteAddress,
        );
      } catch (err) {
        showToast(err.message || "Couldn't delete that address");
        return;
      }
      showToast("Address deleted");
      renderAccountPage();
      return;
    }

    /* ---- delete account toggle ---- */
    if (e.target.closest("[data-delete-account-toggle]")) {
      deleteAccountOpen = true;
      renderAccountPage();
      return;
    }
    if (e.target.closest("[data-delete-cancel]")) {
      deleteAccountOpen = false;
      renderAccountPage();
      return;
    }

    /* ---- cancel order request ---- */
    const cancelOrderBtn = e.target.closest("[data-cancel-order]");
    if (cancelOrderBtn && !cancelOrderBtn.disabled) {
      if (
        !(await confirmDialog("Request cancellation for this order?", {
          danger: false,
          confirmText: "Yes, request",
        }))
      )
        return;
      const result = await requestOrderCancellation(
        cancelOrderBtn.dataset.cancelOrder,
        customer.id,
      );
      if (result.error) {
        showToast(result.error);
        return;
      }
      showToast("Cancellation requested — we'll review it shortly");
      renderAccountPage();
      return;
    }
  });

  root.addEventListener("change", async (e) => {
    const customer = getCurrentCustomer();
    if (!customer) return;

    /* ---- avatar file picked ---- */
    if (e.target.matches("[data-avatar-input]")) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        showToast("Please choose an image file");
        return;
      }
      if (file.size > 30 * 1024 * 1024) {
        showToast("Image is too large — please choose one under 30MB");
        return;
      }
      try {
        const url = await uploadImage(file, "avatars");
        await updateCustomerAvatar(customer.id, url);
        showToast("Profile photo updated");
        refreshAccountUI();
        renderAccountPage();
      } catch (err) {
        showToast(err.message || "Couldn't upload that photo");
      }
    }
  });

  root.addEventListener("submit", async (e) => {
    const customer = getCurrentCustomer();
    if (!customer) return;

    /* ---- add/edit address ---- */
    if (e.target.matches("[data-address-form]")) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        label: fd.get("label"),
        fullName: fd.get("fullName").trim(),
        phone: fd.get("phone").trim(),
        zone: fd.get("zone"),
        city: fd.get("city").trim(),
        addressLine: fd.get("addressLine").trim(),
        isDefault: fd.get("isDefault") === "on",
      };
      if (
        !payload.fullName ||
        !payload.phone ||
        !payload.city ||
        !payload.addressLine
      ) {
        showToast("Please fill in all required fields");
        return;
      }
      try {
        if (isEditingAddress()) {
          await updateCustomerAddress(customer.id, addressFormMode, payload);
          showToast("Address updated");
        } else {
          await addCustomerAddress(customer.id, payload);
          showToast("Address saved");
        }
      } catch (err) {
        showToast(err.message || "Couldn't save that address");
        return;
      }
      addressFormMode = null;
      renderAccountPage();
      return;
    }

    /* ---- edit profile info ---- */
    if (e.target.matches("[data-profile-form]")) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const result = await updateCustomerProfile(customer.id, {
        firstName: fd.get("firstName").trim(),
        lastName: fd.get("lastName").trim(),
        email: fd.get("email").trim(),
        phone: fd.get("phone").trim(),
      });
      if (result.error) {
        showToast(result.error);
        return;
      }
      showToast("Profile updated");
      refreshAccountUI();
      renderAccountPage();
      return;
    }

    /* ---- change password ---- */
    if (e.target.matches("[data-password-form]")) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const currentPassword = fd.get("currentPassword");
      const newPassword = fd.get("newPassword");
      const confirmPassword = fd.get("confirmPassword");
      if (newPassword !== confirmPassword) {
        showToast("New passwords do not match");
        return;
      }
      const result = await changeCustomerPassword(
        customer.id,
        currentPassword,
        newPassword,
      );
      if (result.error) {
        showToast(result.error);
        return;
      }
      showToast("Password updated — please log in again");
      e.target.reset();
      // A password change signs out every old session (including this one).
      setTimeout(() => {
        customerLogout();
        window.location.href = "/";
      }, 1400);
      return;
    }

    /* ---- delete account ---- */
    if (e.target.matches("[data-delete-account-form]")) {
      e.preventDefault();
      // Guard against double-submits (e.g. an impatient extra click while
      // the request is in flight) sending two conflicting DELETE requests.
      const submitBtn = e.target.querySelector('button[type="submit"]');
      if (submitBtn?.disabled) return;
      if (submitBtn) submitBtn.disabled = true;
      const fd = new FormData(e.target);
      const result = await deleteCustomerAccount(
        customer.id,
        fd.get("password"),
      );
      if (submitBtn) submitBtn.disabled = false;
      if (result.error) {
        showToast(result.error);
        return;
      }
      showToast("Account deleted");
      refreshAccountUI();
      setTimeout(() => {
        window.location.href = "/index.html";
      }, 800);
      return;
    }
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  await KIVIX_READY;
  initNavToggle();
  bindAccountEvents();
  try {
    await Promise.all([refreshCustomerOrders(), refreshCustomerPreOrders()]);
  } catch (e) {
    /* non-fatal — the Orders tab will just show empty */
  }
  renderAccountPage();
});

// re-render whenever auth.js reports the logged-in customer changed
// (login / signup / logout from anywhere on this page, e.g. the guest
// prompt's Login button, or another tab's session ending)
document.addEventListener("kivix:account-changed", async () => {
  try {
    await Promise.all([refreshCustomerOrders(), refreshCustomerPreOrders()]);
  } catch (e) {
    /* non-fatal */
  }
  renderAccountPage();
});

/* Full-screen goodbye: a waving hand + "Bye, <name>!" with a thin
   progress bar, then the customer is really logged out and sent Home. */
let qvLoggingOut = false;
function playLogoutGoodbye() {
  if (qvLoggingOut) return;
  qvLoggingOut = true;

  const c =
    (typeof getCurrentCustomer === "function" && getCurrentCustomer()) || {};
  const first = (c.firstName || c.name || "").trim().split(" ")[0];
  const logo = document.querySelector(".site-header .logo img");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = reduce ? 600 : 2300;

  const ov = document.createElement("div");
  ov.className = "qv-bye";
  ov.setAttribute("role", "status");
  ov.setAttribute("aria-live", "polite");
  ov.style.setProperty("--bye-ms", wait - 300 + "ms");
  ov.innerHTML = `
    <div class="qv-bye-card">
      ${logo ? `<img class="qv-bye-logo" src="${logo.getAttribute("src")}" alt="QORVIAN" />` : ""}
      <div class="qv-bye-check" aria-hidden="true">
        <svg viewBox="0 0 112 112" fill="none">
          <circle class="qv-bye-c-ring" cx="56" cy="56" r="52" stroke="#ff523b" stroke-width="3" />
          <circle class="qv-bye-c-fill" cx="56" cy="56" r="42" fill="#ff523b" />
          <path class="qv-bye-c-tick" d="M37 57l13 13 25-27" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
      <h2>Bye${first ? ", " + escapeHTML(first) : ""}!</h2>
      <p>Thanks for shopping with Qorvian. See you soon.</p>
      <div class="qv-bye-bar"><i></i></div>
    </div>`;
  document.body.appendChild(ov);
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => ov.classList.add("show"));

  setTimeout(() => {
    customerLogout();
    showToast("Logged out");
    refreshAccountUI();
    window.location.href = "/index.html";
  }, wait);
}
