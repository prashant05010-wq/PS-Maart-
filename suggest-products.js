/* PS Maart - "Suggested for you" products (Search page + khali Cart page) */
(function () {
  "use strict";
  if (window.PSSuggest) return;

  var COLS = "id,name,brand,category_id,subcategory,price,old_price,image_url,image_urls,rating,review_count,stock,seller_id";
  var pool = null;

  var css = ".pss-sec{margin:26px 0 10px}" +
    ".pss-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:14px}" +
    ".pss-head h2{margin:0;font:700 26px 'Cormorant Garamond',Georgia,serif;color:#43250f}" +
    ".pss-head a{color:#b8801f;font-weight:700;text-decoration:none;font-size:14px;white-space:nowrap}" +
    ".pss-sk{height:250px;border-radius:10px;border:1px solid #eadfc9;background:linear-gradient(100deg,#f6efe0 30%,#fbf7ee 50%,#f6efe0 70%);background-size:200% 100%;animation:pssk 1.2s linear infinite}" +
    "@keyframes pssk{to{background-position:-200% 0}}" +
    "@media(max-width:700px){.pss-head h2{font-size:22px}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  async function getPool() {
    if (pool) return pool;
    pool = (async function () {
      var variants = [{ cols: COLS, hidden: true }, { cols: COLS, hidden: false }, { cols: "*", hidden: false }];
      for (var i = 0; i < variants.length; i++) {
        try {
          var qb = supabaseClient.from("products").select(variants[i].cols).eq("status", "approved").gt("stock", 0);
          if (variants[i].hidden) qb = qb.eq("listing_hidden", false);
          var r = await qb.order("review_count", { ascending: false, nullsFirst: false }).limit(40);
          if (!r.error && r.data && r.data.length) return r.data;
        } catch (e) { /* agle variant par jao */ }
      }
      return [];
    })();
    return pool;
  }

  function cardHtml(p) {
    try { if (typeof card === "function") return card(p); } catch (e) { /* neeche fallback */ }
    return '<div class="product"><a href="product.html?id=' + encodeURIComponent(p.id) + '"><h3>' + esc(p.name) + "</h3></a></div>";
  }

  async function mount(target, opts) {
    opts = opts || {};
    var box = typeof target === "string" ? document.querySelector(target) : target;
    if (!box || typeof supabaseClient === "undefined") return;
    var limit = opts.limit || 10;
    var title = opts.title || "Suggested for you";
    var sk = ""; for (var k = 0; k < Math.min(limit, 10); k++) sk += '<div class="pss-sk"></div>';
    box.innerHTML = '<section class="pss-sec"><div class="pss-head"><h2>' + esc(title) + '</h2></div><div class="grid pss-grid">' + sk + "</div></section>";
    var list = [];
    try { list = await getPool(); } catch (e) { list = []; }
    if (!list.length) { box.innerHTML = ""; return; }
    list = shuffle(list).slice(0, limit);
    box.innerHTML = '<section class="pss-sec"><div class="pss-head"><h2>' + esc(title) + '</h2><a href="products.html">View All \u2192</a></div><div class="grid pss-grid">' +
      list.map(cardHtml).join("") + "</div></section>";
  }

  window.PSSuggest = { mount: mount };
})();
