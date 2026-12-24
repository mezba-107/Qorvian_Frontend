/* ===================================================
   QORVIAN — TOP TICKER BAR
   Builds the scrolling strip above the header from what the
   admin set in Admin -> Homepage -> Top Ticker Bar.

   - Shows the last saved text instantly (cached), then refreshes.
   - The hard-coded HTML stays as a fallback if the API is down.
   - Admin can switch the bar off, change/add/remove items and speed.
   Requires: data.js (apiPublic, KIVIX_READY) — loaded later on the page.
=================================================== */
(function () {
  "use strict";
  var marquee = document.querySelector(".marquee");
  if (!marquee) return;
  var track = marquee.querySelector(".marquee-track");
  if (!track) return;

  var CACHE_KEY = "qv_ticker_v1";
  var SPEEDS = { slow: 40, normal: 65, fast: 100 }; // pixels per second
  var current = null;

  // keep the "x" separator after the very last item too, so the loop is seamless
  var st = document.createElement("style");
  st.textContent =
    '.marquee .marquee-track span:last-child::after{content:"\\2715"}';
  document.head.appendChild(st);

  function build(cfg) {
    var items = (cfg.items || [])
      .map(function (s) {
        return String(s || "").trim();
      })
      .filter(Boolean);
    if (items.join('|') === 'Headphones|Smart Watches|Power Banks|Gaming Gear|Chargers|Speakers') {
      items = ['Cash on Delivery Available','Trusted Shopping','Best Price','All Over Bangladesh Delivery'];
    }
    if (!items.length) return;

    var gap = parseFloat(getComputedStyle(track).columnGap) || 40;
    track.style.paddingRight = gap + "px";
    track.style.animation = "none";

    function fill(sets) {
      track.textContent = "";
      for (var n = 0; n < sets; n++) {
        items.forEach(function (text) {
          var span = document.createElement("span");
          span.textContent = text;
          track.appendChild(span);
        });
      }
    }

    fill(1);
    var one = track.offsetWidth || 1; // one set + trailing gap
    var copies = Math.max(1, Math.ceil(window.innerWidth / one));
    fill(copies * 2);

    var pxPerSec = SPEEDS[cfg.speed] || SPEEDS.normal;
    track.style.animation = "";
    track.style.animationDuration =
      ((one * copies) / pxPerSec).toFixed(2) + "s";
  }

  function apply(cfg) {
    if (!cfg) return;
    current = cfg;
    if (cfg.active === false) {
      marquee.style.display = "none";
      return;
    }
    marquee.style.display = "";
    build(cfg);
  }

  // 1) cached copy -> no flash of old text on repeat visits
  try {
    var cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (cached) apply(cached);
  } catch (e) {}

  // 2) fresh copy from the server
  function refresh() {
    (async function () {
      try {
        if (typeof KIVIX_READY !== "undefined") await KIVIX_READY;
        if (typeof apiPublic !== "function") return;
        var cfg = await apiPublic("/ticker");
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(cfg));
        } catch (e) {}
        apply(cfg);
      } catch (e) {
        /* keep whatever is showing */
      }
    })();
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", refresh);
  else refresh();

  var t;
  window.addEventListener("resize", function () {
    clearTimeout(t);
    t = setTimeout(function () {
      if (current && current.active !== false) build(current);
    }, 200);
  });
})();
