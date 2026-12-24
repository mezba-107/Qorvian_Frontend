/* Qorvian shared extras: HTTPS redirect, cookie consent banner, analytics
   (only after consent), spam-trap field, optional Turnstile CAPTCHA. */
(function () {
  "use strict";
  var C = window.QV_CONFIG || {};

  /* 1. Force HTTPS (never on localhost) */
  var LOCAL = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|.+\.local)$/;
  if (location.protocol === "http:" && !LOCAL.test(location.hostname)) {
    location.replace("https://" + location.host + location.pathname + location.search + location.hash);
    return;
  }

  /* 2. Cookie consent + analytics */
  var KEY = "qv_cookie_consent_v1";
  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      return v && typeof v.analytics === "boolean" ? v : null;
    } catch (e) { return null; }
  }
  function write(analytics) {
    try { localStorage.setItem(KEY, JSON.stringify({ analytics: analytics, t: Date.now() })); } catch (e) {}
  }
  var gaOk = /^G-[A-Z0-9]{4,}$/i.test(C.gaId || "");
  var analyticsOn = false;
  function startAnalytics() {
    if (analyticsOn || !gaOk) return;
    analyticsOn = true;
    window["ga-disable-" + C.gaId] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", C.gaId, { anonymize_ip: true });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(C.gaId);
    document.head.appendChild(s);
  }
  function stopAnalytics() {
    if (!gaOk) return;
    window["ga-disable-" + C.gaId] = true;
    analyticsOn = false;
    document.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (n.indexOf("_ga") === 0) document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    });
  }
  /* Call qvTrack("event_name", {…}) anywhere — it does nothing unless the visitor agreed. */
  window.qvTrack = function (name, params) {
    if (analyticsOn && window.gtag) window.gtag("event", name, params || {});
  };

  var css =
    ".qv-cc{position:fixed;left:12px;right:12px;bottom:12px;z-index:100000;max-width:720px;margin:0 auto;background:#0a0a0a;color:#fff;border-radius:16px;padding:18px 20px;box-shadow:0 10px 40px rgba(0,0,0,.35);font:14px/1.5 Archivo,system-ui,sans-serif}" +
    ".qv-cc p{margin:0 0 12px}.qv-cc a{color:#ff7a66;text-decoration:underline}" +
    ".qv-cc-row{display:flex;gap:10px;flex-wrap:wrap}" +
    ".qv-cc button{cursor:pointer;border-radius:999px;padding:10px 20px;font:600 14px Archivo,system-ui,sans-serif;border:1.5px solid #fff;background:transparent;color:#fff}" +
    ".qv-cc button.qv-yes{background:#ff523b;border-color:#ff523b;color:#0a0a0a}" +
    ".qv-cc button:focus-visible{outline:3px solid #fff;outline-offset:2px}";
  function banner() {
    if (document.getElementById("qv-cc")) return;
    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);
    var box = document.createElement("div");
    box.id = "qv-cc";
    box.className = "qv-cc";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Cookie preferences");
    var p = document.createElement("p");
    p.appendChild(document.createTextNode(
      "We use essential storage to keep your cart and login working. With your OK we also use analytics cookies to learn how the site is used. See our "));
    var a = document.createElement("a");
    a.href = "/privacy.html";
    a.textContent = "Privacy Policy";
    p.appendChild(a);
    p.appendChild(document.createTextNode("."));
    var row = document.createElement("div");
    row.className = "qv-cc-row";
    function btn(label, cls, analytics) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      if (cls) b.className = cls;
      b.addEventListener("click", function () {
        write(analytics);
        if (analytics) startAnalytics(); else stopAnalytics();
        box.remove();
      });
      return b;
    }
    row.appendChild(btn("Accept analytics", "qv-yes", true));
    row.appendChild(btn("Essential only", "", false));
    box.appendChild(p);
    box.appendChild(row);
    document.body.appendChild(box);
  }
  var saved = read();
  if (saved && saved.analytics) startAnalytics();
  function init() {
    if (gaOk && !read()) banner();
    document.addEventListener("click", function (e) {
      var t = e.target.closest && e.target.closest("[data-qv-cookie-settings]");
      if (t) { e.preventDefault(); banner(); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  /* 3. Spam trap: a hidden field humans never fill but form-filling bots do */
  function trap(form) {
    if (form.querySelector('input[name="qv_website"]')) return;
    var d = document.createElement("div");
    d.setAttribute("aria-hidden", "true");
    d.style.cssText = "position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden";
    var i = document.createElement("input");
    i.type = "text"; i.name = "qv_website"; i.tabIndex = -1; i.autocomplete = "off";
    d.appendChild(i);
    form.appendChild(d);
  }
  function trapAll(root) {
    (root.querySelectorAll ? root.querySelectorAll("form") : []).forEach(trap);
    if (root.tagName === "FORM") trap(root);
  }
  function initTrap() {
    trapAll(document);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) trapAll(n); }); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initTrap); else initTrap();

  /* 4. Optional Cloudflare Turnstile CAPTCHA (only when a site key is set) */
  if (C.turnstileSiteKey) {
    var s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true; s.defer = true;
    s.onload = function () {
      var host = document.createElement("div");
      host.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:99999";
      document.body.appendChild(host);
      window.QV_CF_WIDGET = window.turnstile.render(host, {
        sitekey: C.turnstileSiteKey,
        appearance: "interaction-only",
        callback: function (t) { window.QV_CF_TOKEN = t; },
        "expired-callback": function () { window.QV_CF_TOKEN = ""; }
      });
    };
    document.head.appendChild(s);
  }
})();
