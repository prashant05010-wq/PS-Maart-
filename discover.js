/* PS Maart - discover.js (Phase 2: product discovery)
   products.html aur product.html par chalta hai. Purane functions (card, add, toggleWishlist,
   renderProducts, loadProductsFromSupabase) ko "wrap" karta hai: pehle asli function chalta hai,
   phir sirf dikhawat badhta hai. Koi nayi table nahi, koi write nahi, approval/variants/cart/checkout ko chhua nahi.
   Koi error aaye to chup-chaap ruk jata hai aur site pehle jaisi chalti hai. */
(function () {
  "use strict";
  var d = document, root = d.documentElement, w = window;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function mq(q) { try { return !!(w.matchMedia && w.matchMedia(q).matches); } catch (e) { return false; } }
  function ready(fn) { if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", fn); else fn(); }
  var canHover = mq("(hover: hover) and (pointer: fine)");
  var isList = !!($("#products") && $("#sort"));
  var isDetail = !!$("#detail");
  if (!isList && !isDetail) return;
  root.classList.add("dc-js");

  /* ---------- toast ---------- */
  var toastEl, toastT;
  function toast(msg, link) {
    try {
      if (!toastEl) {
        toastEl = d.createElement("div"); toastEl.className = "dc-toast";
        toastEl.setAttribute("role", "status"); toastEl.setAttribute("aria-live", "polite");
        d.body.appendChild(toastEl);
      }
      toastEl.textContent = "";
      var s = d.createElement("span"); s.textContent = msg; toastEl.appendChild(s);
      if (link) { var a = d.createElement("a"); a.href = link.href; a.textContent = link.text; toastEl.appendChild(a); }
      toastEl.classList.remove("dc-show"); void toastEl.offsetWidth; toastEl.classList.add("dc-show");
      clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("dc-show"); }, 2800);
    } catch (e) {}
  }

  /* ---------- wishlist hearts (browser mein save, purani key "wishlist") ---------- */
  function wl() { try { var a = JSON.parse(localStorage.getItem("wishlist") || "[]"); return Array.isArray(a) ? a.map(String) : []; } catch (e) { return []; } }
  if (typeof w.syncWishlistHearts === "function") {
    /* purana version har 80ms par khud ko dobara chalata rehta tha; ye sirf tab text badalta hai jab zaroorat ho */
    w.syncWishlistHearts = function () {
      var list = wl();
      $$('button[onclick*="toggleWishlist"]').forEach(function (b) {
        var m = (b.getAttribute("onclick") || "").match(/toggleWishlist\('([^']+)'/);
        if (!m) return;
        var on = list.indexOf(m[1]) > -1, t = on ? "\u2665" : "\u2661";
        if (b.textContent !== t) b.textContent = t;
        b.classList.toggle("dc-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    };
  }
  if (typeof w.toggleWishlist === "function") {
    var _tw = w.toggleWishlist;
    w.toggleWishlist = function (id, btn) {
      var r = _tw.apply(this, arguments);
      try {
        if (w.syncWishlistHearts) w.syncWishlistHearts();
        if (btn) {
          btn.classList.remove("dc-pop"); void btn.offsetWidth; btn.classList.add("dc-pop");
          var on = btn.textContent.trim() === "\u2665";
          toast(on ? "Saved to wishlist" : "Removed from wishlist", on ? { href: "wishlist.html", text: "View" } : null);
        }
      } catch (e) {}
      return r;
    };
  }

  /* ---------- add to cart feedback (asli add() waisa hi chalta hai; sirf alert ki jagah toast) ---------- */
  if (typeof w.add === "function" && !w.add.__dc) {
    var _add = w.add;
    var wrapped = function () {
      var realAlert = w.alert, msg = null, btn = null;
      try { var ev = w.event; btn = ev && ev.target && ev.target.closest ? ev.target.closest("button") : null; } catch (e) {}
      w.alert = function (m) { msg = String(m == null ? "" : m); };
      var ret;
      try { ret = _add.apply(this, arguments); } finally { w.alert = realAlert; }
      try {
        if (msg !== null) {
          if (/added to cart/i.test(msg)) {
            toast("Added to cart", { href: "cart.html", text: "View cart" });
            $$("#count").forEach(function (e) { e.classList.remove("dc-bump"); void e.offsetWidth; e.classList.add("dc-bump"); });
            if (btn && btn.classList.contains("cart-btn")) {
              if (!btn.__dcOrig) btn.__dcOrig = btn.innerHTML;
              btn.textContent = "\u2713 Added"; btn.classList.add("dc-added");
              clearTimeout(btn.__dcT);
              btn.__dcT = setTimeout(function () { btn.innerHTML = btn.__dcOrig; btn.__dcOrig = null; btn.classList.remove("dc-added"); }, 1600);
            }
          } else { realAlert.call(w, msg); }
        }
      } catch (e) {}
      return ret;
    };
    wrapped.__dc = 1; w.add = wrapped;
  }

  /* ======================= products.html ======================= */
  if (isList) {
    var GS = {};   /* group_id -> sab variants ka total stock (sirf padhna) */
    function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
    function pct(p) { var o = num(p.old_price), n = num(p.price); return (o > n && n > 0) ? Math.round((o - n) / o * 100) : 0; }
    function groupKey(p) { return p && p.group_id != null && p.group_id !== "" ? String(p.group_id) : null; }
    function isOut(p) {
      var g = groupKey(p);
      if (g) return GS.hasOwnProperty(g) ? GS[g] <= 0 : false;   /* grouped aur pata nahi => hide/label mat karo */
      return num(p.stock) <= 0;
    }
    function opt(id) { var e = d.getElementById(id); return !!(e && e.checked); }

    async function loadGroupStock(list) {
      try {
        if (typeof supabaseClient === "undefined") return;
        var need = [], seen = {};
        list.forEach(function (p) { var g = groupKey(p); if (g && !GS.hasOwnProperty(g) && !seen[g]) { seen[g] = 1; need.push(g); } });
        for (var i = 0; i < need.length; i += 40) {
          var chunk = need.slice(i, i + 40);
          var res = await supabaseClient.from("products").select("group_id,stock").eq("status", "approved").in("group_id", chunk);
          if (res.error || !res.data) continue;
          var tot = {}; res.data.forEach(function (r) { var g = String(r.group_id); tot[g] = (tot[g] || 0) + num(r.stock); });
          chunk.forEach(function (g) { if (tot.hasOwnProperty(g)) GS[g] = tot[g]; });
        }
      } catch (e) {}
    }

    /* list: extra filters (In stock / On offer) + naye sort (Newest / Biggest discount) */
    if (typeof w.loadProductsFromSupabase === "function") {
      var _load = w.loadProductsFromSupabase;
      w.loadProductsFromSupabase = async function () {
        var list = await _load.apply(this, arguments);
        try {
          if (!Array.isArray(list) || !list.length) return list;
          await loadGroupStock(list);
          var sv = ($("#sort") || {}).value, wantStock = opt("dcStock"), wantOffer = opt("dcOffer");
          var out = list.filter(function (p) {
            if (wantStock && isOut(p)) return false;
            if (wantOffer && pct(p) <= 0) return false;
            return true;
          });
          if (sv === "new" || sv === "discount") {
            var rows = out.map(function (p, i) { return { p: p, i: i, k: sv === "new" ? (Date.parse(p.created_at) || 0) : pct(p) }; });
            rows.sort(function (a, b) { return (b.k - a.k) || (a.i - b.i); });
            out = rows.map(function (r) { return r.p; });
          }
          return out;
        } catch (e) { return list; }
      };
    }

    /* card: availability, photo fade-in, doosri photo (hover). "N% off" home-extra.js pehle se dikhata hai */
    function esc(v) { try { return typeof w.psEsc === "function" ? w.psEsc(v) : String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); } catch (e) { return ""; } }
    function enhance(html, p) {
      var hasImg = /<img\b/.test(html);
      var altSrc = "";
      if (hasImg && canHover && typeof w.psImages === "function") {
        try { var im = w.psImages(p) || []; for (var i = 0; i < im.length; i++) { if (im[i] && im[i] !== p.image_url) { altSrc = im[i]; break; } } } catch (e) {}
      }
      html = html.replace('<div class="pic">', '<div class="pic' + (hasImg ? " dc-img" : "") + '">');
      if (hasImg) {
        html = html.replace(/<img\b([^>]*?)>/, function (m, a) {
          var h = '<img' + a + ' onload="this.className+=\' dc-ld\';this.parentNode.className+=\' dc-done\'" onerror="this.className+=\' dc-ld\';this.parentNode.className+=\' dc-done\'">';
          if (altSrc) h += '<img class="dc-alt" src="' + esc(altSrc) + '" alt="" loading="lazy" decoding="async">';
          return h;
        });
      }
      var out = isOut(p), n = num(p.stock), g = groupKey(p);
      if (out) {
        html = html.replace('<article class="product"', '<article class="product dc-out"');
        html = html.replace(/(<div class="pic[^"]*">)/, '$1<span class="dc-oos">Out of stock</span>');
      }
      if (!out && !g && n > 0 && n <= 5) {
        html = html.replace(/(<\/div>)(<\/div><\/a><\/article>\s*)$/, function (m, a, b) { return a + '<div class="dc-low">Only ' + n + ' left</div>' + b; });
      }
      return html;
    }
    if (typeof w.card === "function") {
      var _card = w.card;
      w.card = function (p) {
        var html = _card.apply(this, arguments);
        try { return enhance(html, p); } catch (e) { return html; }
      };
    }

    /* chips + filter count */
    function updateChips() {
      var box = $("#dcChips"); if (!box) return;
      box.textContent = "";
      var items = [];
      $$(".price-filter:checked").forEach(function (c) { items.push({ t: c.parentNode.textContent.trim(), off: function () { c.checked = false; } }); });
      [["dcStock", "In stock only"], ["dcOffer", "On offer"]].forEach(function (x) { var e = d.getElementById(x[0]); if (e && e.checked) items.push({ t: x[1], off: function () { e.checked = false; } }); });
      items.forEach(function (it) {
        var b = d.createElement("button"); b.type = "button"; b.className = "dc-chip"; b.setAttribute("aria-label", "Remove filter " + it.t);
        b.appendChild(d.createTextNode(it.t + " ")); var x = d.createElement("b"); x.textContent = "\u00d7"; b.appendChild(x);
        b.addEventListener("click", function () { it.off(); w.renderProducts(); });
        box.appendChild(b);
      });
      if (items.length > 1) {
        var c = d.createElement("button"); c.type = "button"; c.className = "dc-chip all"; c.textContent = "Clear all";
        c.addEventListener("click", clearAll); box.appendChild(c);
      }
      var badge = $(".dc-filter-btn i"); if (badge) badge.textContent = items.length ? String(items.length) : "";
    }
    function clearAll() {
      $$(".price-filter").forEach(function (c) { c.checked = false; });
      ["dcStock", "dcOffer"].forEach(function (id) { var e = d.getElementById(id); if (e) e.checked = false; });
      w.renderProducts();
    }
    if (typeof w.renderProducts === "function") {
      var _rp = w.renderProducts;
      w.renderProducts = function () { try { updateChips(); } catch (e) {} return _rp.apply(this, arguments); };
    }

    /* mobile Filters bottom-sheet + category nav */
    ready(function () {
      try {
        var side = $(".pm-side"), top = $(".pm-top"), sort = $("#sort");
        if (side && top && sort) {
          var btn = d.createElement("button"); btn.type = "button"; btn.className = "dc-filter-btn"; btn.setAttribute("aria-expanded", "false");
          btn.appendChild(d.createTextNode("Filters ")); btn.appendChild(d.createElement("i"));
          top.insertBefore(btn, sort);
          var bd = d.createElement("div"); bd.className = "dc-backdrop"; d.body.appendChild(bd);
          var apply = d.createElement("button"); apply.type = "button"; apply.className = "dc-apply"; apply.textContent = "Show results"; side.appendChild(apply);
          var pc = $(".pm-clear", side), clr = d.createElement("button");
          clr.type = "button"; clr.className = "pm-clear dc-clearall"; clr.textContent = "Clear all filters";
          if (pc && pc.parentNode) pc.parentNode.insertBefore(clr, pc.nextSibling); else side.insertBefore(clr, apply);
          clr.addEventListener("click", clearAll);
          var open = function () { side.classList.add("dc-open"); bd.classList.add("dc-show"); d.body.classList.add("dc-lock"); btn.setAttribute("aria-expanded", "true"); };
          var close = function () { side.classList.remove("dc-open"); bd.classList.remove("dc-show"); d.body.classList.remove("dc-lock"); btn.setAttribute("aria-expanded", "false"); btn.focus(); };
          btn.addEventListener("click", open); bd.addEventListener("click", close); apply.addEventListener("click", close);
          d.addEventListener("keydown", function (e) { if (e.key === "Escape" && side.classList.contains("dc-open")) close(); });
          w.addEventListener("resize", function () { if (!mq("(max-width: 800px)") && side.classList.contains("dc-open")) close(); });
          updateChips();
        }
        var nav = $(".pm-nav"), on = nav && $("a.on", nav);
        if (nav && on) nav.scrollLeft = Math.max(0, on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2);
      } catch (e) {}
    });
  }

  /* ======================= product.html (gallery) ======================= */
  if (isDetail) {
    var lb, lbList = [], lbI = 0, lbPrev = null, px = 0;
    function buildLB() {
      lb = d.createElement("div"); lb.className = "dc-lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Product photos");
      lb.innerHTML = '<button class="x" type="button" aria-label="Close">\u00d7</button><button class="p" type="button" aria-label="Previous photo">\u2039</button><img alt=""><button class="n" type="button" aria-label="Next photo">\u203a</button><div class="c" aria-live="polite"></div>';
      d.body.appendChild(lb);
      $(".x", lb).addEventListener("click", closeLB); $(".p", lb).addEventListener("click", function () { go(-1); }); $(".n", lb).addEventListener("click", function () { go(1); });
      lb.addEventListener("click", function (e) { if (e.target === lb) closeLB(); });
      var sx = 0;
      lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
      lb.addEventListener("touchend", function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }, { passive: true });
      d.addEventListener("keydown", function (e) {
        if (!lb.classList.contains("dc-show")) return;
        if (e.key === "Escape") closeLB(); else if (e.key === "ArrowLeft") go(-1); else if (e.key === "ArrowRight") go(1);
        else if (e.key === "Tab") { var f = $$("button", lb).filter(function (b) { return b.offsetParent !== null; }); if (!f.length) return; var i = f.indexOf(d.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
      });
    }
    function showLB() { var im = $("img", lb); im.src = lbList[lbI]; $(".c", lb).textContent = (lbI + 1) + " / " + lbList.length; var multi = lbList.length > 1; $(".p", lb).style.visibility = $(".n", lb).style.visibility = multi ? "" : "hidden"; }
    function go(n) { lbI = (lbI + n + lbList.length) % lbList.length; showLB(); }
    function openLB(list, i) { if (!lb) buildLB(); lbList = list; lbI = i; lbPrev = d.activeElement; showLB(); lb.classList.add("dc-show"); d.body.style.overflow = "hidden"; $(".x", lb).focus(); }
    function closeLB() { lb.classList.remove("dc-show"); d.body.style.overflow = ""; if (lbPrev && lbPrev.focus) try { lbPrev.focus(); } catch (e) {} }
    d.addEventListener("pointerdown", function (e) { px = e.clientX; }, true);
    d.addEventListener("click", function (e) {
      try {
        var t = e.target, im = t && t.closest ? t.closest("#detail .ps-slide img") : null;
        if (!im || Math.abs(e.clientX - px) > 6) return;
        var all = $$("#detail .ps-slide img");
        openLB(all.map(function (x) { return x.currentSrc || x.src; }), Math.max(0, all.indexOf(im)));
      } catch (er) {}
    });

    var tmr = 0;
    function enhanceGallery() {
      try {
        var gal = $("#detail .ps-gal"); if (!gal) return;
        var imgs = $$(".ps-slide img", gal);
        imgs.forEach(function (im) {
          if (im.__dc) return; im.__dc = 1;
          if (im.complete) im.classList.add("dc-ld");
          else { im.addEventListener("load", function () { im.classList.add("dc-ld"); }); im.addEventListener("error", function () { im.classList.add("dc-ld"); }); }
        });
        var slider = $(".ps-slider", gal), dots = $$(".ps-dots span", gal);
        if (imgs.length > 1 && slider && !$(".dc-thumbs", gal)) {
          var box = d.createElement("div"); box.className = "dc-thumbs";
          imgs.forEach(function (im, i) {
            var b = d.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Photo " + (i + 1));
            var t = d.createElement("img"); t.src = im.currentSrc || im.src; t.alt = ""; t.loading = "lazy"; b.appendChild(t);
            b.addEventListener("click", function () {
              if (dots[i]) dots[i].click(); else slider.scrollTo({ left: i * slider.clientWidth, behavior: "smooth" });
            });
            box.appendChild(b);
          });
          gal.appendChild(box); gal.classList.add("dc-has-thumbs");
          var tb = $$("button", box), tick = 0;
          var sync = function () {
            tick = 0; var i = Math.round(slider.scrollLeft / Math.max(1, slider.clientWidth));
            tb.forEach(function (b, k) { b.classList.toggle("on", k === i); });
            var a = tb[i]; if (a) box.scrollLeft = Math.max(0, a.offsetLeft - (box.clientWidth - a.offsetWidth) / 2);
          };
          slider.addEventListener("scroll", function () { if (!tick) tick = requestAnimationFrame(sync); }, { passive: true });
          sync();
        }
      } catch (e) {}
    }
    ready(function () {
      var det = $("#detail"); if (!det) return;
      new MutationObserver(function () { clearTimeout(tmr); tmr = setTimeout(enhanceGallery, 60); }).observe(det, { childList: true, subtree: true });
      enhanceGallery();
    });
  }

  /* safety: 4 second baad koi photo chhupi na rahe */
  setTimeout(function () {
    try {
      $$("#products .pic.dc-img img, #detail .ps-slide img").forEach(function (i) { i.classList.add("dc-ld"); });
      $$("#products .pic.dc-img").forEach(function (p) { p.classList.add("dc-done"); });
    } catch (e) {}
  }, 4000);
})();
