/* =====================================================
   PS Maart - Marketplace UI  (ps-ui.js)
   Ye file app.js ke BAAD load hoti hai aur
   card() aur detail() ko clean marketplace style deti hai.
===================================================== */

/* ---------- CSS (khud inject hota hai) ---------- */
(function () {
  var css = `
/* ===== PRODUCT CARD (marketplace style) ===== */
.home-product-grid .product,#products .product{padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;border-radius:0!important;position:relative}
.home-product-grid .product:hover,#products .product:hover{transform:none!important;box-shadow:none!important}
.product .pc-link{display:block;text-decoration:none;color:inherit}
.product .pic{height:auto!important;aspect-ratio:4/5;padding:0!important;background:#fbf6ea!important;border-radius:12px!important;position:relative;overflow:hidden;display:block!important}
.product .pic img{width:100%!important;height:100%!important;object-fit:cover!important;display:block}
.product .pc-emoji{display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-size:54px}
.product .pc-rate{position:absolute;left:8px;bottom:8px;background:rgba(255,255,255,.92);border-radius:6px;padding:3px 7px;font-size:12px;font-weight:700;color:#222;display:flex;align-items:center;gap:4px}
.product .pc-rate i{color:#188038;font-style:normal}
.product .pc-rate span{color:#666;font-weight:500}
.product .pc-heart{position:absolute;top:8px;right:8px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.85);color:#b8860b;font-size:20px;cursor:pointer;z-index:3;display:flex;align-items:center;justify-content:center;padding:0}
.product .pc-body{padding:8px 2px 4px}
.product .pc-body h3{margin:0!important;font-size:14px!important;font-weight:500!important;color:#555;min-height:0!important;-webkit-line-clamp:1!important}
.product .pc-price{display:flex;align-items:baseline;gap:7px;margin-top:4px;flex-wrap:wrap}
.product .pc-price del{color:#888;font-size:13px}
.product .pc-price b{font-size:17px;color:#111}
@media(max-width:700px){
  .home-product-grid .product{min-width:44vw!important;max-width:44vw!important}
}

/* ===== PRODUCT DETAIL (marketplace style) ===== */
#detail .ps-gal{position:relative}
#detail .ps-slider{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;background:#fbf6ea;border:1px solid #e6dac3;border-radius:12px}
#detail .ps-slider::-webkit-scrollbar{display:none}
#detail .ps-slide{flex:0 0 100%;scroll-snap-align:center;aspect-ratio:1/1.1;display:flex;align-items:center;justify-content:center}
#detail .ps-slide img{width:100%;height:100%;object-fit:contain;display:block;user-select:none;-webkit-user-drag:none}
#detail .ps-dots{display:flex;justify-content:center;gap:7px;padding:12px 0 4px}
#detail .ps-dots span{width:7px;height:7px;border-radius:50%;background:#e6dac3;transition:.2s;cursor:pointer}
#detail .ps-dots span.on{width:9px;height:9px;background:#c9922e;margin-top:-1px}
#detail .ps-arrow{position:absolute;top:45%;width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.9);box-shadow:0 2px 8px rgba(0,0,0,.2);font-size:22px;cursor:pointer;display:none;z-index:3}
#detail .ps-arrow.l{left:8px}#detail .ps-arrow.r{right:8px}
#detail .ps-heart{position:absolute;top:10px;right:10px;width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.9);color:#b8860b;font-size:22px;cursor:pointer;z-index:3;display:flex;align-items:center;justify-content:center;padding:0}
#detail .ps-count{position:absolute;right:10px;bottom:34px;background:rgba(0,0,0,.55);color:#fff;font-size:12px;padding:3px 9px;border-radius:12px;z-index:3}
#detail .ps-title{font:500 18px/1.35 Inter,Arial,sans-serif;margin:4px 0 8px;color:#2a1a0e}
#detail .ps-priceline{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:10px 0 2px}
#detail .ps-off{color:#188038;font-weight:700;font-size:22px}
#detail .ps-old{color:#777;text-decoration:line-through;font-size:20px}
#detail .ps-now{font-size:28px;font-weight:700;color:#43250f}
#detail .ps-tax{color:#777;font-size:12px;margin:0 0 12px}
#detail .ps-rate{display:inline-flex;align-items:center;gap:4px;background:#188038;color:#fff;font-weight:700;font-size:13px;padding:3px 8px;border-radius:6px}
#detail .ps-offers{background:#fff4d8;border:1px dashed #c9922e;border-radius:14px;padding:14px;margin:14px 0}
#detail .ps-offers h3{margin:0 0 8px;font:700 20px 'Cormorant Garamond',Georgia,serif;color:#43250f}
#detail .ps-offers .offer{background:#fff;border:1px solid #f1e2b8;border-radius:10px;padding:10px 12px;margin-top:8px;font-size:14px}
#detail .ps-row{background:#fbf6ea;border:1px solid #e6dac3;border-radius:12px;padding:13px 14px;margin:10px 0;font-size:14px;display:flex;align-items:center;justify-content:space-between;gap:10px;color:#2a1a0e}
#detail .ps-row a{color:#9b681b;font-weight:700;text-decoration:none;white-space:nowrap}
#detail .ps-row.addr{background:#fff4d8;border-color:#c9922e;cursor:pointer}
#detail .ps-stock{font-size:14px;margin:8px 0}
#detail .ps-sec{margin-top:22px;border-top:1px solid #e6dac3;padding-top:16px}
#detail .ps-sec h2{margin:0 0 10px;font:700 26px 'Cormorant Garamond',Georgia,serif;color:#43250f}
#detail .ps-sec ul{margin:0;padding-left:20px;line-height:1.8;font-size:14px}
#detail .ps-sec .spec-table{width:100%;max-width:none}
/* collapsible sections (All details / Specifications) - Flipkart jaisa chevron */
#detail .ps-acc>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none}
#detail .ps-acc>summary::-webkit-details-marker{display:none}
#detail .ps-acc>summary h2{margin:0}
#detail .ps-acc .ps-chev{width:10px;height:10px;border-right:2.5px solid #43250f;border-bottom:2.5px solid #43250f;transform:rotate(45deg);margin:-4px 6px 0 12px;transition:transform .2s;flex:0 0 auto}
#detail .ps-acc[open] .ps-chev{transform:rotate(-135deg);margin-top:4px}
#detail .ps-acc>summary:focus-visible{outline:2px solid #c9922e;outline-offset:4px;border-radius:4px}
#detail .ps-acc .ps-acc-body{padding-top:12px}
#detail .action-buttons{display:flex;gap:10px;margin:18px 0}
#detail .action-buttons button{flex:1;padding:14px;border:0;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer;background:#43250f;color:#f0bd50}
#detail .action-buttons button.ps-buy{background:linear-gradient(135deg,#f7dd9b,#f0bd50 45%,#c9922e);color:#24150b}
#detail .action-buttons button:disabled{opacity:.5}
#detail .ps-var{margin:14px 0 4px}
#detail .ps-var-t{font-size:15px;margin-bottom:8px;color:#2a1a0e}
#detail .ps-chips{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px}
#detail .ps-chips::-webkit-scrollbar{display:none}
#detail .ps-chip{flex:0 0 auto;min-width:130px;border:1px solid #e6dac3;border-radius:12px;padding:10px 12px;text-decoration:none;color:#222;background:#fff;display:flex;flex-direction:column;gap:3px;font-size:14px}
#detail .ps-chip.on{border:2px solid #c9922e;background:#fff4d8}
#detail .ps-chip em{font-style:normal;font-size:12px;color:#188038;font-weight:700}
#detail .ps-chip em s{color:#888;font-weight:400;margin-left:4px}
#detail .ps-chip b{font-size:16px}
#detail .ps-chip.out{opacity:.5}
#detail .ps-ax{margin-bottom:10px}
#detail .ps-opts{display:flex;flex-wrap:wrap;gap:8px}
#detail .ps-opt{min-width:46px;text-align:center;border:1.5px solid #d6c8b9;border-radius:10px;padding:9px 14px;text-decoration:none;color:#222;background:#fff;font-size:14px;font-weight:600}
#detail .ps-opt.on{border:2px solid #c9922e;background:#fff4d8;color:#43250f}
#detail .ps-opt.out{opacity:.45;text-decoration:line-through;cursor:not-allowed;pointer-events:none}
@media(min-width:801px){
  #detail .ps-arrow{display:block}
  #detail .detail-top{align-items:start}
  #detail .ps-gal{position:sticky;top:90px}
}
@media(max-width:800px){
  body.ps-pd{padding-bottom:84px}
  body.ps-pd .pm-wrap{padding:0}
  body.ps-pd #detail.pm-card{border:0;border-radius:0;padding:0;background:#fff}
  body.ps-pd #detail .ps-slider{border-radius:0}
  body.ps-pd #detail .detail-info{padding:0 14px}
  body.ps-pd #detail .ps-sec,body.ps-pd #detail .ps-wide{padding-left:14px;padding-right:14px}
  body.ps-pd .pm-mnav,body.ps-pd .pm-foot,body.ps-pd .location-bar{display:none!important}
  body.ps-pd #detail .action-buttons{position:fixed;left:0;right:0;bottom:0;margin:0;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));background:#fbf6ea;border-top:2px solid #c9922e;z-index:3000;flex-direction:row}
}
`;
  var s = document.createElement("style");
  s.id = "ps-flipkart-css";
  s.textContent = css;
  document.head.appendChild(s);
})();


/* ---------- discount % helper ---------- */
function psDiscount(p) {
  if (p.old_price && Number(p.old_price) > Number(p.price)) {
    return Math.round(((Number(p.old_price) - Number(p.price)) / Number(p.old_price)) * 100);
  }
  return 0;
}


/* =========================
   PRODUCT CARD  (badge + coupon button hata diye)
========================= */
function card(p) {

  var rating = Number(p.rating || 0);
  var reviews = Number(p.review_count || p.reviews_count || 0);

  var rate = p.rating
    ? '<div class="pc-rate">' + rating.toFixed(1) + ' <i>★</i>' +
      (reviews ? ' <span>(' + reviews.toLocaleString("en-IN") + ')</span>' : '') + '</div>'
    : '';

  var img = p.image_url
    ? '<img src="' + psEsc(p.image_url) + '" alt="' + psEsc(p.name) + '" loading="lazy">'
    : '<div class="pc-emoji">🛍️</div>';

  var old = (p.old_price && Number(p.old_price) > Number(p.price))
    ? '<del>' + money(p.old_price) + '</del>' : '';

  return '<article class="product">' +
    '<button class="pc-heart" onclick="event.preventDefault();event.stopPropagation();toggleWishlist(\'' + p.id + '\', this)" aria-label="Wishlist">♡</button>' +
    '<a class="pc-link" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
      '<div class="pic">' + img + rate + '</div>' +
      '<div class="pc-body">' +
        '<h3>' + psEsc(p.name) + '</h3>' +
        '<div class="pc-price">' + old + '<b>' + money(p.price) + '</b></div>' +
      '</div>' +
    '</a>' +
  '</article>';
}


/* =========================
   SWIPE SLIDER (dots ke saath)
========================= */
function psSliderHtml(p) {

  var imgs = psImages(p);

  var wish = '<button class="ps-heart" onclick="toggleWishlist(\'' + p.id + '\', this)" aria-label="Wishlist">♡</button>';

  if (!imgs.length) {
    return '<div class="ps-gal">' + wish +
      '<div class="ps-slider"><div class="ps-slide"><span style="font-size:120px">🛍️</span></div></div></div>';
  }

  var slides = imgs.map(function (u, i) {
    return '<div class="ps-slide"><img src="' + psEsc(u) + '" alt="Photo ' + (i + 1) + '" draggable="false"></div>';
  }).join("");

  var multi = imgs.length > 1;

  var dots = multi
    ? '<div class="ps-dots">' + imgs.map(function (u, i) {
        return '<span class="' + (i === 0 ? 'on' : '') + '" data-i="' + i + '"></span>';
      }).join("") + '</div>'
    : '';

  var arrows = multi
    ? '<button class="ps-arrow l" data-dir="-1" aria-label="Previous">‹</button><button class="ps-arrow r" data-dir="1" aria-label="Next">›</button>'
    : '';

  var count = multi ? '<div class="ps-count" id="psCount">1/' + imgs.length + '</div>' : '';

  return '<div class="ps-gal">' + wish + arrows +
    '<div class="ps-slider" id="psSlider">' + slides + '</div>' + count + dots + '</div>';
}

function psInitSlider() {

  var sl = document.getElementById("psSlider");
  if (!sl) return;

  var dots = document.querySelectorAll("#detail .ps-dots span");
  var cnt = document.getElementById("psCount");

  function idx() { return Math.round(sl.scrollLeft / sl.clientWidth); }

  function go(i) {
    var n = sl.children.length;
    i = Math.max(0, Math.min(n - 1, i));
    sl.scrollTo({ left: i * sl.clientWidth, behavior: "smooth" });
  }

  sl.addEventListener("scroll", function () {
    var i = idx();
    dots.forEach(function (d, k) { d.classList.toggle("on", k === i); });
    if (cnt) cnt.textContent = (i + 1) + "/" + sl.children.length;
  }, { passive: true });

  dots.forEach(function (d) {
    d.addEventListener("click", function () { go(Number(d.getAttribute("data-i"))); });
  });

  document.querySelectorAll("#detail .ps-arrow").forEach(function (b) {
    b.addEventListener("click", function () { go(idx() + Number(b.getAttribute("data-dir"))); });
  });

  /* mouse se drag karke bhi slide ho (desktop) */
  var down = false, sx = 0, sl0 = 0;
  sl.addEventListener("mousedown", function (e) { down = true; sx = e.pageX; sl0 = sl.scrollLeft; sl.style.scrollSnapType = "none"; });
  window.addEventListener("mouseup", function () {
    if (!down) return; down = false; sl.style.scrollSnapType = "x mandatory"; go(idx());
  });
  window.addEventListener("mousemove", function (e) { if (down) sl.scrollLeft = sl0 - (e.pageX - sx); });
}


/* =========================
   PRODUCT DETAIL  (Flipkart layout)
========================= */
/* ===== SEO: product page ka title, description aur Product schema (JSON-LD) ===== */
function psSeoProduct(p) {
  var name = String(p.name || "Product").trim();
  var desc = String(p.description || ("Buy " + name + " online at PS Maart.")).replace(/\s+/g, " ").trim().slice(0, 160);
  var img = (Array.isArray(p.image_urls) && p.image_urls[0]) || p.image_url || p.image || "";
  var url = location.origin + location.pathname + "?id=" + encodeURIComponent(p.id);
  document.title = name + " | PS Maart";
  function meta(attr, key, val) {
    var m = document.querySelector("meta[" + attr + "=\"" + key + "\"]");
    if (!m) { m = document.createElement("meta"); m.setAttribute(attr, key); document.head.appendChild(m); }
    m.setAttribute("content", val);
  }
  meta("name", "description", desc);
  meta("property", "og:title", name);
  meta("property", "og:description", desc);
  meta("property", "og:type", "product");
  meta("property", "og:url", url);
  if (img) meta("property", "og:image", img);
  var link = document.querySelector("link[rel=\"canonical\"]");
  if (!link) { link = document.createElement("link"); link.rel = "canonical"; document.head.appendChild(link); }
  link.href = url;
  var ld = {
    "@context": "https://schema.org", "@type": "Product", "name": name, "description": desc,
    "sku": String(p.id), "url": url,
    "offers": {
      "@type": "Offer", "priceCurrency": "INR", "price": Number(p.price) || 0, "url": url,
      "availability": (Number(p.stock) > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      "itemCondition": "https://schema.org/NewCondition"
    }
  };
  if (img) ld.image = [img];
  if (p.brand) ld.brand = { "@type": "Brand", "name": String(p.brand) };
  var old = document.getElementById("ps-ld-product");
  if (old) old.remove();
  var sc = document.createElement("script");
  sc.type = "application/ld+json"; sc.id = "ps-ld-product";
  sc.textContent = JSON.stringify(ld);
  document.head.appendChild(sc);
}


async function detail() {

  var e = document.querySelector("#detail");
  if (!e) return;

  document.body.classList.add("ps-pd");

  var id = new URLSearchParams(location.search).get("id");

  if (!id) {
    e.innerHTML = "<div class='empty'>Product not found.</div>";
    return;
  }

  var res = await supabaseClient
    .from("products").select("*")
    .eq("id", id).eq("status", "approved").maybeSingle();

  var p = res.data;

  if (res.error || !p) {
    console.log("Product detail error:", res.error);
    e.innerHTML = "<div class='empty'>Product not found.</div>";
    return;
  }

  try { psSeoProduct(p); } catch (_) {}   /* SEO: title, description, Product schema (Google ke liye) */

  /* variants: same group_id wale products */
  var variants = [];
  if (p.group_id) {
    try {
      var vr = await supabaseClient
        .from("products")
        .select("id,price,old_price,variant_label,stock,variant_attrs,size,color")
        .eq("group_id", p.group_id)
        .eq("seller_id", p.seller_id)
        .eq("status", "approved")
        .order("price", { ascending: true });
      variants = vr.data || [];
    } catch (x) {}
  }

  var variantHtml = "";
  /* NAYA: variant_attrs ho to har axis (Size, Color, RAM...) ka alag selector. Out of stock option select nahi hota. */
  var curAttrs = Array.isArray(p.variant_attrs) ? p.variant_attrs : null;
  var rowsA = variants.filter(function (v) { return Array.isArray(v.variant_attrs) && v.variant_attrs.length; });
  if (curAttrs && curAttrs.length && rowsA.length > 1) {
    var curMap = {};
    curAttrs.forEach(function (a) { curMap[a[0]] = a[1]; });
    var axisHtml = curAttrs.map(function (axis) {
      var name = axis[0], seen = [];
      rowsA.forEach(function (v) {
        var a = v.variant_attrs.find(function (x) { return x[0] === name; });
        if (a && seen.indexOf(a[1]) < 0) seen.push(a[1]);
      });
      var chips = seen.map(function (val) {
        /* is value wala sabse sahi variant: baaki axes current selection se jitne zyada mile + stock me ho */
        var best = null, bestScore = -1;
        rowsA.forEach(function (v) {
          var m = {}; v.variant_attrs.forEach(function (x) { m[x[0]] = x[1]; });
          if (m[name] !== val) return;
          var score = 0;
          Object.keys(curMap).forEach(function (k) { if (k !== name && m[k] === curMap[k]) score++; });
          if (Number(v.stock || 0) > 0) score += 1000;
          if (score > bestScore) { bestScore = score; best = v; }
        });
        var avail = best && Number(best.stock || 0) > 0;
        var on = curMap[name] === val;
        var cls = "ps-opt" + (on ? " on" : "") + (avail ? "" : " out");
        if (!avail || !best) return '<span class="' + cls + '" aria-disabled="true" title="Out of stock">' + psEsc(val) + '</span>';
        return '<a class="' + cls + '" href="product.html?id=' + encodeURIComponent(best.id) + '">' + psEsc(val) + '</a>';
      }).join("");
      return '<div class="ps-ax"><div class="ps-var-t">' + psEsc(name) + ': <b>' + psEsc(curMap[name] || "") + '</b></div><div class="ps-opts">' + chips + '</div></div>';
    }).join("");
    variantHtml = '<div class="ps-var">' + axisHtml + '</div>';
  } else if (variants.length > 1) {
    variantHtml = '<div class="ps-var"><div class="ps-var-t">Variant: <b>' + psEsc(p.variant_label || "") + '</b></div><div class="ps-chips">' +
      variants.map(function (v) {
        var d = psDiscount(v);
        return '<a class="ps-chip' + (String(v.id) === String(p.id) ? ' on' : '') + (Number(v.stock || 0) > 0 ? '' : ' out') + '" href="product.html?id=' + encodeURIComponent(v.id) + '">' +
          '<span>' + psEsc(v.variant_label || "Option") + '</span>' +
          (d > 0 ? '<em>↓' + d + '%<s>' + money(v.old_price) + '</s></em>' : '') +
          '<b>' + money(v.price) + '</b></a>';
      }).join("") + '</div></div>';
  }

  var discount = psDiscount(p);
  var inStock = Number(p.stock || 0) > 0;

  var addr = (typeof getAddress === "function") ? getAddress() : null;
  var addrText = addr
    ? psEsc(addr.type || "HOME").toUpperCase() + " &nbsp;" + psEsc(addr.name + ", " + addr.city + " " + addr.pincode)
    : "Delivery location select karein";

  var cats = { 1: "Mobiles", 2: "Electronics", 3: "Fashion", 4: "Beauty", 5: "Home", 6: "Grocery", 7: "Accessories" };

  var rating = p.rating
    ? '<span class="ps-rate">' + Number(p.rating).toFixed(1) + ' ★</span> ' +
      '<span style="color:#777;font-size:13px">' + Number(p.review_count || 0).toLocaleString("en-IN") + ' Ratings &amp; Reviews</span>'
    : '';

  var stock = inStock
    ? '<span class="green">✓ In Stock</span>' +
      (Number(p.stock) <= 5 ? ' <span style="color:#d28a00">Only ' + Number(p.stock) + ' left</span>' : '')
    : '<span style="color:#d32f2f">✕ Out of Stock</span>';

  var dis = inStock ? '' : ' disabled';

  var highlights = psHighlightsHtml(p)
    .replace('class="info-section"', 'class="ps-sec ps-wide"')
    .replace(/<h2>Key Features<\/h2>/, '<h2>Product highlights</h2>');

  e.innerHTML =

    '<div class="detail-top">' +

      '<div>' + psSliderHtml(p) + '</div>' +

      '<div class="detail-info">' +

        '<div class="ps-title">' + psEsc(p.name) + '</div>' +
        '<div>' + rating + '</div>' +

        variantHtml +
        '<div class="ps-priceline">' +
          (discount > 0 ? '<span class="ps-off">↓' + discount + '%</span>' : '') +
          (p.old_price ? '<span class="ps-old">' + money(p.old_price) + '</span>' : '') +
          '<span class="ps-now">' + money(p.price) + '</span>' +
        '</div>' +
        '<p class="ps-tax">Inclusive of all taxes</p>' +

        '<h2 style="font:700 26px \'Cormorant Garamond\',Georgia,serif;margin:18px 0 8px;color:#43250f">Delivery details</h2>' +
        '<div class="ps-row addr" onclick="openLocation()"><span>🏠 ' + addrText + '</span><a href="#" onclick="return false">›</a></div>' +
        '<div class="ps-row"><span>🚚 Free delivery available</span></div>' +
        '<div class="ps-row"><span>🏪 Seller: PS Maart Seller</span></div>' +

        '<div class="ps-stock">' + stock + '</div>' +

        '<div class="action-buttons">' +
          '<button class="cart-btn" onclick="add(\'' + p.id + '\')"' + dis + '>🛒 Add to Cart</button>' +
          '<button class="ps-buy" onclick="buyNow(\'' + p.id + '\')"' + dis + '>Buy now at ' + money(p.price) + '</button>' +
        '</div>' +

      '</div>' +
    '</div>' +

    highlights +

    '<details class="ps-sec ps-wide ps-acc"><summary><h2>All details</h2><i class="ps-chev" aria-hidden="true"></i></summary>' +
      '<div class="ps-acc-body"><p style="font-size:14px;line-height:1.7;color:#333;margin:0">' +
      psEsc(p.description || "Premium quality product available on PS Maart.") + '</p></div></details>' +

    '<details class="ps-sec ps-wide ps-acc"><summary><h2>Specifications</h2><i class="ps-chev" aria-hidden="true"></i></summary>' +
      '<div class="ps-acc-body"><table class="spec-table">' +
        '<tr><td>Product Name</td><td>' + psEsc(p.name) + '</td></tr>' +
        '<tr><td>Category</td><td>' + (cats[Number(p.category_id)] || "General") + '</td></tr>' +
        '<tr><td>Availability</td><td>' + (inStock ? "In Stock" : "Out of Stock") + '</td></tr>' +
        '<tr><td>Seller</td><td>PS Maart Seller</td></tr>' +
        psExtraSpecRows(p) +
      '</table></div></details>' +

    '<div class="ps-sec ps-wide"><h2>Ratings &amp; Reviews</h2>' +
      '<div class="review-box"><b>No reviews yet</b><p>Be the first customer to review this product.</p></div></div>' +

    '<div class="ps-sec ps-wide"><h2>Questions &amp; Answers</h2>' +
      '<p style="color:#777;margin:0 0 10px">Have a question about this product?</p>' +
      '<a href="questions.html?id=' + encodeURIComponent(p.id) + '&name=' + encodeURIComponent(p.name) + '" ' +
      'style="display:inline-block;background:#9b681b;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">❓ Ask a Question</a></div>';

  psInitSlider();

  /* wishlist heart ki sahi state */
  if (typeof syncWishlistHearts === "function") {
    var w = (typeof getWishlist === "function") ? getWishlist() : [];
    var h = e.querySelector(".ps-heart");
    if (h && w.indexOf(String(p.id)) > -1) h.textContent = "♥";
  }

  /* address badalne par "HOME ..." line update */
  document.addEventListener("psmart:address", function () { detail(); }, { once: true });
}

/* Har product par asli seller ka naam: seller-names.js apne aap load hoti hai */
(function () {
  var s = document.createElement("script");
  s.src = "seller-names.js?v=1";
  s.defer = true;
  document.head.appendChild(s);
})();

/* Premium design layer: premium.css aur premium.js apne aap load hoti hain */
(function () {
  var l = document.createElement("link");
  l.rel = "stylesheet"; l.href = "premium.css?v=3";
  document.head.appendChild(l);
  var s = document.createElement("script");
  s.src = "premium.js?v=3"; s.defer = true;
  document.head.appendChild(s);
})();
