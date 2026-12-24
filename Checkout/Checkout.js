/* ===================================================
   QORVIAN — CHECKOUT PAGE ONLY
   Independent from script.js / products.js / Product details.js.
   Requires: data.js (CART, PRODUCTS, formatBDT, getCartTotal,
             updateCartQty, removeFromCart, getCartCount,
             clearCart, addOrder, WISHLIST helpers)
=================================================== */

const DELIVERY_ZONES = {
  inside: { label: "Inside Dhaka", sub: "Delivery within 1-2 days", fee: 80 },
  outside: {
    label: "Outside Dhaka",
    sub: "Delivery within 3-5 days",
    fee: 140,
  },
};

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

/* ===================================================
   Checkout page rendering
=================================================== */
let selectedZone = null;
let appliedCoupon = null; // { coupon, discount } once a valid code is applied
let useLoyaltyReward = false; // whether the shopper checked "use my reward"

async function renderCheckout() {
  const root = document.querySelector("[data-checkout-root]");

  if (!CART.length) {
    root.innerHTML = `
      <div class="checkout-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1.4"/><circle cx="18" cy="21" r="1.4"/><path d="M2 3h2l2.6 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L21 7H6"/></svg>
        <h2>Your cart is empty</h2>
        <p class="small" style="margin-top:8px">Add a few gadgets before checking out.</p>
        <a href="/Products/products.html" class="btn btn-primary" style="margin-top:20px">Browse Collection</a>
      </div>`;
    return;
  }

  const customer =
    typeof getCurrentCustomer === "function" ? getCurrentCustomer() : null;
  const savedAddresses =
    customer && typeof getCustomerAddresses === "function"
      ? getCustomerAddresses(customer.id)
      : [];
  const defaultAddress = savedAddresses.find((a) => a.isDefault) || null;

  root.innerHTML = `
    <div class="checkout-grid">
      <div>
        <div class="checkout-card">
          <h3>Contact Information</h3>
          <form data-checkout-form>
            <div class="field-grid">
              <label class="field field-full">
                <span>Full Name *</span>
                <input type="text" name="name" required placeholder="Enter your full name" value="${customer ? (customer.firstName ? `${escapeHTML(customer.firstName)} ${escapeHTML(customer.lastName || "")}`.trim() : customer.name || "") : ""}" autocomplete="name" maxlength="100">
              </label>
              <label class="field">
                <span>Phone Number *</span>
                <input type="tel" name="phone" required placeholder="e.g. 01712345678" value="${escapeHTML(customer?.phone || "")}" inputmode="tel" autocomplete="tel" maxlength="20" pattern="[0-9+\-\s]{6,20}" title="Enter a valid phone number, e.g. 01712345678">
              </label>
              <label class="field">
                <span>Email (optional)</span>
                <input type="email" name="email" placeholder="your.email@example.com" value="${escapeHTML(customer?.email || "")}" autocomplete="email" maxlength="120">
              </label>
            </div>
          </form>
        </div>

        <div class="checkout-card">
          <h3>Shipping Address</h3>
          ${
            savedAddresses.length
              ? `
          <div class="zone-options saved-address-list" data-saved-address-list style="margin-bottom:16px">
            ${savedAddresses
              .map(
                (a) => `
              <label class="zone-option">
                <input type="radio" name="savedAddress" value="${a.id}" data-saved-address-radio ${a.isDefault ? "checked" : ""}>
                <div class="zone-option-info">
                  <div class="name">${escapeHTML(a.label)} — ${escapeHTML(a.fullName)}</div>
                  <div class="sub">${escapeHTML(a.addressLine)}${a.city ? `, ${escapeHTML(a.city)}` : ""} (${DELIVERY_ZONES[a.zone]?.label || a.zone})</div>
                </div>
              </label>`,
              )
              .join("")}
            <label class="zone-option">
              <input type="radio" name="savedAddress" value="new" data-saved-address-radio ${defaultAddress ? "" : "checked"}>
              <div class="zone-option-info"><div class="name">Enter a new address</div></div>
            </label>
          </div>`
              : ""
          }
          <div class="zone-options" data-zone-options>
            ${Object.entries(DELIVERY_ZONES)
              .map(
                ([key, z]) => `
              <label class="zone-option">
                <input type="radio" name="zone" value="${key}" data-zone-radio ${defaultAddress?.zone === key ? "checked" : ""}>
                <div class="zone-option-info">
                  <div class="name">${escapeHTML(z.label)}</div>
                  <div class="sub">${z.sub}</div>
                </div>
                <div class="zone-option-fee">${formatBDT(z.fee)}</div>
              </label>
            `,
              )
              .join("")}
          </div>
          <label class="field field-full" style="margin-top:16px">
            <span>Full Address *</span>
            <textarea name="address" form="checkout-form-el" rows="3" required placeholder="House, road, area" data-address-field maxlength="300">${escapeHTML(defaultAddress?.addressLine || "")}</textarea>
          </label>
          <label class="field field-full" style="margin-top:16px">
            <span>City / District *</span>
            <input type="text" name="city" form="checkout-form-el" required placeholder="e.g. Dhanmondi, Dhaka" value="${escapeHTML(defaultAddress?.city || "")}" data-city-field autocomplete="address-level2" maxlength="80">
          </label>
          ${
            customer
              ? `<label class="checkbox-field" style="margin-top:14px">
                  <input type="checkbox" data-save-address-checkbox />
                  Save this address to my profile for next time
                </label>`
              : ""
          }
        </div>

        ${
          customer?.loyaltyRewardReady
            ? `
        <div class="checkout-card loyalty-reward-card">
          <h3>🎉 Loyalty Reward Unlocked</h3>
          <p class="small" style="margin-bottom:14px">You've bought 5 items — your cheapest item in this order gets <strong>70% off</strong>.</p>
          <label class="checkbox-field">
            <input type="checkbox" data-use-loyalty-checkbox />
            Use my 70% off reward on this order
          </label>
        </div>`
            : ""
        }

        <div class="checkout-card">
          <h3>Payment Method</h3>
          <div class="payment-option">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/></svg>
            <div>
              <div class="name">Cash on Delivery</div>
              <div class="sub">Pay when you receive your order</div>
            </div>
            <div class="payment-check">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
            </div>
          </div>
        </div>

        <div class="checkout-card">
          <h3>Order Notes (Optional)</h3>
          <label class="field">
            <span>Special Instructions</span>
            <textarea name="notes" form="checkout-form-el" rows="3" placeholder="Any special instructions for your order..." data-notes-field maxlength="500"></textarea>
          </label>
        </div>
      </div>

      <div class="checkout-card summary-card">
        <h3>Order Summary</h3>
        <div class="summary-items">
          ${CART.map(
            (item) => `
            <div class="summary-item">
              <div class="summary-item-thumb">${productThumbHTML(item)}</div>
              <div>
                <div class="summary-item-name">${escapeHTML(item.name)}</div>
                <div class="summary-item-meta">Variant ${escapeHTML(item.size)} · x${item.qty}</div>
              </div>
              <div class="summary-item-price">${formatBDT(item.price * item.qty)}</div>
            </div>
          `,
          ).join("")}
        </div>
        <div class="coupon-row">
          <input
            type="text"
            placeholder="Coupon code"
            data-coupon-input
            value="${appliedCoupon ? appliedCoupon.coupon.code : ""}"
            ${appliedCoupon ? "disabled" : ""}
          />
          <button type="button" class="btn ${appliedCoupon ? "btn-secondary" : "btn-primary"}" data-coupon-btn>
            ${appliedCoupon ? "Remove" : "Apply"}
          </button>
        </div>
        <div class="coupon-message" data-coupon-message></div>
        <div class="summary-row"><span>Subtotal (${getCartCount()} items)</span><span data-summary-subtotal>${formatBDT(getCartTotal())}</span></div>
        <div class="summary-row discount" data-summary-discount-row style="display:none"><span>Discount</span><span data-summary-discount>-৳0</span></div>
        <div class="summary-row discount" data-summary-loyalty-row style="display:none"><span>Loyalty Reward</span><span data-summary-loyalty>-৳0</span></div>
        <div class="summary-row"><span>Shipping</span><span data-summary-shipping>Select a zone</span></div>
        <div class="summary-row total"><span>Total</span><span data-summary-total>${formatBDT(getCartTotal())}</span></div>
        <button type="submit" form="checkout-form-el" class="btn btn-primary btn-block" style="margin-top:16px" data-place-order>Place Order</button>
      </div>
    </div>`;

  // give the form an id so the summary's submit button (outside the form
  // element visually) can still submit it via the `form` attribute
  root.querySelector("[data-checkout-form]").id = "checkout-form-el";

  // a saved default address is pre-checked in the markup above, so line
  // up the JS-side selectedZone (and the totals) with what's shown
  selectedZone = defaultAddress ? defaultAddress.zone : null;
  useLoyaltyReward = false;
  await updateSummaryTotals();

  bindCheckoutEvents(customer, savedAddresses);
}

async function applySavedAddressToFields(address) {
  const form = document.querySelector("[data-checkout-form]");
  const addressField = document.querySelector("[data-address-field]");
  const cityField = document.querySelector("[data-city-field]");
  if (!form || !addressField) return;

  if (address) {
    form.querySelector('[name="name"]').value = address.fullName;
    form.querySelector('[name="phone"]').value = address.phone;
    addressField.value = address.addressLine;
    if (cityField) cityField.value = address.city || "";
    const zoneRadio = document.querySelector(
      `[data-zone-radio][value="${escapeHTML(address.zone)}"]`,
    );
    if (zoneRadio) {
      zoneRadio.checked = true;
      selectedZone = address.zone;
    }
  } else {
    addressField.value = "";
    if (cityField) cityField.value = "";
  }
  await updateSummaryTotals();
}

function bindCheckoutEvents(customer, savedAddresses) {
  bindCouponEvents();

  const loyaltyCheckbox = document.querySelector("[data-use-loyalty-checkbox]");
  if (loyaltyCheckbox) {
    loyaltyCheckbox.addEventListener("change", async () => {
      useLoyaltyReward = loyaltyCheckbox.checked;
      await updateSummaryTotals();
    });
  }

  document.querySelectorAll("[data-zone-radio]").forEach((radio) => {
    radio.addEventListener("change", async () => {
      selectedZone = radio.value;
      await updateSummaryTotals();
    });
  });

  document.querySelectorAll("[data-saved-address-radio]").forEach((radio) => {
    radio.addEventListener("change", async () => {
      if (radio.value === "new") {
        await applySavedAddressToFields(null);
        return;
      }
      const address = savedAddresses.find((a) => String(a.id) === radio.value);
      await applySavedAddressToFields(address);
    });
  });

  document
    .querySelector("[data-checkout-form]")
    .addEventListener("submit", async (e) => {
      e.preventDefault();

      // Guard against double submission — a double-click (or a slow
      // network) firing this handler twice before the first request
      // finishes used to create two identical orders.
      const placeOrderBtn = document.querySelector("[data-place-order]");
      if (placeOrderBtn && placeOrderBtn.disabled) return;
      if (placeOrderBtn) {
        placeOrderBtn.disabled = true;
        qoPlacing(placeOrderBtn, e);
      }

      if (!selectedZone) {
        showToast("Please choose a delivery zone");
        if (placeOrderBtn) {
          placeOrderBtn.disabled = false;
          qoReset(placeOrderBtn);
        }
        return;
      }

      const form = e.target;
      const fd = new FormData(form);
      const name = fd.get("name").trim();
      const phone = fd.get("phone").trim();
      const address = document
        .querySelector("[data-address-field]")
        .value.trim();
      const city = document.querySelector("[data-city-field]").value.trim();
      const notes = document.querySelector("[data-notes-field]").value.trim();

      if (!name || !phone || !address || !city) {
        showToast("Please fill in all required fields");
        if (placeOrderBtn) {
          placeOrderBtn.disabled = false;
          qoReset(placeOrderBtn);
        }
        return;
      }

      const zone = DELIVERY_ZONES[selectedZone];
      const subtotal = getCartTotal();
      const discount = appliedCoupon ? appliedCoupon.discount : 0;
      const loyaltyDiscount = useLoyaltyReward
        ? Math.round((Math.min(...CART.map((i) => i.price)) * 70) / 100)
        : 0;
      const order = {
        customerName: name,
        phone: phone,
        email: fd.get("email") ? fd.get("email").trim() : "",
        address: `${address}, ${city} (${escapeHTML(zone.label)})`,
        notes: notes,
        items: CART.map((i) => ({
          productId: i.productId,
          size: i.size,
          qty: i.qty,
        })),
        // Note: price/shippingFee/total below are for the order summary
        // display only — the backend always recalculates the real total
        // from each product's current database price and the chosen
        // zone, so nothing sent here can change what's actually charged.
        zone: selectedZone,
        shippingFee: zone.fee,
        couponCode: appliedCoupon ? appliedCoupon.coupon.code : "",
        discount: discount,
        useLoyaltyReward: useLoyaltyReward,
        total: subtotal - discount - loyaltyDiscount + zone.fee,
      };

      // delivery-van animation plays while the order is being saved
      const scene = qoDelivery();

      // logged-in customers can opt to save whatever's in the address
      // fields to their profile for next time
      const saveAddressBox = document.querySelector(
        "[data-save-address-checkbox]",
      );
      if (customer && saveAddressBox && saveAddressBox.checked) {
        try {
          await addCustomerAddress(customer.id, {
            label: "Home",
            fullName: name,
            phone: phone,
            zone: selectedZone,
            city: city,
            addressLine: address,
          });
        } catch (err) {
          /* non-fatal — still place the order even if saving the
             address for next time fails */
        }
      }

      let saved;
      try {
        saved = await addOrder(order);
      } catch (err) {
        scene.abort();
        showToast(
          err.message || "Couldn't place your order — please try again",
        );
        if (placeOrderBtn) {
          placeOrderBtn.disabled = false;
          qoReset(placeOrderBtn);
        }
        return;
      }
      appliedCoupon = null;
      if (useLoyaltyReward && customer) {
        customer.loyaltyRewardReady = false;
      }
      useLoyaltyReward = false;
      const receiptLines = CART.map((i) => ({ ...i }));
      clearCart();
      document.querySelectorAll("[data-cart-count]").forEach((el) => {
        el.textContent = "0";
      });
      await scene.finish(saved);
      await qoReceipt(saved, order, receiptLines);
      renderSuccess(saved);
    });
}

async function updateSummaryTotals() {
  const zone = selectedZone ? DELIVERY_ZONES[selectedZone] : null;
  const subtotal = getCartTotal();
  const shippingEl = document.querySelector("[data-summary-shipping]");
  const totalEl = document.querySelector("[data-summary-total]");
  const discountRow = document.querySelector("[data-summary-discount-row]");
  const discountEl = document.querySelector("[data-summary-discount]");
  const loyaltyRow = document.querySelector("[data-summary-loyalty-row]");
  const loyaltyEl = document.querySelector("[data-summary-loyalty]");
  if (!shippingEl || !totalEl) return;

  shippingEl.textContent = zone ? formatBDT(zone.fee) : "Select a zone";

  let discount = 0;
  if (appliedCoupon) {
    // re-check against the current subtotal in case the cart changed
    // since the coupon was applied (e.g. dropped below its minimum order)
    const check = await validateCoupon(appliedCoupon.coupon.code, subtotal);
    if (check.ok) {
      discount = check.discount;
      appliedCoupon = { coupon: check.coupon, discount };
      if (discountRow) {
        discountRow.style.display = "";
        discountRow.querySelector("span:first-child").textContent =
          `Discount (${check.coupon.code})`;
      }
      if (discountEl) discountEl.textContent = `-${formatBDT(discount)}`;
    } else {
      appliedCoupon = null;
      if (discountRow) discountRow.style.display = "none";
      syncCouponRowUI();
      showToast(check.message);
    }
  } else if (discountRow) {
    discountRow.style.display = "none";
  }

  let loyaltyDiscount = 0;
  if (useLoyaltyReward && CART.length) {
    const cheapestUnitPrice = Math.min(...CART.map((i) => i.price));
    loyaltyDiscount = Math.round((cheapestUnitPrice * 70) / 100);
    if (loyaltyRow) loyaltyRow.style.display = "";
    if (loyaltyEl) loyaltyEl.textContent = `-${formatBDT(loyaltyDiscount)}`;
  } else if (loyaltyRow) {
    loyaltyRow.style.display = "none";
  }

  totalEl.textContent = formatBDT(
    subtotal - discount - loyaltyDiscount + (zone ? zone.fee : 0),
  );
}

/* keeps the coupon input/button in sync with `appliedCoupon` without
   tearing down and rebuilding the rest of the checkout form (which
   would wipe out whatever the shopper has typed so far) */
function syncCouponRowUI() {
  const input = document.querySelector("[data-coupon-input]");
  const btn = document.querySelector("[data-coupon-btn]");
  if (!input || !btn) return;
  if (appliedCoupon) {
    input.value = appliedCoupon.coupon.code;
    input.disabled = true;
    btn.textContent = "Remove";
    btn.classList.remove("btn-primary");
    btn.classList.add("btn-secondary");
  } else {
    input.disabled = false;
    btn.textContent = "Apply";
    btn.classList.remove("btn-secondary");
    btn.classList.add("btn-primary");
  }
}

function bindCouponEvents() {
  const btn = document.querySelector("[data-coupon-btn]");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    const input = document.querySelector("[data-coupon-input]");
    const msgEl = document.querySelector("[data-coupon-message]");
    msgEl.textContent = "";
    msgEl.className = "coupon-message";

    if (appliedCoupon) {
      appliedCoupon = null;
      input.value = "";
      syncCouponRowUI();
      await updateSummaryTotals();
      return;
    }

    const code = input.value.trim();
    if (!code) {
      msgEl.textContent = "Enter a coupon code";
      msgEl.className = "coupon-message error";
      return;
    }
    const result = await validateCoupon(code, getCartTotal());
    if (!result.ok) {
      msgEl.textContent = result.message;
      msgEl.className = "coupon-message error";
      return;
    }
    appliedCoupon = { coupon: result.coupon, discount: result.discount };
    msgEl.textContent = `"${result.coupon.code}" applied — you saved ${formatBDT(result.discount)}!`;
    msgEl.className = "coupon-message success";
    syncCouponRowUI();
    await updateSummaryTotals();
  });

  document
    .querySelector("[data-coupon-input]")
    .addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        btn.click();
      }
    });
}

function renderSuccess(order) {
  const detailsStep = document.querySelector("[data-step-details]");
  const confirmedStep = document.querySelector("[data-step-confirmed]");
  if (detailsStep) {
    detailsStep.classList.remove("active");
    detailsStep.classList.add("done");
    detailsStep.querySelector(".step-dot").innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  }
  if (confirmedStep) confirmedStep.classList.add("active");

  const root = document.querySelector("[data-checkout-root]");
  root.innerHTML = `
    <div class="checkout-success qo-success">
      <div class="icon-circle">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
      </div>
      <h2>Order Placed!</h2>
      <p>Thanks, ${escapeHTML(order.customerName)} — your order <strong>${escapeHTML(order.displayId || `#${String(order.id).slice(-6).toUpperCase()}`)}</strong> is confirmed. We'll call ${escapeHTML(order.phone)} to confirm delivery.</p>
      ${order.discount ? `<p class="small" style="color:#15803d;margin-top:-8px">Coupon <strong>${escapeHTML(order.couponCode)}</strong> saved you ${formatBDT(order.discount)}!</p>` : ""}
      <a href="/Products/products.html" class="btn btn-primary">Continue Shopping</a>
    </div>`;
  qoCelebrate(root);
}

/* cart.js calls this after any cart change made from the shared cart
   drawer (qty +/-, remove, or "Add to Cart" from the wishlist drawer)
   so the checkout summary stays in sync. */
function onCartChange() {
  renderCheckout();
}

document.addEventListener("DOMContentLoaded", async () => {
  await KIVIX_READY;
  initNavToggle();
  await renderCheckout();
});

// if the shopper logs in/out from the nav while sitting on this page,
// re-render so contact info + saved addresses reflect the new session
document.addEventListener("kivix:account-changed", renderCheckout);

/* ===================================================
   PLACE ORDER ANIMATIONS
   1. click      -> ripple + button becomes a "Placing order" loader
                    (spinner + travelling shine)
   2. order saved-> button flashes green, tick draws itself, confetti
                    bursts out of the button
   3. success    -> circle pops with a ring, tick draws, text slides up
                    one by one, confetti rains from both sides
   Respects prefers-reduced-motion.
=================================================== */
(function () {
  const css = `
  [data-place-order]{position:relative;overflow:hidden;isolation:isolate}
  [data-place-order]:not(:disabled):not(.qo-busy):not(.qo-done){animation:qoGlow 2.8s ease-out infinite}
  [data-place-order]:not(:disabled):not(.qo-busy):not(.qo-done)::after{content:"";position:absolute;top:0;bottom:0;left:-70%;width:40%;z-index:0;pointer-events:none;
    background:linear-gradient(105deg,transparent,rgba(255,255,255,.5),transparent);transform:skewX(-20deg);animation:qoIdleShine 4.2s ease-in-out infinite}
  [data-place-order]:hover{animation:none !important}
  @keyframes qoGlow{0%{box-shadow:0 0 0 0 rgba(255,82,59,.5)}70%,100%{box-shadow:0 0 0 12px rgba(255,82,59,0)}}
  @keyframes qoIdleShine{0%,60%{left:-70%}100%{left:140%}}
  [data-place-order].qo-busy{pointer-events:none;opacity:1 !important}
  .qo-inner{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:10px;
    animation:qoSwap .35s cubic-bezier(.2,.9,.3,1.2) both}
  @keyframes qoSwap{from{opacity:0;transform:translateY(55%)}to{opacity:1;transform:none}}
  .qo-spin{width:17px;height:17px;border-radius:50%;border:2.5px solid rgba(255,255,255,.35);border-top-color:#fff;animation:qoRot .7s linear infinite}
  .qo-spin-lg{width:26px;height:26px;border-width:3px}
  [data-place-order].qo-busy{box-shadow:0 10px 24px -8px rgba(255,74,46,.8)}
  @keyframes qoRot{to{transform:rotate(360deg)}}
  .qo-shine{position:absolute;top:0;bottom:0;left:-50%;width:45%;z-index:0;pointer-events:none;
    background:linear-gradient(105deg,transparent,rgba(255,255,255,.5),transparent);transform:skewX(-20deg);animation:qoShine 1s ease-in-out infinite}
  @keyframes qoShine{to{left:130%}}
  .qo-ripple{position:absolute;border-radius:50%;background:rgba(255,255,255,.55);pointer-events:none;z-index:0}
  .qo-wipe{position:absolute;inset:0;z-index:0;background:linear-gradient(135deg,#22c55e,#15803d);transform:scaleX(0);transform-origin:left}
  [data-place-order].qo-done{box-shadow:0 14px 28px -10px rgba(22,163,74,.75) !important}
  .qo-tick{width:20px;height:20px}
  .qo-tick-lg{width:30px;height:30px}
  .qo-tick circle{fill:none;stroke:#fff;stroke-width:2;stroke-dasharray:63;stroke-dashoffset:63;animation:qoDraw .4s .1s ease forwards}
  .qo-tick path{fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:22;stroke-dashoffset:22;animation:qoDraw .3s .38s ease forwards}
  @keyframes qoDraw{to{stroke-dashoffset:0}}

  .qo-piece{position:fixed;z-index:2147483000;pointer-events:none;will-change:transform,opacity}

  .qo-success .icon-circle{position:relative;animation:qoPop .7s cubic-bezier(.2,1.5,.4,1) both}
  @keyframes qoPop{0%{transform:scale(0) rotate(-40deg)}60%{transform:scale(1.18) rotate(6deg)}100%{transform:scale(1) rotate(0)}}
  .qo-success .icon-circle::before,.qo-success .icon-circle::after{content:"";position:absolute;inset:0;border-radius:50%;border:3px solid #22c55e;
    opacity:0;animation:qoRing 1.4s .35s ease-out infinite}
  .qo-success .icon-circle::after{animation-delay:.95s}
  @keyframes qoRing{0%{transform:scale(1);opacity:.7}100%{transform:scale(1.9);opacity:0}}
  .qo-success .icon-circle svg path{stroke-dasharray:26;stroke-dashoffset:26;animation:qoDraw .5s .55s ease forwards}
  .qo-success h2,.qo-success p,.qo-success .btn{opacity:0;animation:qoUp .6s cubic-bezier(.2,.9,.3,1.1) forwards}
  .qo-success h2{animation-delay:.55s}
  .qo-success p:nth-of-type(1){animation-delay:.7s}
  .qo-success p:nth-of-type(2){animation-delay:.82s}
  .qo-success .btn{animation-delay:.95s}
  @keyframes qoUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
  .qo-success h2{background:linear-gradient(100deg,currentColor 40%,#ff523b 50%,currentColor 60%);background-size:250% 100%;
    -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;
    animation:qoUp .6s .55s cubic-bezier(.2,.9,.3,1.1) forwards,qoText 1.6s 1.2s ease-in-out 1}
  @keyframes qoText{from{background-position:120% 0}to{background-position:-20% 0}}
  @media (prefers-reduced-motion: reduce){
    .qo-success .icon-circle,.qo-success h2,.qo-success p,.qo-success .btn,.qo-success .icon-circle svg path{animation:none !important;opacity:1;stroke-dashoffset:0}
    .qo-success .icon-circle::before,.qo-success .icon-circle::after{display:none}
    .qo-spin,.qo-shine{animation:none}
  }`;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  const reduced = () =>
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COLS = [
    "#ff523b",
    "#ff8a4d",
    "#ffd23f",
    "#22c55e",
    "#3b82f6",
    "#ff2d8a",
    "#ffffff",
  ];

  function confetti(x, y, n, o) {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div");
      const w = 6 + Math.random() * 6;
      const h = Math.random() < 0.5 ? w : w * 1.8;
      el.className = "qo-piece";
      el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${COLS[i % COLS.length]};border-radius:${Math.random() < 0.35 ? "50%" : "2px"}`;
      document.body.appendChild(el);
      const spread = o.spread || 1;
      const ang =
        (o.angle != null ? o.angle : -Math.PI / 2) +
        (Math.random() - 0.5) * spread;
      const power = (o.power || 260) * (0.5 + Math.random() * 0.7);
      const dx = Math.cos(ang) * power;
      const peak = Math.sin(ang) * power;
      const fall = (o.fall || 420) + Math.random() * 220;
      const rot = (Math.random() - 0.5) * 900;
      const a = el.animate(
        [
          { transform: "translate(0,0) rotate(0)", opacity: 1 },
          {
            transform: `translate(${dx * 0.6}px,${peak * 0.7}px) rotate(${rot * 0.4}deg)`,
            opacity: 1,
            offset: 0.35,
          },
          {
            transform: `translate(${dx}px,${peak + fall}px) rotate(${rot}deg)`,
            opacity: 0,
          },
        ],
        {
          duration: 1500 + Math.random() * 900,
          delay: Math.random() * (o.delay || 120),
          easing: "cubic-bezier(.2,.6,.4,1)",
          fill: "backwards",
        },
      );
      a.onfinish = () => el.remove();
    }
  }

  window.qoPlacing = function (btn, ev) {
    if (!btn) return;
    if (reduced()) {
      btn.textContent = "Placing order...";
      return;
    }
    const r = btn.getBoundingClientRect();
    btn._qoW = r.width;
    btn.style.display = "flex";
    btn.style.marginLeft = btn.style.marginRight = "auto";
    btn.style.height = r.height + "px";
    btn.style.padding = "0";
    btn.classList.add("qo-busy");
    btn.innerHTML =
      '<span class="qo-inner"><span class="qo-spin qo-spin-lg"></span></span>';
    // squeeze the pill into a circle
    btn.animate([{ width: r.width + "px" }, { width: r.height + "px" }], {
      duration: 420,
      easing: "cubic-bezier(.65,0,.25,1)",
      fill: "forwards",
    });
    // soft ripple from the middle
    const big = r.width * 1.2;
    const rip = document.createElement("span");
    rip.className = "qo-ripple";
    rip.style.cssText = `left:${r.width / 2 - big / 2}px;top:${r.height / 2 - big / 2}px;width:${big}px;height:${big}px`;
    btn.insertBefore(rip, btn.firstChild);
    rip.animate(
      [
        { transform: "scale(0)", opacity: 0.7 },
        { transform: "scale(1)", opacity: 0 },
      ],
      { duration: 600, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" },
    );
  };

  window.qoReset = function (btn) {
    if (!btn) return;
    btn.getAnimations().forEach((a) => a.cancel());
    btn.classList.remove("qo-busy", "qo-done");
    [
      "display",
      "marginLeft",
      "marginRight",
      "height",
      "padding",
      "minHeight",
      "width",
    ].forEach((k) => (btn.style[k] = ""));
    btn.textContent = "Place Order";
    if (btn._qoW && !reduced())
      btn.animate([{ transform: "scale(.9)" }, { transform: "scale(1)" }], {
        duration: 300,
        easing: "cubic-bezier(.3,1.5,.5,1)",
      });
  };

  // resolves when the button celebration is over (then the success screen shows)
  window.qoConfirmed = function (btn) {
    if (!btn || reduced()) return Promise.resolve();
    return new Promise((resolve) => {
      btn.classList.remove("qo-busy");
      btn.classList.add("qo-done");
      btn.innerHTML =
        '<span class="qo-wipe"></span><span class="qo-inner"><svg class="qo-tick qo-tick-lg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg></span>';
      btn
        .querySelector(".qo-wipe")
        .animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
          duration: 380,
          easing: "cubic-bezier(.6,0,.2,1)",
          fill: "forwards",
        });
      btn.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.07)", offset: 0.35 },
          { transform: "scale(1)" },
        ],
        { duration: 500, easing: "cubic-bezier(.3,1.5,.5,1)" },
      );
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2,
        cy = r.top + r.height / 2;
      // shockwave rings
      [0, 160].forEach((d) => {
        const ring = document.createElement("div");
        ring.className = "qo-piece";
        ring.style.cssText = `left:${cx - r.height / 2}px;top:${cy - r.height / 2}px;width:${r.height}px;height:${r.height}px;border-radius:50%;border:3px solid #22c55e`;
        document.body.appendChild(ring);
        ring.animate(
          [
            { transform: "scale(1)", opacity: 0.9 },
            { transform: "scale(5.5)", opacity: 0 },
          ],
          {
            duration: 800,
            delay: d,
            easing: "cubic-bezier(.2,.7,.3,1)",
            fill: "backwards",
          },
        ).onfinish = () => ring.remove();
      });
      confetti(cx, cy, 56, { spread: 2.6, power: 320, fall: 380 });
      setTimeout(resolve, 1100);
    });
  };

  /* ---------- delivery-van scene (shown while the order is saved) ---------- */
  const SCENE_CSS = `
  .qd-ov{position:fixed;inset:0;z-index:2147483500;display:flex;align-items:center;justify-content:center;
    background:rgba(8,8,10,.74);-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px)}
  .qd-card{background:#fff;border-radius:26px;padding:20px 20px 22px;box-shadow:0 40px 90px -20px rgba(0,0,0,.65);
    display:flex;flex-direction:column;align-items:center;gap:16px;transform-origin:center}
  .qd-stage{position:relative;width:420px;height:230px;border-radius:18px;overflow:hidden;
    background:linear-gradient(180deg,#fff4ee 0%,#ffe2d5 62%,#ffd2bf 100%)}
  .qd-cloud{position:absolute;height:16px;border-radius:99px;background:rgba(255,255,255,.85);animation:qdCloud 16s linear infinite}
  .qd-cloud::before{content:"";position:absolute;left:18%;top:-9px;width:42%;height:22px;border-radius:50%;background:inherit}
  .qd-cloud.a{top:26px;width:70px;left:30px}.qd-cloud.b{top:60px;width:52px;left:260px;animation-duration:22s;opacity:.8}
  @keyframes qdCloud{from{transform:translateX(-30px)}to{transform:translateX(70px)}}
  .qd-far,.qd-near{position:absolute;left:0;right:0;background-repeat:repeat-x;background-position:0 100%}
  .qd-far{bottom:60px;height:70px;background-size:342px 70px;animation:qdFar 3.4s linear infinite paused;
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='342' height='70' viewBox='0 0 342 70'%3E%3Cpath d='M0 70V38h26V20h30v22h22V30h34v18h26V14h32v34h24V28h30v24h28V22h30v26h24V34h36V38V70z' fill='%23ff523b' fill-opacity='.1'/%3E%3C/svg%3E")}
  .qd-near{bottom:60px;height:60px;background-size:210px 60px;animation:qdNear .95s linear infinite paused;
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='210' height='60' viewBox='0 0 210 60'%3E%3Crect x='58' y='14' width='3' height='46' rx='1.5' fill='%23b4432f' fill-opacity='.45'/%3E%3Cpath d='M59.5 15h15' stroke='%23b4432f' stroke-opacity='.45' stroke-width='3' stroke-linecap='round'/%3E%3Ccircle cx='77' cy='18' r='4.5' fill='%23ffd23f'/%3E%3Ccircle cx='140' cy='52' r='11' fill='%23e0795f' fill-opacity='.42'/%3E%3Ccircle cx='156' cy='54' r='9' fill='%23e0795f' fill-opacity='.42'/%3E%3Ccircle cx='169' cy='55' r='6' fill='%23e0795f' fill-opacity='.42'/%3E%3C/svg%3E")}
  .qd-moving .qd-far,.qd-moving .qd-near{animation-play-state:running}
  @keyframes qdFar{to{background-position-x:-342px}}
  @keyframes qdNear{to{background-position-x:-210px}}
  .qd-sun{position:absolute;right:46px;top:22px;width:50px;height:50px;border-radius:50%;
    background:radial-gradient(circle,#fff7da 0,#ffdca4 52%,rgba(255,220,164,0) 72%);animation:qdSun 3.2s ease-in-out infinite}
  @keyframes qdSun{50%{transform:scale(1.14);opacity:.85}}
  .qd-tint{position:absolute;inset:0;opacity:0;transition:opacity .7s ease;background:linear-gradient(180deg,#f2fdf6,#d7f6e3 62%,#bfeed2)}
  .qd-stage.done .qd-tint{opacity:1}
  .qd-stage.done .qd-sun{background:radial-gradient(circle,#f4fff7 0,#c8f3d8 52%,rgba(200,243,216,0) 72%)}
  .qd-beam{opacity:0;transition:opacity .35s ease}
  .qd-moving .qd-beam{opacity:.65}
  .qd-moving .qd-vanbody{animation:qdBob .26s ease-in-out infinite}
  @keyframes qdBob{50%{transform:translateY(-2px)}}
  .qd-road{position:absolute;left:0;right:0;bottom:0;height:60px;background:#2b2b31}
  .qd-road::before{content:"";position:absolute;left:0;right:0;top:0;height:5px;background:#3d3d45}
  .qd-road::after{content:"";position:absolute;left:-60px;right:-60px;top:30px;height:4px;
    background:repeating-linear-gradient(90deg,#d9d9de 0 28px,transparent 28px 60px)}
  .qd-moving .qd-road::after{animation:qdRoad .35s linear infinite}
  @keyframes qdRoad{to{transform:translateX(-60px)}}
  .qd-lines span{position:absolute;height:3px;border-radius:3px;background:rgba(255,82,59,.35);opacity:0}
  .qd-lines span:nth-child(1){top:72px;width:60px;left:300px}.qd-lines span:nth-child(2){top:104px;width:42px;left:360px}
  .qd-lines span:nth-child(3){top:138px;width:70px;left:240px}
  .qd-moving .qd-lines span{opacity:1;animation:qdLine .45s linear infinite}
  .qd-moving .qd-lines span:nth-child(2){animation-delay:.15s}.qd-moving .qd-lines span:nth-child(3){animation-delay:.3s}
  @keyframes qdLine{from{transform:translateX(60px);opacity:0}30%{opacity:1}to{transform:translateX(-380px);opacity:0}}
  .qd-van{position:absolute;left:110px;top:78px;width:200px;height:100px;will-change:transform}
  .qd-vanbody{width:100%;height:100%;transform-origin:50% 100%}
  .qd-van svg{display:block;width:100%;height:100%;overflow:visible}
  .qd-wheel{transform-box:fill-box;transform-origin:center}
  .qd-moving .qd-wheel{animation:qdSpin .3s linear infinite}
  @keyframes qdSpin{to{transform:rotate(360deg)}}
  .qd-shutter{transform-origin:50% 0}
  .qd-parcel{position:absolute;left:124px;top:132px;width:38px;height:38px;opacity:0;will-change:transform}
  .qd-parcel svg{width:100%;height:100%;display:block}
  .qd-dust{position:absolute;border-radius:50%;background:rgba(255,255,255,.9);pointer-events:none}
  .qd-ok{position:absolute;left:50%;top:50%;width:104px;height:104px;margin:-60px 0 0 -52px;border-radius:50%;
    background:linear-gradient(135deg,#22c55e,#15803d);display:flex;align-items:center;justify-content:center;
    box-shadow:0 18px 40px -10px rgba(22,163,74,.7);opacity:0}
  .qd-ok svg{width:52px;height:52px}
  .qd-ok svg path{fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:26;stroke-dashoffset:26}
  .qd-ring{position:absolute;left:50%;top:50%;width:104px;height:104px;margin:-60px 0 0 -52px;border-radius:50%;border:3px solid #22c55e;opacity:0}
  .qd-status{position:relative;height:26px;overflow:hidden;font:700 19px/26px Poppins,system-ui,sans-serif;color:#16161a;text-align:center;min-width:260px}
  .qd-status span{display:block;white-space:nowrap}
  .qd-sub{margin-top:-10px;font:500 13px/1 Poppins,system-ui,sans-serif;color:#6b6b73;height:14px}
  .qd-steps{display:flex;gap:7px}
  .qd-steps i{width:34px;height:5px;border-radius:5px;background:#ececf0;overflow:hidden;position:relative}
  .qd-steps i::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#ff6a3d,#ff4a2e);transform:scaleX(0);transform-origin:left;transition:transform .5s ease}
  .qd-steps i.on::after{transform:scaleX(1)}
  .qd-steps i.ok::after{background:linear-gradient(90deg,#22c55e,#15803d)}`;

  const VAN_SVG = `<svg viewBox="0 0 240 120" aria-hidden="true">
    <defs><linearGradient id="qdv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a4d"/><stop offset="1" stop-color="#ff4a2e"/></linearGradient>
    <linearGradient id="qdb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff0a8" stop-opacity=".95"/><stop offset="1" stop-color="#fff0a8" stop-opacity="0"/></linearGradient></defs>
    <path class="qd-beam" d="M224 76L330 52V104Z" fill="url(#qdb)"/>
    <ellipse cx="124" cy="112" rx="108" ry="5" fill="rgba(0,0,0,.22)"/>
    <rect x="8" y="14" width="146" height="80" rx="9" fill="url(#qdv)"/>
    <path d="M150 36H190Q197 36 202 42L220 64Q224 69 224 75V94H150Z" fill="#e5380b"/>
    <path d="M158 43H188Q192 43 195 47L208 63H158Z" fill="#d6ecff"/>
    <rect x="18" y="30" width="46" height="58" rx="4" fill="#2a1410"/>
    <g class="qd-shutter"><rect x="18" y="30" width="46" height="58" rx="4" fill="#e5380b"/>
      <path d="M18 44H64M18 58H64M18 72H64" stroke="rgba(0,0,0,.18)" stroke-width="2"/></g>
    <text x="108" y="62" text-anchor="middle" font-family="Poppins,Arial,sans-serif" font-weight="800" font-size="13" letter-spacing="1.5" fill="#fff">QORVIAN</text>
    <rect x="86" y="70" width="44" height="3" rx="2" fill="rgba(255,255,255,.7)"/>
    <circle cx="221" cy="78" r="4" fill="#ffe27a"/>
    <rect x="146" y="88" width="82" height="8" rx="3" fill="#2b2b31"/>
    <g class="qd-wheel"><circle cx="58" cy="96" r="15" fill="#23232a"/><circle cx="58" cy="96" r="7" fill="#d7d7dc"/><path d="M58 89v14M51 96h14" stroke="#8a8a93" stroke-width="2"/></g>
    <g class="qd-wheel"><circle cx="188" cy="96" r="15" fill="#23232a"/><circle cx="188" cy="96" r="7" fill="#d7d7dc"/><path d="M188 89v14M181 96h14" stroke="#8a8a93" stroke-width="2"/></g>
  </svg>`;
  const PARCEL_SVG = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M3 12 20 5l17 7v22a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" fill="#d9a05b"/>
    <path d="M3 12 20 19l17-7" fill="none" stroke="#b9803d" stroke-width="1.5"/><path d="M17 6.5v29h6v-29" fill="#f3d9a8" opacity=".9"/>
    <rect x="25" y="24" width="8" height="6" rx="1" fill="#fff" opacity=".85"/></svg>`;

  window.qoDelivery = function () {
    const noop = { finish: () => Promise.resolve(), abort() {} };
    if (reduced()) return noop;
    if (!document.getElementById("qd-scene-css")) {
      const st = document.createElement("style");
      st.id = "qd-scene-css";
      st.textContent = SCENE_CSS;
      document.head.appendChild(st);
    }
    const ov = document.createElement("div");
    ov.className = "qd-ov";
    ov.setAttribute("role", "status");
    ov.setAttribute("aria-live", "polite");
    ov.innerHTML = `<div class="qd-card">
      <div class="qd-stage">
        <div class="qd-tint"></div><div class="qd-sun"></div>
        <span class="qd-cloud a"></span><span class="qd-cloud b"></span>
        <div class="qd-far"></div><div class="qd-near"></div>
        <div class="qd-lines"><span></span><span></span><span></span></div>
        <div class="qd-road"></div>
        <div class="qd-parcel">${PARCEL_SVG}</div>
        <div class="qd-van"><div class="qd-vanbody">${VAN_SVG}</div></div>
        <div class="qd-ring"></div>
        <div class="qd-ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
      </div>
      <div class="qd-status"><span></span></div>
      <div class="qd-sub"></div>
      <div class="qd-steps"><i></i><i></i><i></i><i></i></div>
    </div>`;
    document.body.appendChild(ov);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const card = ov.querySelector(".qd-card");
    const fit = () => {
      const sc = Math.min(1, (innerWidth * 0.94 - 40) / 420);
      card.style.transform = sc < 1 ? `scale(${sc})` : "";
    };
    fit();
    ov.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 250,
      fill: "forwards",
    });
    card.animate(
      [
        {
          transform: card.style.transform + " translateY(30px) scale(.92)",
          opacity: 0,
        },
        { transform: card.style.transform + " none", opacity: 1 },
      ],
      { duration: 420, easing: "cubic-bezier(.2,1.2,.4,1)", fill: "backwards" },
    );

    const $ = (q) => ov.querySelector(q);
    const stage = $(".qd-stage"),
      van = $(".qd-van"),
      body = $(".qd-vanbody"),
      parcel = $(".qd-parcel"),
      shutter = $(".qd-shutter"),
      statusEl = $(".qd-status"),
      subEl = $(".qd-sub"),
      steps = ov.querySelectorAll(".qd-steps i");
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    let finishing = false,
      dead = false;

    function setStatus(txt) {
      const old = statusEl.firstElementChild;
      const n = document.createElement("span");
      n.textContent = txt;
      statusEl.appendChild(n);
      n.animate(
        [
          { transform: "translateY(110%)", opacity: 0 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 320, easing: "cubic-bezier(.2,.9,.3,1.1)" },
      );
      if (old) {
        old
          .animate(
            [
              { transform: "none", opacity: 1 },
              { transform: "translateY(-110%)", opacity: 0 },
            ],
            { duration: 260, fill: "forwards" },
          )
          .addEventListener("finish", () => old.remove());
      }
    }
    const step = (n) =>
      steps.forEach((s, i) => s.classList.toggle("on", i < n));
    const moving = (on) => stage.classList.toggle("qd-moving", on);
    function dust(n) {
      const r = van.getBoundingClientRect(),
        sr = stage.getBoundingClientRect();
      const sc = sr.width / 420 || 1;
      for (let i = 0; i < n; i++) {
        setTimeout(() => {
          if (dead) return;
          const d = document.createElement("span");
          const sz = 8 + Math.random() * 10;
          d.className = "qd-dust";
          const x = (r.left - sr.left) / sc + 10,
            y = 160 - sz / 2 + Math.random() * 6;
          d.style.cssText = `left:${x}px;top:${y}px;width:${sz}px;height:${sz}px`;
          stage.insertBefore(d, van);
          d.animate(
            [
              { transform: "translate(0,0) scale(.4)", opacity: 0.9 },
              {
                transform: `translate(-${30 + Math.random() * 30}px,-${14 + Math.random() * 18}px) scale(1.6)`,
                opacity: 0,
              },
            ],
            { duration: 650, easing: "ease-out" },
          ).onfinish = () => d.remove();
        }, i * 70);
      }
    }

    // 1) van drives in
    setStatus("Preparing your order");
    moving(true);
    van.animate(
      [{ transform: "translateX(-340px)" }, { transform: "translateX(0)" }],
      { duration: 950, easing: "cubic-bezier(.15,.75,.3,1)", fill: "forwards" },
    );
    at(620, () => dust(5)); // brake puffs as it pulls in
    at(950, () => {
      moving(false);
      body.animate(
        [
          { transform: "rotate(0)" },
          { transform: "rotate(-2.6deg)", offset: 0.4 },
          { transform: "rotate(.8deg)", offset: 0.75 },
          { transform: "rotate(0)" },
        ],
        { duration: 420, easing: "ease-out" },
      );
    });
    // 2) parcel drops in
    at(1050, () => {
      step(1);
      setStatus("Packing your parcel");
      parcel.style.opacity = "1";
      parcel.animate(
        [
          { transform: "translateY(-190px) rotate(-14deg)", opacity: 0 },
          { transform: "translateY(0) rotate(0)", opacity: 1, offset: 0.55 },
          { transform: "translateY(-20px) rotate(3deg)", offset: 0.75 },
          { transform: "translateY(0) rotate(0)" },
        ],
        { duration: 750, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards" },
      );
    });
    // 3) shutter up, parcel hops inside
    at(1900, () => {
      step(2);
      setStatus("Loading into the van");
      shutter.animate(
        [{ transform: "scaleY(1)" }, { transform: "scaleY(.06)" }],
        { duration: 380, easing: "ease-in-out", fill: "forwards" },
      );
    });
    at(2250, () => {
      const pr = parcel.getBoundingClientRect(),
        dr = shutter.getBoundingClientRect();
      const dx = dr.left + dr.width / 2 - (pr.left + pr.width / 2);
      const dy = dr.top + dr.height * 0.65 - (pr.top + pr.height / 2);
      parcel.animate(
        [
          { transform: "translate(0,0) scale(1) rotate(0)", opacity: 1 },
          {
            transform: `translate(${dx * 0.4}px,${dy - 46}px) scale(.9) rotate(-10deg)`,
            opacity: 1,
            offset: 0.5,
          },
          {
            transform: `translate(${dx}px,${dy}px) scale(.3) rotate(0)`,
            opacity: 0,
          },
        ],
        { duration: 560, easing: "cubic-bezier(.3,0,.5,1)", fill: "forwards" },
      );
    });
    // 4) close up, bounce
    at(2850, () => {
      shutter.animate(
        [{ transform: "scaleY(.06)" }, { transform: "scaleY(1)" }],
        {
          duration: 300,
          easing: "cubic-bezier(.6,0,.4,1.3)",
          fill: "forwards",
        },
      );
      body.animate(
        [
          { transform: "translateY(0)" },
          { transform: "translateY(3px)", offset: 0.4 },
          { transform: "translateY(0)" },
        ],
        { duration: 300 },
      );
    });
    // 5) off it goes
    at(3250, () => {
      step(3);
      setStatus("On the way!");
      moving(true);
      dust(9);
      van.animate(
        [
          { transform: "translateX(0)" },
          { transform: "translateX(-10px)", offset: 0.12 },
          { transform: "translateX(560px)" },
        ],
        {
          duration: 1050,
          easing: "cubic-bezier(.6,0,.9,.45)",
          fill: "forwards",
        },
      );
    });
    const animDone = new Promise((res) => at(4350, res));
    at(4350, () => {
      moving(false);
      if (!finishing && !dead) setStatus("Confirming your order…");
    });

    function close(cb) {
      dead = true;
      timers.forEach(clearTimeout);
      const a = ov.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 300,
        fill: "forwards",
      });
      a.onfinish = () => {
        ov.remove();
        document.body.style.overflow = prevOverflow;
        cb && cb();
      };
    }

    return {
      abort() {
        if (!dead) close();
      },
      async finish(order) {
        finishing = true;
        await animDone;
        if (dead) return;
        const id =
          (order &&
            (order.displayId ||
              (order.id
                ? `#${String(order.id).slice(-6).toUpperCase()}`
                : ""))) ||
          "";
        step(4);
        stage.classList.add("done");
        steps.forEach((s) => s.classList.add("ok"));
        setStatus("Order Confirmed!");
        subEl.textContent = id
          ? `Order ${id} is on its way to you`
          : "Your parcel is on its way to you";
        const ok = $(".qd-ok"),
          ring = $(".qd-ring");
        ok.style.opacity = "1";
        ok.animate(
          [
            { transform: "scale(0) rotate(-40deg)" },
            { transform: "scale(1.18) rotate(5deg)", offset: 0.6 },
            { transform: "scale(1) rotate(0)" },
          ],
          {
            duration: 650,
            easing: "cubic-bezier(.2,1.3,.4,1)",
            fill: "backwards",
          },
        );
        ok.querySelector("path").animate(
          [{ strokeDashoffset: 26 }, { strokeDashoffset: 0 }],
          { duration: 420, delay: 300, easing: "ease", fill: "forwards" },
        );
        [0, 180].forEach((d) => {
          const r2 = ring.cloneNode();
          stage.appendChild(r2);
          r2.animate(
            [
              { transform: "scale(1)", opacity: 0.8 },
              { transform: "scale(3.2)", opacity: 0 },
            ],
            {
              duration: 900,
              delay: d,
              easing: "cubic-bezier(.2,.7,.3,1)",
              fill: "backwards",
            },
          ).onfinish = () => r2.remove();
        });
        const cr = card.getBoundingClientRect();
        confetti(cr.left + cr.width / 2, cr.top + 110, 50, {
          spread: 3,
          power: 300,
          fall: 360,
        });
        await new Promise((r) => setTimeout(r, 1500));
        if (dead) return;
        await new Promise((r) => close(r));
      },
    };
  };

  window.qoCelebrate = function (root) {
    if (reduced()) return;
    window.scrollTo(0, 0);
    const icon = root.querySelector(".icon-circle");
    const r = icon ? icon.getBoundingClientRect() : null;
    const cx = r ? r.left + r.width / 2 : innerWidth / 2;
    const cy = r ? r.top + r.height / 2 : innerHeight / 3;
    setTimeout(() => {
      confetti(cx, cy, 60, { spread: 3.6, power: 340, fall: 460, delay: 200 });
      confetti(0, innerHeight * 0.7, 36, {
        angle: -1.0,
        spread: 0.9,
        power: 520,
        fall: 300,
      });
      confetti(innerWidth, innerHeight * 0.7, 36, {
        angle: -Math.PI + 1.0,
        spread: 0.9,
        power: 520,
        fall: 300,
      });
    }, 250);
  };
})();
