/* PS Maart - cart-extra.js
   Cart page par: (1) coupon banner (cart me item ho to), (2) neeche asli "Suggested products".
   Sirf approved + in-stock products. Koi fake data nahi. Cart ke items suggest nahi hote. */
(function () {
  "use strict";
  var host = document.getElementById("cartExtra");
  if (!host) return;

  function inCartIds() {
    try { return (typeof cart === "function" ? cart() : []).map(function (i) { return String(i.id); }); }
    catch (e) { return []; }
  }
  function isEmptyCart() { return !!document.querySelector("#cart .cart-hero"); }

  host.innerHTML =
    '<a class="cart-promo" id="csPromo" href="coupons.html" hidden aria-label="Check coupons and offers">' +
    '<img src="home-img-10.webp" width="1600" height="609" alt="Save more on every order with PS Maart coupons" loading="lazy"></a>' +
    '<section class="cs-sec" id="csSec" hidden><h2 id="csTitle">You may also like</h2>' +
    '<div id="csGrid" class="home-product-grid products"></div></section>';

  function refreshChrome() {
    var empty = isEmptyCart();
    document.getElementById("csPromo").hidden = empty;
    document.getElementById("csTitle").textContent = empty ? "Popular right now" : "You may also like";
  }

  var all = [];
  function pick() {
    var ids = inCartIds(), idset = {};
    ids.forEach(function (i) { idset[i] = 1; });
    var cats = {}, subs = {};
    all.forEach(function (p) {
      if (idset[String(p.id)]) {
        cats[p.category_id] = 1;
        if (p.subcategory) subs[String(p.subcategory).toLowerCase()] = 1;
      }
    });
    return all
      .filter(function (p) { return !idset[String(p.id)]; })
      .map(function (p) {
        var s = Number(p.rating || 0) + Math.min(Number(p.review_count || 0), 50) / 25;
        if (cats[p.category_id]) s += 3;
        if (p.subcategory && subs[String(p.subcategory).toLowerCase()]) s += 2;
        return { p: p, s: s };
      })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, 30)
      .map(function (x) { return x.p; });
  }

  function paint() {
    var list = pick(), sec = document.getElementById("csSec");
    if (!list.length) { sec.hidden = true; return; }
    sec.hidden = false;
    renderHomeGrid(document.getElementById("csGrid"), list);
    refreshChrome();
  }

  function start() {
    if (typeof loadProductsFromSupabase !== "function" || typeof renderHomeGrid !== "function") return;
    loadProductsFromSupabase().then(function (list) {
      all = (list || []).filter(function (p) { return !(p.stock != null && Number(p.stock) <= 0); });
      paint();
    }).catch(function () {});
  }

  /* cart badalne par (item hataya / quantity) banner aur heading update */
  var cartEl = document.getElementById("cart"), t = null;
  if (cartEl && window.MutationObserver) {
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(function () { refreshChrome(); if (all.length) paint(); }, 250); })
      .observe(cartEl, { childList: true });
  }
  refreshChrome();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
