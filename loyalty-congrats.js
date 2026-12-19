/* ===================================================
   QORVIAN — LOYALTY REWARD GIFT BOX  (v2)
   Loaded on every storefront page. When a logged-in customer
   has a ready reward (5/5 stamps -> next item 70% off) and opens
   the website: a gift box drops in, shakes, bursts open with a
   beam of light, a 70% OFF coupon rises out with confetti, then
   we take them to My Account -> Loyalty.

   - Shows once per browser session.
   - Skipped on the profile page and on Checkout.
   Requires: data.js (KIVIX_READY, getCurrentCustomer).
=================================================== */
(function () {
  "use strict";

  var TARGET = "/Account/profile.html?tab=loyalty";
  var REDIRECT_MS = 7000; // counted AFTER the gift has opened
  var AUTO_OPEN_MS = 2400; // box opens by itself if nobody taps it
  var path = location.pathname.toLowerCase();
  if (path.indexOf("/account/") !== -1 || path.indexOf("/checkout/") !== -1)
    return;
  if (path.indexOf("/admin/") !== -1) return;

  var reduce =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function injectCSS() {
    if (document.getElementById("qv-lc-css")) return;
    var s = document.createElement("style");
    s.id = "qv-lc-css";
    s.textContent = [
      ".qv-lc{position:fixed;inset:0;z-index:99999;display:flex;padding:20px;overflow:auto;background:radial-gradient(ellipse at 50% 38%,rgba(255,255,255,.075),rgba(8,8,9,.96) 62%),#070708;backdrop-filter:blur(10px);opacity:0;transition:opacity .5s ease;font-family:'Poppins',system-ui,sans-serif;color:#fff}",
      ".qv-lc.show{opacity:1}",
      ".qv-lc *{box-sizing:border-box}",
      ".qv-lc canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5}",
      ".qv-lc-ember{position:fixed;bottom:-12px;border-radius:50%;background:rgba(255,255,255,.6);box-shadow:0 0 8px 1px rgba(255,255,255,.35);opacity:0;pointer-events:none;animation:qvLcRise linear infinite}",
      ".qv-lc-wrap{position:relative;width:min(430px,100%);margin:auto;text-align:center;z-index:2}",

      /* stage */
      ".qv-lc-stage{position:relative;height:350px;margin:0 auto}",
      ".qv-lc-rays{position:absolute;left:50%;top:50%;width:620px;height:620px;margin:-310px 0 0 -310px;border-radius:50%;opacity:0;transform:scale(.3);background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.085) 0 5deg,transparent 5deg 24deg);-webkit-mask-image:radial-gradient(circle,#000 0,transparent 62%);mask-image:radial-gradient(circle,#000 0,transparent 62%);transition:opacity 1s .1s ease,transform 1.2s .1s cubic-bezier(.16,1,.3,1);pointer-events:none}",
      ".qv-lc.open .qv-lc-rays{opacity:1;transform:scale(1);animation:qvLcSpin 30s linear infinite}",
      ".qv-lc-beam{position:absolute;left:50%;bottom:130px;width:130px;height:320px;margin-left:-65px;background:linear-gradient(to top,rgba(255,255,255,.55),rgba(255,255,255,.1) 50%,transparent);filter:blur(14px);transform-origin:50% 100%;transform:scaleY(0);opacity:0;border-radius:50% 50% 0 0}",
      ".qv-lc.open .qv-lc-beam{animation:qvLcBeam 1.6s .05s ease-out forwards}",
      ".qv-lc-ring{position:absolute;left:50%;bottom:120px;width:180px;height:180px;margin-left:-90px;border-radius:50%;border:2px solid rgba(255,255,255,.55);opacity:0;pointer-events:none}",
      ".qv-lc.open .qv-lc-ring{animation:qvLcRing 1.1s ease-out forwards}",
      ".qv-lc.open .qv-lc-ring.r2{animation-delay:.18s}",
      ".qv-lc-floor{position:absolute;left:50%;bottom:6px;width:240px;height:58px;margin-left:-120px;border-radius:50%;background:radial-gradient(ellipse,rgba(255,255,255,.14),rgba(255,255,255,.04) 55%,transparent 72%);filter:blur(6px);animation:qvLcFloor 2.4s ease-in-out infinite}",
      ".qv-lc-floor:after{content:'';position:absolute;left:50%;top:50%;width:150px;height:22px;margin:-11px 0 0 -75px;border-radius:50%;background:rgba(0,0,0,.7);filter:blur(5px)}",
      ".qv-lc.open .qv-lc-floor{animation:none;opacity:1;transform:scale(1.2)}",

      /* gift box: matte graphite + one orange ribbon */
      ".qv-lc-gift{position:absolute;left:50%;bottom:34px;width:164px;height:150px;margin-left:-82px;z-index:2;cursor:pointer;-webkit-tap-highlight-color:transparent;outline:0;animation:qvLcDrop 1s cubic-bezier(.3,1.45,.5,1) both;filter:drop-shadow(0 18px 20px rgba(0,0,0,.7))}",
      ".qv-lc-gift.shake{animation:qvLcShake .95s ease-in-out 2}",
      ".qv-lc.open .qv-lc-gift{cursor:default;animation:qvLcSquash .55s ease both}",
      ".qv-lc-body{position:absolute;left:9px;right:9px;bottom:0;height:106px;border-radius:5px 5px 14px 14px;background:linear-gradient(90deg,#161618 0,#232327 22%,#303035 46%,#26262a 66%,#161618 100%);z-index:2;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}",
      ".qv-lc-body:before{content:'';position:absolute;left:50%;top:0;bottom:0;width:26px;margin-left:-13px;background:linear-gradient(90deg,#d8402a,#ff6a52 35%,#ff523b 60%,#c9361f);box-shadow:-4px 0 8px rgba(0,0,0,.35),4px 0 8px rgba(0,0,0,.35)}",
      ".qv-lc-body:after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,255,255,.12) 0,rgba(255,255,255,0) 30%),linear-gradient(to top,rgba(0,0,0,.4),transparent 50%)}",
      ".qv-lc-inner{position:absolute;left:14px;right:14px;bottom:98px;height:20px;border-radius:50%;background:radial-gradient(ellipse,#fff,rgba(255,255,255,.55) 50%,rgba(255,255,255,0) 75%);z-index:1;opacity:0;filter:blur(3px)}",
      ".qv-lc.open .qv-lc-inner{opacity:1;transition:opacity .4s .1s}",
      ".qv-lc-lid{position:absolute;left:0;right:0;bottom:96px;height:40px;border-radius:8px;background:linear-gradient(90deg,#1a1a1d 0,#2b2b30 20%,#3a3a40 48%,#2d2d32 70%,#1a1a1d 100%);z-index:4;transform-origin:0 100%;transition:transform .9s cubic-bezier(.3,1.25,.4,1),opacity .5s .5s ease;box-shadow:0 10px 16px -6px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.2),inset 0 0 0 1px rgba(255,255,255,.06)}",
      ".qv-lc-lid:before{content:'';position:absolute;left:50%;top:0;bottom:0;width:30px;margin-left:-15px;background:linear-gradient(90deg,#d8402a,#ff6a52 35%,#ff523b 60%,#c9361f);box-shadow:-4px 0 8px rgba(0,0,0,.3),4px 0 8px rgba(0,0,0,.3)}",
      ".qv-lc-bow{position:absolute;left:50%;top:-6px;width:0;height:0;z-index:2}",
      ".qv-lc-bow i{position:absolute;top:-34px;width:44px;height:40px;border:8px solid #ff523b;border-radius:70% 70% 45% 45%;background:transparent;box-shadow:0 3px 6px rgba(0,0,0,.5),inset 0 0 5px rgba(120,20,5,.55)}",
      ".qv-lc-bow i:nth-child(1){left:-48px;transform:rotate(-24deg);transform-origin:100% 100%}",
      ".qv-lc-bow i:nth-child(2){left:4px;transform:rotate(24deg);transform-origin:0 100%}",
      ".qv-lc-bow b{position:absolute;left:-11px;top:-12px;width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff8a76,#ff523b 60%,#c9361f);box-shadow:0 3px 6px rgba(0,0,0,.5)}",
      ".qv-lc.open .qv-lc-lid{transform:translate(-90px,-150px) rotate(-38deg);opacity:0}",

      /* coupon: clean white ticket, red only on the number */
      ".qv-lc-coupon{position:absolute;left:50%;bottom:130px;width:240px;height:112px;margin-left:-120px;z-index:1;opacity:0;transform:translateY(50px) scale(.4) rotate(-8deg);filter:drop-shadow(0 18px 24px rgba(0,0,0,.6))}",
      ".qv-lc.open .qv-lc-coupon{animation:qvLcCoupon 1.1s .3s cubic-bezier(.16,1.35,.3,1) forwards,qvLcFloat 3.2s 1.5s ease-in-out infinite}",
      ".qv-lc-ticket{position:relative;width:100%;height:100%;overflow:hidden;border-radius:16px;background:linear-gradient(160deg,#ffffff,#ececef);color:#0b0b0c;display:flex;flex-direction:column;align-items:center;justify-content:center;-webkit-mask:radial-gradient(circle 12px at 0 50%,#0000 97%,#000) left/51% 100% no-repeat,radial-gradient(circle 12px at 100% 50%,#0000 97%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle 12px at 0 50%,#0000 97%,#000) left/51% 100% no-repeat,radial-gradient(circle 12px at 100% 50%,#0000 97%,#000) right/51% 100% no-repeat}",
      ".qv-lc-ticket:before{content:'';position:absolute;inset:7px;border:1.5px dashed rgba(0,0,0,.2);border-radius:11px;pointer-events:none}",
      ".qv-lc-ticket:after{content:'';position:absolute;top:-30%;bottom:-30%;left:-60%;width:36%;background:linear-gradient(100deg,transparent,rgba(0,0,0,.07),transparent);transform:skewX(-20deg)}",
      ".qv-lc.open .qv-lc-ticket:after{animation:qvLcShine 3s 1.4s ease-in-out infinite}",
      ".qv-lc-ticket small{font-size:9.5px;letter-spacing:.26em;text-transform:uppercase;color:#85858c;font-weight:600}",
      ".qv-lc-ticket strong{display:flex;align-items:baseline;gap:6px;font-family:'Bebas Neue','Poppins',sans-serif;font-weight:400;line-height:.95}",
      ".qv-lc-ticket strong .n{font-size:66px;letter-spacing:.01em;min-width:1.1ch;text-align:right;color:#ff523b}",
      ".qv-lc-ticket strong .p{font-size:36px;margin-left:-3px;color:#ff523b}",
      ".qv-lc-ticket strong .o{font-size:34px;color:#0b0b0c}",
      ".qv-lc-ticket em{font-style:normal;font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;color:#85858c}",

      /* sparkles */
      ".qv-lc-spark{position:absolute;background:#fff;clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);opacity:0;z-index:3;filter:drop-shadow(0 0 5px rgba(255,255,255,.7))}",
      ".qv-lc.open .qv-lc-spark{animation:qvLcTwinkle 1.8s ease-in-out infinite}",

      /* text */
      ".qv-lc-text{position:relative;min-height:262px}",
      ".qv-lc-hint{position:absolute;left:0;right:0;top:20px;font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#d8d8dd;font-weight:500;animation:qvLcBlink 1.5s ease-in-out infinite;transition:opacity .3s}",
      ".qv-lc-hint:before{content:'';display:block;width:34px;height:34px;margin:0 auto 12px;border-radius:50%;border:2px solid rgba(255,255,255,.7);animation:qvLcTap 1.5s ease-out infinite}",
      ".qv-lc.open .qv-lc-hint{opacity:0;animation:none}",
      ".qv-lc-content{opacity:0;transform:translateY(20px);visibility:hidden;transition:opacity .7s ease,transform .7s cubic-bezier(.16,1,.3,1)}",
      ".qv-lc.done .qv-lc-content{opacity:1;transform:none;visibility:visible}",
      ".qv-lc-eyebrow{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);font-size:10.5px;letter-spacing:.18em;text-transform:uppercase;color:#cfcfd5;font-weight:600}",
      ".qv-lc h2{font-family:'Bebas Neue','Poppins',sans-serif;font-weight:400;font-size:46px;line-height:1;margin:12px 0 8px;letter-spacing:.015em;color:#fff}",
      ".qv-lc h2 span{color:#ff523b}",
      ".qv-lc p{margin:0 auto 14px;max-width:340px;font-size:14px;line-height:1.6;color:#b9b9c0}",
      ".qv-lc p b{color:#fff}",
      ".qv-lc-stamps{display:flex;justify-content:center;gap:8px;margin-bottom:18px}",
      ".qv-lc-stamps i{width:26px;height:26px;border-radius:50%;background:#1d1d21;border:1px solid rgba(255,255,255,.16);display:grid;place-items:center;transform:scale(0)}",
      ".qv-lc-stamps i svg{width:13px;height:13px;stroke:#fff}",
      ".qv-lc-stamps i.g{background:#ff523b;border-color:#ff523b;color:#fff;font-size:9px;font-weight:700}",
      ".qv-lc.done .qv-lc-stamps i{animation:qvLcPop .55s cubic-bezier(.16,1.7,.3,1) forwards}",
      ".qv-lc-btn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;border:0;border-radius:999px;background:#ff523b;color:#fff;font:600 15px 'Poppins',sans-serif;padding:15px;cursor:pointer;box-shadow:0 10px 24px -12px rgba(255,82,59,.8);transition:transform .2s,background .2s}",
      ".qv-lc-btn:hover{transform:translateY(-2px);background:#e8412b}",
      ".qv-lc-btn svg{width:18px;height:18px;transition:transform .2s}",
      ".qv-lc-btn:hover svg{transform:translateX(4px)}",
      ".qv-lc-bar{height:3px;border-radius:3px;background:rgba(255,255,255,.1);margin-top:14px;overflow:hidden}",
      ".qv-lc-bar i{display:block;height:100%;width:0;background:#ff523b}",
      ".qv-lc.done .qv-lc-bar i{animation:qvLcBar " +
        REDIRECT_MS +
        "ms linear forwards}",
      ".qv-lc-skip{display:block;margin:14px auto 0;background:none;border:0;color:#8d8d94;font:500 12px 'Poppins',sans-serif;cursor:pointer;padding:6px 12px}",
      ".qv-lc-skip:hover{color:#fff}",

      /* ---------- keyframes ---------- */
      "@keyframes qvLcDrop{0%{transform:translateY(-480px) rotate(-10deg);opacity:0}55%{opacity:1}100%{transform:none;opacity:1}}",
      "@keyframes qvLcShake{0%,100%{transform:rotate(0)}12%{transform:rotate(-8deg) translateX(-5px)}28%{transform:rotate(8deg) translateX(5px)}44%{transform:rotate(-6deg) translateX(-3px)}60%{transform:rotate(5deg)}76%{transform:rotate(-2deg)}}",
      "@keyframes qvLcSquash{0%{transform:scale(1)}25%{transform:scale(1.1,.88)}55%{transform:scale(.96,1.06)}100%{transform:scale(1)}}",
      "@keyframes qvLcCoupon{0%{opacity:0;transform:translateY(50px) scale(.4) rotate(-8deg)}100%{opacity:1;transform:translateY(-118px) scale(1) rotate(-3deg)}}",
      "@keyframes qvLcFloat{0%,100%{transform:translateY(-118px) rotate(-3deg)}50%{transform:translateY(-128px) rotate(2deg)}}",
      "@keyframes qvLcBeam{0%{opacity:0;transform:scaleY(0)}25%{opacity:.95;transform:scaleY(1)}100%{opacity:.3;transform:scaleY(1)}}",
      "@keyframes qvLcRing{0%{opacity:.95;transform:scale(.2)}100%{opacity:0;transform:scale(3.4)}}",
      "@keyframes qvLcFloor{0%,100%{opacity:.7;transform:scale(1)}50%{opacity:1;transform:scale(1.1)}}",
      "@keyframes qvLcShine{0%{left:-60%}55%,100%{left:130%}}",
      "@keyframes qvLcSpin{to{transform:rotate(360deg)}}",
      "@keyframes qvLcTwinkle{0%,100%{opacity:0;transform:scale(.2) rotate(0)}50%{opacity:1;transform:scale(1) rotate(90deg)}}",
      "@keyframes qvLcBlink{0%,100%{opacity:.5}50%{opacity:1}}",
      "@keyframes qvLcTap{0%{transform:scale(.5);opacity:1}100%{transform:scale(1.6);opacity:0}}",
      "@keyframes qvLcPop{0%{transform:scale(0)}100%{transform:scale(1)}}",
      "@keyframes qvLcBar{to{width:100%}}",
      "@keyframes qvLcRise{0%{opacity:0;transform:translateY(0)}12%{opacity:.9}100%{opacity:0;transform:translateY(-105vh)}}",
      "@media (max-height:760px){.qv-lc-stamps{display:none}.qv-lc-text{min-height:222px}}",
      "@media (max-width:420px){.qv-lc h2{font-size:40px}.qv-lc-stage{transform:scale(.92)}}",
      "@media (prefers-reduced-motion:reduce){.qv-lc *,.qv-lc{animation-duration:.01s!important;animation-iteration-count:1!important;transition-duration:.01s!important}}",
    ].join("\n");
    document.head.appendChild(s);
  }

  /* ---------- confetti ---------- */
  function makeConfetti(canvas) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W,
      H,
      raf,
      stopped = false,
      running = false;
    function size() {
      W = canvas.width = innerWidth * dpr;
      H = canvas.height = innerHeight * dpr;
    }
    size();
    window.addEventListener("resize", size);
    var colors = [
      "#ffffff",
      "#ffffff",
      "#e6e6ea",
      "#bdbdc4",
      "#9a9aa2",
      "#ff523b",
    ];
    var parts = [];
    function burst(x, y, n, power) {
      if (reduce) return;
      power = power || 1;
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25;
        var v = (5 + Math.random() * 12) * dpr * power;
        parts.push({
          x: x,
          y: y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          w: (6 + Math.random() * 7) * dpr,
          h: (4 + Math.random() * 5) * dpr,
          r: Math.random() * 6,
          vr: (Math.random() - 0.5) * 0.45,
          round: Math.random() < 0.28,
          c: colors[(Math.random() * colors.length) | 0],
          life: 0,
        });
      }
      if (!running) {
        running = true;
        frame();
      }
    }
    function frame() {
      if (stopped) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.vy += 0.24 * dpr;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        p.life++;
        if (p.y > H + 40 || p.life > 280) {
          parts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.globalAlpha = Math.max(0, 1 - p.life / 280);
        ctx.fillStyle = p.c;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.h / 1.6, 0, 6.3);
          ctx.fill();
        } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (!parts.length) {
        running = false;
        ctx.clearRect(0, 0, W, H);
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    return {
      burst: burst,
      W: function () {
        return W;
      },
      H: function () {
        return H;
      },
      stop: function () {
        stopped = true;
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", size);
      },
    };
  }

  function countUp(el, to, dur) {
    if (reduce) {
      el.textContent = to;
      return;
    }
    var t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- popup ---------- */
  function show(customer) {
    injectCSS();
    var first = String(customer.firstName || customer.name || "")
      .trim()
      .split(" ")[0];
    var esc = function (s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[c];
      });
    };
    var tick =
      '<svg viewBox="0 0 24 24" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    var stamps = "";
    for (var i = 0; i < 5; i++)
      stamps +=
        '<i style="animation-delay:' + (0.25 + i * 0.1) + 's">' + tick + "</i>";
    stamps += '<i class="g" style="animation-delay:.8s">70%</i>';

    var embers = "";
    for (var e = 0; e < 16; e++) {
      var sz = 2 + Math.random() * 3;
      embers +=
        '<span class="qv-lc-ember" style="left:' +
        (Math.random() * 100).toFixed(1) +
        "%;width:" +
        sz.toFixed(1) +
        "px;height:" +
        sz.toFixed(1) +
        "px;animation-duration:" +
        (6 + Math.random() * 7).toFixed(1) +
        "s;animation-delay:" +
        (Math.random() * 6).toFixed(1) +
        's"></span>';
    }

    var ov = document.createElement("div");
    ov.className = "qv-lc";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Loyalty reward unlocked");
    ov.innerHTML =
      "<canvas></canvas>" +
      embers +
      '<div class="qv-lc-wrap">' +
      '<div class="qv-lc-stage">' +
      '<div class="qv-lc-rays"></div>' +
      '<div class="qv-lc-beam"></div>' +
      '<div class="qv-lc-ring"></div><div class="qv-lc-ring r2"></div>' +
      '<div class="qv-lc-floor"></div>' +
      '<span class="qv-lc-spark" style="left:12%;top:26%;width:16px;height:16px;animation-delay:.1s"></span>' +
      '<span class="qv-lc-spark" style="left:84%;top:18%;width:22px;height:22px;animation-delay:.5s"></span>' +
      '<span class="qv-lc-spark" style="left:20%;top:58%;width:11px;height:11px;animation-delay:.9s"></span>' +
      '<span class="qv-lc-spark" style="left:80%;top:52%;width:13px;height:13px;animation-delay:.3s"></span>' +
      '<span class="qv-lc-spark" style="left:34%;top:8%;width:10px;height:10px;animation-delay:1.1s"></span>' +
      '<span class="qv-lc-spark" style="left:66%;top:6%;width:12px;height:12px;animation-delay:.7s"></span>' +
      '<div class="qv-lc-coupon"><div class="qv-lc-ticket"><small>Loyalty reward</small>' +
      '<strong><span class="n">0</span><span class="p">%</span><span class="o">OFF</span></strong>' +
      "<em>On your next item</em></div></div>" +
      '<div class="qv-lc-gift" data-gift role="button" tabindex="0" aria-label="Open your gift">' +
      '<div class="qv-lc-inner"></div>' +
      '<div class="qv-lc-lid"><div class="qv-lc-bow"><i></i><i></i><b></b></div></div>' +
      '<div class="qv-lc-body"></div>' +
      "</div>" +
      "</div>" +
      '<div class="qv-lc-text">' +
      '<div class="qv-lc-hint">Tap the gift to open</div>' +
      '<div class="qv-lc-content">' +
      '<div class="qv-lc-eyebrow">&#9733; QORVIAN Loyalty &middot; 5 / 5 stamps</div>' +
      "<h2>Congratulations" +
      (first ? ", <span>" + esc(first) + "</span>" : "") +
      "!</h2>" +
      "<p>You collected all <b>5 stamps</b>. Your next item is <b>70% off</b> &mdash; tick the reward box at checkout.</p>" +
      '<div class="qv-lc-stamps">' +
      stamps +
      "</div>" +
      '<button type="button" class="qv-lc-btn" data-go>View my reward' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' +
      '<div class="qv-lc-bar"><i></i></div>' +
      "</div>" +
      "</div>" +
      '<button type="button" class="qv-lc-skip" data-skip>Maybe later</button>' +
      "</div>";
    document.body.appendChild(ov);
    document.body.style.overflow = "hidden";

    var confetti = makeConfetti(ov.querySelector("canvas"));
    var gift = ov.querySelector("[data-gift]");
    var num = ov.querySelector(".qv-lc-ticket .n");
    var opened = false,
      redirectTimer,
      autoTimer,
      shakeTimer,
      doneTimer,
      numTimer;

    requestAnimationFrame(function () {
      ov.classList.add("show");
    });
    shakeTimer = setTimeout(
      function () {
        gift.classList.add("shake");
      },
      reduce ? 0 : 1150,
    );
    autoTimer = setTimeout(openGift, reduce ? 300 : AUTO_OPEN_MS);

    function openGift() {
      if (opened) return;
      opened = true;
      clearTimeout(autoTimer);
      clearTimeout(shakeTimer);
      gift.classList.remove("shake");
      ov.classList.add("open");
      var r = gift.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var cx = (r.left + r.width / 2) * dpr,
        cy = (r.top + 6) * dpr;
      confetti.burst(cx, cy, 150, 1);
      setTimeout(function () {
        confetti.burst(cx, cy, 90, 1.15);
      }, 380);
      setTimeout(function () {
        confetti.burst(confetti.W() * 0.12, confetti.H() * 0.75, 50, 1.3);
        confetti.burst(confetti.W() * 0.88, confetti.H() * 0.75, 50, 1.3);
      }, 800);
      numTimer = setTimeout(
        function () {
          countUp(num, 70, 1000);
        },
        reduce ? 0 : 450,
      );
      doneTimer = setTimeout(
        function () {
          ov.classList.add("done");
          redirectTimer = setTimeout(go, REDIRECT_MS);
        },
        reduce ? 100 : 1500,
      );
    }
    function close() {
      clearTimeout(redirectTimer);
      clearTimeout(autoTimer);
      clearTimeout(shakeTimer);
      clearTimeout(doneTimer);
      clearTimeout(numTimer);
      confetti.stop();
      ov.classList.remove("show");
      document.body.style.overflow = "";
      setTimeout(function () {
        ov.remove();
      }, 500);
      document.removeEventListener("keydown", onKey);
    }
    function go() {
      clearTimeout(redirectTimer);
      location.href = TARGET;
    }
    function onKey(e) {
      if (e.key === "Escape") close();
      else if (
        (e.key === "Enter" || e.key === " ") &&
        document.activeElement === gift
      ) {
        e.preventDefault();
        openGift();
      }
    }
    document.addEventListener("keydown", onKey);
    gift.addEventListener("click", openGift);
    ov.querySelector("[data-go]").addEventListener("click", go);
    ov.querySelector("[data-skip]").addEventListener("click", close);
  }

  /* ---------- trigger ---------- */
  async function init() {
    try {
      if (typeof KIVIX_READY !== "undefined") await KIVIX_READY;
      var c =
        typeof getCurrentCustomer === "function" ? getCurrentCustomer() : null;
      if (!c || !c.loyaltyRewardReady) return;
      var key = "qv_loyalty_congrats_" + (c.id || c._id || "me");
      try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
      } catch (e) {}
      show(c);
    } catch (e) {
      /* never break the page */
    }
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
