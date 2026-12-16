/* ===================================================
   QORVIAN — skeleton loader controller

   - On page load, shows a full-screen skeleton that
     matches the current page (home / collection /
     product / checkout / account) until the page's
     first API calls finish.
   - After that, later API calls (add to cart, place
     order, filters...) only show a thin red progress
     bar at the top — the page never blanks out.

   apiRequest() in data.js already calls
   window.showLoading() / window.hideLoading(), so no
   per-page wiring is needed.
=================================================== */

(function () {
  const SETTLE_DELAY = 150; // ms — wait for chained requests before hiding
  const MIN_VISIBLE = 400; // ms — avoid a one-frame flash
  const NO_REQUEST_GRACE = 800; // ms after window load — page with no API calls
  const LOGIN_GRACE = 500; // ms — login page: short skeleton flash, then the form
  const HARD_TIMEOUT = 10000; // ms — never keep the skeleton forever

  let pending = 0;
  let requestsSeen = 0;
  let initial = true; // true until the first skeleton has been dismissed
  let shownAt = 0;
  let settleTimer = null;
  let overlayEl = null;
  let barEl = null;
  let barTimer = null;

  /* ---------- skeleton markup ---------- */
  const b = (cls, style) =>
    '<span class="ksk ' + cls + '"' + (style ? ' style="' + style + '"' : "") + "></span>";

  function header() {
    return (
      '<div class="ksk-header ksk-dark"><div class="ksk-container">' +
      '<img src="/assets/logo-full-light.png" alt="" />' +
      '<div class="ksk-nav">' +
      b("h10 pill", "width:52px") + b("h10 pill", "width:74px") + b("h10 pill", "width:48px") +
      b("h10 pill", "width:60px") + b("h10 pill", "width:68px") +
      "</div>" +
      '<div class="ksk-actions">' +
      b("round", "width:36px;height:36px") + b("round", "width:36px;height:36px") +
      b("round", "width:36px;height:36px") +
      "</div></div></div>"
    );
  }

  function pcard(i) {
    return (
      '<div class="ksk-pcard ksk-in" style="--i:' + i + '">' +
      '<div class="ksk-pimg">' + b("badge pill") + b("heart round") + '<span class="gadget ksk"></span></div>' +
      '<div class="ksk-pbody">' + b("h14 w75") + b("h10 w45") +
      '<div class="ksk-prow">' + b("h18 w35") + b("round", "width:38px;height:38px") + "</div></div></div>"
    );
  }
  function cards(n, cols) {
    let h = '<div class="ksk-grid cols-' + cols + '">';
    for (let i = 0; i < n; i++) h += pcard(i);
    return h + "</div>";
  }
  function sectionHead() {
    return (
      '<div class="ksk-head"><div class="ksk-stack" style="gap:12px;width:min(340px,60%)">' +
      b("h32 w100") + b("h10 w60") + "</div>" + b("h14 pill", "width:70px") + "</div>"
    );
  }
  function pageHero() {
    return (
      '<div class="ksk-page-hero"><div class="ksk-container"><div class="ksk-stack" style="gap:12px">' +
      b("h10 pill", "width:90px") + b("h32", "width:min(300px,70%)") + b("h12 w45") +
      "</div></div></div>"
    );
  }
  function trust() {
    let h = '<div class="ksk-trust"><div class="ksk-container">';
    for (let i = 0; i < 4; i++)
      h +=
        '<div class="ksk-trust-item">' + b("round", "width:40px;height:40px;flex:none") +
        '<div class="txt">' + b("h10 w75") + b("h8 w45") + "</div></div>";
    return h + "</div></div>";
  }

  /* ---------- admin skeleton ---------- */
  function adminShell(content) {
    const items = [1, 0, 0, 0, 0, 0, 0, 0, 0];
    let nav = "";
    items.forEach(function (a, i) {
      nav +=
        '<div class="ksk-anav-item' + (a ? " active" : "") + '">' +
        b("", "width:18px;height:18px;border-radius:5px;flex:none") +
        b("h10 pill", "width:" + (58 + ((i * 17) % 40)) + "px") + "</div>";
    });
    return (
      '<div class="ksk-admin">' +
      '<div class="ksk-asidebar ksk-dark">' +
      '<div class="brand"><img src="/assets/logo-full-light.png" alt="" />' + b("h8 pill", "width:84px") + "</div>" +
      '<div class="ksk-anav">' + nav + "</div>" +
      '<div class="ksk-asidebar-foot">' + b("round", "width:38px;height:38px;flex:none") +
      '<div class="ksk-stack" style="gap:8px;flex:1">' + b("h10 w75") + b("h8 w45") + "</div></div></div>" +
      '<div class="ksk-amain">' +
      '<div class="ksk-atopbar"><div class="left">' +
      b("burger", "width:36px;height:36px;border-radius:8px;flex:none") +
      '<div class="ksk-stack" style="gap:8px">' + b("h18", "width:150px") + b("h10", "width:210px") + "</div></div>" +
      b("h32 pill", "width:110px") + "</div>" +
      '<div class="ksk-acontent">' + content + "</div></div></div>"
    );
  }
  function aHead(withSearch) {
    return (
      '<div class="ksk-apanel-head">' + b("h18", "width:170px") +
      '<div class="tools">' + (withSearch ? b("h32 pill", "width:200px") : "") + b("h32 pill", "width:110px") + "</div></div>"
    );
  }
  function aRows(n, thumb) {
    let h =
      '<div class="ksk-trow head">' + b("h8 pill", "width:60px") + b("h8 pill", "width:50px") +
      b("h8 pill", "width:50px") + b("h8 pill", "width:50px") + b("h8 pill", "width:44px") + "</div>";
    for (let i = 0; i < n; i++)
      h +=
        '<div class="ksk-trow ksk-in" style="--i:' + i + '">' +
        '<div class="first">' + (thumb ? b("", "width:46px;height:46px;border-radius:10px;flex:none") : "") +
        '<div class="txt">' + b("h12 w75") + b("h8 w45") + "</div></div>" +
        b("h10 w60") + b("h10 w45") + b("h10 w60") + b("h22 pill", "width:74px") + "</div>";
    return h;
  }
  function aPanel(rows, thumb, search) {
    return '<div class="ksk-apanel">' + aHead(search) + aRows(rows, thumb) + "</div>";
  }
  function aStats() {
    let h = '<div class="ksk-astats">';
    for (let i = 0; i < 4; i++)
      h +=
        '<div class="ksk-astat ksk-in" style="--i:' + i + '"><div class="top">' + b("h10", "width:80px") +
        b("round", "width:34px;height:34px") + "</div>" + b("h32", "width:90px") + b("h8", "width:120px") + "</div>";
    return h + "</div>";
  }

  const layouts = {
    adminLogin: function () {
      const field = function () {
        return '<div class="ksk-stack" style="gap:10px">' + b("h10 pill", "width:56px") + b("h52", "border-radius:12px") + "</div>";
      };
      return (
        '<div class="ksk-login"><div class="ksk-login-card ksk-in">' +
        '<div class="ksk-login-logo"><img src="/assets/logo-full-dark.png" alt="" />' + b("h8 pill", "width:90px") + "</div>" +
        b("h22", "width:70%;margin:0 auto 4px") +
        field() + field() + b("h52 pill", "width:100%;margin-top:6px") +
        "</div></div>"
      );
    },
    adminDash: function () {
      return adminShell(aStats() + aPanel(6, false, false));
    },
    adminTable: function () {
      return adminShell(aPanel(8, true, true));
    },
    adminAdmins: function () {
      return adminShell(aPanel(3, true, false) + aPanel(4, true, true));
    },
    adminHome: function () {
      let cards = "";
      for (let i = 0; i < 3; i++)
        cards +=
          '<div class="ksk-aslide ksk-in" style="--i:' + i + '">' + b("img") +
          '<div class="body">' + b("h12 w75") + b("h8 w45") +
          '<div class="ksk-row">' + b("h32 pill", "width:70px") + b("h32 pill", "width:70px") + "</div></div></div>";
      return adminShell('<div class="ksk-apanel">' + aHead(false) + '<div class="ksk-aslides">' + cards + "</div></div>");
    },
    adminOffers: function () {
      return adminShell(
        '<div class="ksk-apanel">' + aHead(false) +
        '<div class="ksk-aform">' + b("h44") + b("h44") + b("h44") + b("h44") + "</div>" +
        b("h44 pill", "width:150px;margin-top:18px") + "</div>" +
        aPanel(3, true, false)
      );
    },
    home: function () {
      return (
        '<div class="ksk-hero ksk-dark"><span class="ksk ksk-hero-gadget"></span>' +
        '<div class="ksk-container"><div class="ksk-hero-copy">' +
        b("h22 accent pill", "width:140px") +
        b("h52 w100") + b("h52 w75") +
        '<div class="ksk-stack" style="gap:10px;margin-top:8px">' + b("h12 w100") + b("h12 w60") + "</div>" +
        '<div class="ksk-chips">' +
        b("h32 pill", "width:130px") + b("h32 pill", "width:120px") + b("h32 pill", "width:110px") +
        "</div>" +
        '<div class="ksk-row" style="margin-top:14px">' +
        b("h52 pill accent", "width:170px") + b("h52 pill", "width:150px") +
        "</div></div></div></div>" +
        trust() +
        '<div class="ksk-container">' + sectionHead() + cards(4, 4) + "</div>"
      );
    },
    products: function () {
      return (
        pageHero() +
        '<div class="ksk-container ksk-body">' +
        '<div class="ksk-filter">' +
        b("h44 pill", "width:96px") + b("h44 pill", "width:110px") + b("h44 pill", "width:90px") + b("h44 pill", "width:104px") +
        "</div>" +
        cards(8, 4) +
        "</div>"
      );
    },
    pdp: function () {
      return (
        '<div class="ksk-container ksk-body">' +
        '<div class="ksk-row" style="margin-bottom:26px">' + b("h10 pill", "width:50px") + b("h10 pill", "width:70px") + b("h10 pill", "width:120px") + "</div>" +
        '<div class="ksk-split">' +
        '<div class="ksk-gallery"><div class="ksk-thumbs">' + b("") + b("") + b("") + b("") + "</div>" +
        '<div class="main"><span class="gadget ksk"></span></div></div>' +
        '<div class="ksk-stack">' +
        b("h22 accent pill", "width:90px") + b("h32 w75") + b("h22 w35") +
        '<div class="ksk-stack" style="gap:10px;margin:6px 0">' + b("h12 w100") + b("h12 w100") + b("h12 w60") + "</div>" +
        b("h12 pill", "width:70px;margin-top:6px") +
        '<div class="ksk-sizes">' + b("") + b("") + b("") + b("") + b("") + b("") + "</div>" +
        '<div class="ksk-row" style="margin-top:14px">' + b("h52 pill", "flex:1") + b("round", "width:52px;height:52px") + "</div>" +
        "</div></div></div>"
      );
    },
    checkout: function () {
      const line = function () {
        return (
          '<div class="ksk-row">' + b("", "width:72px;height:72px;border-radius:12px;flex:none") +
          '<div class="ksk-stack" style="flex:1;gap:10px">' + b("h12 w75") + b("h10 w35") + "</div>" + b("h12", "width:50px") + "</div>"
        );
      };
      return (
        pageHero() +
        '<div class="ksk-container ksk-body"><div class="ksk-split checkout">' +
        '<div class="ksk-panel ksk-stack">' +
        b("h22 w35") + b("h52 w100") + b("h52 w100") +
        '<div class="ksk-row">' + b("h52", "flex:1") + b("h52", "flex:1") + "</div>" +
        b("h52 w100") + b("h22 w35", "margin-top:10px") + b("h52 w100") +
        "</div>" +
        '<div class="ksk-panel ksk-stack">' +
        b("h22 w45") + line() + line() +
        b("h12 w100", "margin-top:6px") + b("h12 w100") + b("h52 pill w100") +
        "</div></div></div>"
      );
    },
    account: function () {
      return (
        pageHero() +
        '<div class="ksk-container ksk-body"><div class="ksk-split account">' +
        '<div class="ksk-panel ksk-stack">' +
        '<div class="ksk-row">' + b("round", "width:52px;height:52px;flex:none") +
        '<div class="ksk-stack" style="flex:1;gap:8px">' + b("h12 w75") + b("h10 w45") + "</div></div>" +
        b("h44 w100", "margin-top:8px") + b("h44 w100") + b("h44 w100") + b("h44 w100") +
        "</div>" +
        '<div class="ksk-panel ksk-stack">' +
        b("h22 w35") + b("h52 w100") + b("h52 w100") +
        '<div class="ksk-row">' + b("h52", "flex:1") + b("h52", "flex:1") + "</div>" +
        b("h52 pill", "width:190px;margin-top:8px") +
        "</div></div></div>"
      );
    },
  };

  function pageType() {
    let p = "";
    try {
      p = decodeURIComponent(location.pathname).toLowerCase();
    } catch (e) {
      p = location.pathname.toLowerCase();
    }
    if (p.indexOf("/admin") !== -1) {
      if (p.indexOf("login") !== -1) return "adminLogin";
      if (p.indexOf("homepage") !== -1) return "adminHome";
      if (p.indexOf("offers") !== -1) return "adminOffers";
      if (p.indexOf("admins") !== -1) return "adminAdmins";
      if (/(products|orders|preorders|reviews|coupons)/.test(p)) return "adminTable";
      return "adminDash";
    }
    if (p.indexOf("product details") !== -1) return "pdp";
    if (p.indexOf("/products/") !== -1) return "products";
    if (p.indexOf("checkout") !== -1) return "checkout";
    if (p.indexOf("/account/") !== -1 || p.indexOf("profile") !== -1) return "account";
    return "home";
  }

  /* ---------- overlay / bar ---------- */
  function ensureOverlay() {
    if (overlayEl) return overlayEl;
    overlayEl = document.createElement("div");
    overlayEl.id = "kivix-skeleton";
    overlayEl.setAttribute("role", "status");
    overlayEl.setAttribute("aria-label", "Loading");
    const t = pageType();
    overlayEl.innerHTML = (t.indexOf("admin") === 0 ? "" : header()) + layouts[t]();
    document.body.appendChild(overlayEl);
    return overlayEl;
  }

  function ensureBar() {
    if (barEl) return barEl;
    barEl = document.createElement("div");
    barEl.id = "kivix-topbar";
    document.body.appendChild(barEl);
    return barEl;
  }

  function revealSkeleton() {
    ensureOverlay().classList.add("is-visible");
    document.documentElement.classList.add("ksk-lock");
    shownAt = Date.now();
  }

  function dismissSkeleton() {
    initial = false;
    if (overlayEl) overlayEl.classList.remove("is-visible");
    document.documentElement.classList.remove("ksk-lock");
  }

  function barStart() {
    const el = ensureBar();
    clearTimeout(barTimer);
    el.classList.remove("is-done");
    void el.offsetWidth; // restart animation
    el.classList.add("is-running");
  }

  function barDone() {
    if (!barEl) return;
    barEl.classList.remove("is-running");
    barEl.classList.add("is-done");
    barTimer = setTimeout(function () {
      barEl.classList.remove("is-done");
    }, 600);
  }

  /* ---------- request counter (called by data.js) ---------- */
  function showLoading() {
    pending++;
    requestsSeen++;
    clearTimeout(settleTimer);
    settleTimer = null;
    if (!initial && pending === 1) barStart();
  }

  function hideLoading() {
    pending = Math.max(0, pending - 1);
    if (pending > 0) return;

    if (!initial) {
      barDone();
      return;
    }
    // first load: wait a moment in case the page fires a follow-up request
    clearTimeout(settleTimer);
    settleTimer = setTimeout(function () {
      settleTimer = null;
      if (pending !== 0) return;
      const wait = Math.max(0, MIN_VISIBLE - (Date.now() - shownAt));
      setTimeout(function () {
        if (pending === 0) dismissSkeleton();
      }, wait);
    }, SETTLE_DELAY);
  }

  /* ---------- boot ---------- */
  function boot() {
    revealSkeleton();

    // page that never calls the API: don't keep the skeleton up
    window.addEventListener("load", function () {
      setTimeout(function () {
        if (initial && requestsSeen === 0) dismissSkeleton();
      }, pageType() === "adminLogin" ? LOGIN_GRACE : NO_REQUEST_GRACE);
    });
    // safety net
    setTimeout(function () {
      if (initial) dismissSkeleton();
    }, HARD_TIMEOUT);
  }

  // Script sits in <head>, so wait for <body> to exist and show the
  // skeleton right away — before the real page paints.
  if (document.body) boot();
  else {
    const mo = new MutationObserver(function () {
      if (document.body) {
        mo.disconnect();
        boot();
      }
    });
    mo.observe(document.documentElement, { childList: true });
  }

  window.showLoading = showLoading;
  window.hideLoading = hideLoading;
})();
