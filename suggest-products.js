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
    "@media(max-width:700px){.pss-head h2{font-size:22px}}" +
    /* home page jaisa saaf product card (badge / coupon / button nahi) */
    ".pss-grid .product{padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;border-radius:0!important;position:relative;min-width:0}" +
    ".pss-grid .product:hover{transform:none!important;box-shadow:none!important}" +
    ".pss-grid .pc-link{display:block;text-decoration:none;color:inherit}" +
    ".pss-grid .pic{height:auto!important;aspect-ratio:4/5;padding:0!important;background:#fbf6ea!important;border-radius:12px!important;position:relative;overflow:hidden;display:block!important}" +
    ".pss-grid .pic img{width:100%!important;height:100%!important;object-fit:cover!important;display:block}" +
    ".pss-grid .pc-emoji{display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-size:54px}" +
    ".pss-grid .pc-rate{position:absolute;left:8px;bottom:8px;background:rgba(255,255,255,.92);border-radius:6px;padding:3px 7px;font-size:12px;font-weight:700;color:#222;display:flex;align-items:center;gap:4px}" +
    ".pss-grid .pc-rate i{color:#188038;font-style:normal}" +
    ".pss-grid .pc-rate span{color:#666;font-weight:500}" +
    ".pss-grid .pc-heart{position:absolute;top:8px;right:8px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.85);color:#b8860b;font-size:20px;cursor:pointer;z-index:3;display:flex;align-items:center;justify-content:center;padding:0}" +
    ".pss-grid .pc-body{padding:8px 2px 4px}" +
    ".pss-grid .pc-body h3{margin:0!important;font-size:14px!important;font-weight:500!important;color:#555;min-height:0!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".pss-grid .pc-price{display:flex;align-items:baseline;gap:7px;margin-top:4px;flex-wrap:wrap}" +
    ".pss-grid .pc-price del{color:#888;font-size:13px}" +
    ".pss-grid .pc-price b{font-size:17px;color:#111}";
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

  function money2(v) { try { if (typeof money === "function") return money(v); } catch (e) {} return "\u20B9" + Number(v || 0).toLocaleString("en-IN"); }

  function cardHtml(p) {
    var rating = Number(p.rating || 0);
    var reviews = Number(p.review_count || p.reviews_count || 0);
    var rate = p.rating ? '<div class="pc-rate">' + rating.toFixed(1) + ' <i>\u2605</i>' +
      (reviews ? ' <span>(' + reviews.toLocaleString("en-IN") + ")</span>" : "") + "</div>" : "";
    var img = p.image_url ? '<img src="' + esc(p.image_url) + '" alt="' + esc(p.name) + '" loading="lazy">' : '<div class="pc-emoji">\uD83D\uDECD\uFE0F</div>';
    var old = (p.old_price && Number(p.old_price) > Number(p.price)) ? "<del>" + money2(p.old_price) + "</del>" : "";
    return '<article class="product">' +
      '<button class="pc-heart" onclick="event.preventDefault();event.stopPropagation();toggleWishlist(\'' + esc(p.id) + '\', this)" aria-label="Wishlist">\u2661</button>' +
      '<a class="pc-link" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
        '<div class="pic">' + img + rate + "</div>" +
        '<div class="pc-body"><h3>' + esc(p.name) + '</h3><div class="pc-price">' + old + "<b>" + money2(p.price) + "</b></div></div>" +
      "</a></article>";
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
