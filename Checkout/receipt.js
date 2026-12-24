/* ===================================================
   QORVIAN — ORDER RECEIPT
   Thermal-printer animation + downloadable PDF.
   Requires: data.js (escapeHTML, formatBDT, getProductById)
=================================================== */
function qoReceipt(saved, order, lines) {
  const d = receiptData(saved, order, lines);
  return new Promise((resolve) => {
    const e = escapeHTML;
    const row = (a, b, cls = "") => `<div class="rc-row ${cls}"><span>${a}</span><span>${b}</span></div>`;
    const el = document.createElement("div");
    el.className = "rc";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Order receipt");
    el.innerHTML = `<div class="rc-box">
      <div class="rc-printer is-printing">
        <div class="rc-head"><span class="rc-model">QORVIAN POS-80</span><span class="rc-status"><i></i><b>Printing…</b></span></div>
        <div class="rc-slot"></div>
      </div>
      <div class="rc-window"><div class="rc-paper">
        <h2>QORVIAN</h2>
        <p class="rc-sub">Thank you, ${e(d.name)}!</p>
        <div class="rc-meta">${row("Order", e(d.id))}${row("Date", e(d.date))}${d.phone ? row("Phone", e(d.phone)) : ""}</div>
        ${d.address ? `<p class="rc-address">${e(d.address)}</p>` : ""}
        <ul class="rc-items">${d.items.map((i) => `<li>
          <div class="rc-thumb">${i.image ? `<img src="${e(i.image)}" alt="">` : ""}</div>
          <div class="rc-info"><strong>${e(i.name)}</strong><small>${e(i.detail)}</small></div>
          <span class="rc-price">${formatBDT(i.total)}</span>
        </li>`).join("")}</ul>
        ${row("Subtotal", formatBDT(d.subtotal))}
        ${d.off > 0 ? row("Discount", "-" + formatBDT(d.off), "rc-off") : ""}
        ${row("Delivery", formatBDT(d.shipping))}
        ${row("Total", formatBDT(d.total), "rc-total")}
        <p class="rc-pay">Cash on delivery</p>
        <div class="rc-bar"></div>
        <p class="rc-code">${e(d.id)}</p>
      </div></div>
      <div class="rc-actions">
        <button type="button" class="rc-btn rc-download" data-download>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0 5-5m-5 5-5-5M4 21h16"/></svg>
          <span>Download PDF</span>
        </button>
        <button type="button" class="rc-btn rc-next" data-next>Continue</button>
      </div>
    </div>`;
    document.body.appendChild(el);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const printer = el.querySelector(".rc-printer");
    const done = () => {
      printer.classList.remove("is-printing");
      printer.querySelector("b").textContent = "Ready";
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) done();
    else el.querySelector(".rc-paper").addEventListener("animationend", done);

    const download = el.querySelector("[data-download]");
    download.onclick = async () => {
      const label = download.querySelector("span");
      download.disabled = true;
      label.textContent = "Preparing…";
      try {
        await receiptPDF(d);
        label.textContent = "Downloaded";
      } catch (err) {
        label.textContent = "Failed, try again";
      }
      download.disabled = false;
    };

    const next = el.querySelector("[data-next]");
    next.onclick = () => {
      el.remove();
      document.body.style.overflow = overflow;
      resolve();
    };
    next.focus({ preventScroll: true });
  });
}

function receiptData(saved, order, lines) {
  const items = lines.map((i) => ({
    name: i.name,
    image: i.image || getProductById(i.productId)?.image || "",
    detail: `${!i.noVariant && i.size ? i.size + " · " : ""}${i.qty} × ${formatBDT(i.price)}`,
    total: i.price * i.qty,
  }));
  const subtotal = items.reduce((sum, i) => sum + i.total, 0);
  const shipping = Number(saved.shippingFee ?? order.shippingFee);
  const total = Number(saved.total ?? order.total);
  return {
    id: String(saved.displayId || `#${String(saved.id).slice(-6).toUpperCase()}`),
    date: new Date(saved.createdAt || Date.now()).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
    name: order.customerName,
    phone: order.phone,
    // checkout stores the zone label HTML-escaped inside the address
    address: String(order.address || "").replace(/&amp;/g, "&").replace(/&#39;/g, "'"),
    items,
    subtotal,
    shipping,
    total,
    off: subtotal + shipping - total,
  };
}

/* ---------- PDF: draw on a canvas, wrap the JPEG in a one-page PDF ---------- */
function rcLoadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    // separate cache entry, so the CORS request isn't served the non-CORS copy
    img.src = /^data:/.test(src) ? src : src + (src.includes("?") ? "&" : "?") + "rc=pdf";
  });
}

async function receiptPDF(d) {
  await document.fonts.ready;
  const images = await Promise.all(d.items.map((i) => rcLoadImage(i.image)));
  const W = 600, P = 40, S = 2;
  const sans = getComputedStyle(document.body).fontFamily;
  const probe = document.createElement("canvas").getContext("2d");
  const wrap = (text, width, font) => {
    probe.font = font;
    const out = [""];
    String(text).split(/\s+/).forEach((word) => {
      const t = (out[out.length - 1] + " " + word).trim();
      if (probe.measureText(t).width <= width || !out[out.length - 1]) out[out.length - 1] = t;
      else out.push(word);
    });
    return out;
  };

  const nameFont = `600 18px ${sans}`;
  const names = d.items.map((i) => wrap(i.name, 290, nameFont));
  const address = d.address ? wrap(d.address, W - P * 2, `16px ${sans}`) : [];
  const heights = names.map((n) => Math.max(96, n.length * 23 + 48));
  const H = 600 + address.length * 22 + heights.reduce((a, b) => a + b, 0);

  const canvas = document.createElement("canvas");
  canvas.width = W * S;
  canvas.height = H * S;
  const c = canvas.getContext("2d");
  c.scale(S, S);
  c.fillStyle = "#fff";
  c.fillRect(0, 0, W, H);

  const text = (t, x, y, { size = 17, weight = 400, color = "#17171a", align = "left" } = {}) => {
    c.font = `${weight} ${size}px ${sans}`;
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(t, x, y);
  };
  const dash = (y) => {
    c.strokeStyle = "#bbb";
    c.setLineDash([6, 5]);
    c.beginPath();
    c.moveTo(P, y);
    c.lineTo(W - P, y);
    c.stroke();
  };
  let y = 0;
  const pair = (a, b, step = 30, style = {}) => {
    y += step;
    text(a, P, y, { color: "#66666d", ...style });
    text(b, W - P, y, { align: "right", weight: 600, ...style });
  };

  c.fillStyle = "#ff4d3d";
  c.fillRect(0, 0, W, 10);
  text("QORVIAN", W / 2, (y = 76), { size: 44, weight: 800, align: "center" });
  text(`Thank you, ${d.name}!`, W / 2, (y += 34), { color: "#66666d", align: "center" });
  dash((y += 24));
  y += 4;
  pair("Order", d.id);
  pair("Date", d.date);
  if (d.phone) pair("Phone", d.phone);
  y += 8;
  address.forEach((line) => text(line, P, (y += 22), { size: 16, color: "#66666d" }));
  dash((y += 22));
  y += 18;

  d.items.forEach((item, n) => {
    c.fillStyle = "#f3f3f4";
    c.fillRect(P, y, 76, 76);
    const img = images[n];
    if (img) {
      const k = Math.min(76 / img.width, 76 / img.height);
      c.drawImage(img, P + (76 - img.width * k) / 2, y + (76 - img.height * k) / 2, img.width * k, img.height * k);
    }
    names[n].forEach((line, l) => text(line, P + 92, y + 20 + l * 23, { size: 18, weight: 600 }));
    text(item.detail, P + 92, y + 20 + names[n].length * 23 + 3, { size: 15, color: "#66666d" });
    text(formatBDT(item.total), W - P, y + 20, { weight: 700, align: "right" });
    y += heights[n];
  });

  dash(y);
  pair("Subtotal", formatBDT(d.subtotal), 36);
  if (d.off > 0) pair("Discount", "-" + formatBDT(d.off), 30, { color: "#178a4c" });
  pair("Delivery", formatBDT(d.shipping));
  dash((y += 22));
  pair("Total", formatBDT(d.total), 42, { size: 28, weight: 800, color: "#17171a" });
  text("Cash on delivery", W / 2, (y += 46), { color: "#66666d", align: "center" });
  y += 20;
  c.fillStyle = "#17171a";
  const code = d.id.replace(/\W/g, "") || "0";
  for (let x = P + 60, n = 0; x < W - P - 60; n++) {
    const bar = 2 + ((code.charCodeAt(n % code.length) + n) % 4);
    c.fillRect(x, y, bar, 50);
    x += bar + 3;
  }
  text(d.id, W / 2, y + 74, { size: 15, align: "center" });

  const jpeg = atob(canvas.toDataURL("image/jpeg", 0.92).split(",")[1]);
  const pw = 300, ph = (H / W) * pw;
  const draw = `q ${pw} 0 0 ${ph.toFixed(2)} 0 0 cm /I Do Q`;
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph.toFixed(2)}]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>`,
    `<</Type/XObject/Subtype/Image/Width ${canvas.width}/Height ${canvas.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>\nstream\n${jpeg}\nendstream`,
    `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, n) => {
    const at = pdf.length;
    pdf += `${n + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;

  const bytes = Uint8Array.from(pdf, (ch) => ch.charCodeAt(0));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  link.download = `Qorvian-receipt-${code}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
