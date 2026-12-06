/* PS Maart Smart Shopping Assistant (rule-based, Phase 5)
   - Koi paid AI API nahi. Sab kuch rules + site ke apne data se.
   - Product, price, stock, discount: sirf live database se (isi waqt padha hua). Kuch bhi guess nahi.
   - Policy ke jawab: assistant-kb.js (site ke asli policy pages se).
   - Order / customer ka koi data nahi padhta ya dikhata. Order ke sawal par sirf My Orders ka link.
   - Chat server par save nahi hoti. Sirf product search ke shabd database ko jaate hain (normal site search jaise). */
(function () {
  "use strict";
  if (window.PSAssistant) return;
  var KB = window.PSAssistantKB;
  if (!KB) return;

  var path = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  if (!window.PSAssistantForce && /^(checkout|login|signup|payment|pay|seller|admin|delivery|label|invoice|reset|forgot|auth)/.test(path)) return;

  /* ---------------- helpers ---------------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function rich(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>"); }
  function money(n) { return "\u20B9" + Number(n || 0).toLocaleString("en-IN"); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function hasDB() { return typeof supabaseClient !== "undefined" && supabaseClient && supabaseClient.from; }
  function firstImage(p) {
    var list = [];
    var raw = p.image_urls;
    if (Array.isArray(raw)) list = raw.slice();
    else if (typeof raw === "string") { try { var j = JSON.parse(raw); if (Array.isArray(j)) list = j; } catch (e) {} }
    if (p.image_url) list.unshift(p.image_url);
    for (var i = 0; i < list.length; i++) if (typeof list[i] === "string" && /^https?:\/\//i.test(list[i])) return list[i];
    return "";
  }

  /* ---------------- styles ---------------- */
  var css = [
    "#psa-root{--b:#43250f;--b2:#24150b;--g1:#f9e2a2;--g2:#c9922e;--cream:#f7f1e8;position:fixed;z-index:2500;right:0;bottom:0;font-family:Inter,'Segoe UI',Arial,sans-serif;color:#21170f}",
    "#psa-root *{box-sizing:border-box}",
    ".psa-fab{position:fixed;right:16px;bottom:calc(var(--psa-b,16px) + env(safe-area-inset-bottom,0px));width:60px;height:60px;border-radius:50%;border:2px solid #fff3cf;background:linear-gradient(135deg,var(--g1),var(--g2));box-shadow:0 8px 22px rgba(67,37,15,.38);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;transition:transform .25s cubic-bezier(.2,.9,.3,1.3),opacity .2s,bottom .25s;z-index:2500}",
    ".psa-fab:hover{transform:scale(1.07)}.psa-fab:active{transform:scale(.94)}",
    ".psa-fab svg{width:30px;height:30px;color:var(--b);transition:transform .3s}",
    ".psa-fab::after{content:'';position:absolute;inset:-2px;border-radius:50%;border:2px solid var(--g2);opacity:0;animation:psaRing 2.4s ease-out 1.2s 3}",
    "@keyframes psaRing{0%{transform:scale(1);opacity:.7}100%{transform:scale(1.55);opacity:0}}",
    ".psa-open .psa-fab{transform:scale(0);opacity:0;pointer-events:none}",
    ".psa-tip{position:fixed;right:16px;bottom:calc(var(--psa-b,16px) + 72px + env(safe-area-inset-bottom,0px));max-width:220px;background:#fff;border:1px solid #eadfc9;border-radius:14px 14px 4px 14px;padding:10px 14px;font-size:13.5px;font-weight:600;color:var(--b);box-shadow:0 8px 24px rgba(67,37,15,.2);opacity:0;transform:translateY(8px);transition:opacity .3s,transform .3s;pointer-events:none;z-index:2500}",
    ".psa-tip.show{opacity:1;transform:none;pointer-events:auto;cursor:pointer}",
    ".psa-open .psa-tip{display:none}",
    ".psa-scrim{position:fixed;inset:0;background:rgba(20,10,4,.45);opacity:0;visibility:hidden;transition:opacity .25s,visibility 0s .25s;z-index:2550}",
    ".psa-open .psa-scrim{opacity:1;visibility:visible;transition:opacity .25s,visibility 0s}",
    ".psa-panel{position:fixed;right:16px;bottom:16px;width:392px;height:min(620px,calc(100vh - 32px));background:var(--cream);border-radius:20px;box-shadow:0 18px 60px rgba(30,15,5,.45);display:flex;flex-direction:column;overflow:hidden;visibility:hidden;opacity:0;transform:translateY(22px) scale(.95);transform-origin:100% 100%;transition:transform .32s cubic-bezier(.2,.85,.25,1),opacity .24s,visibility 0s .32s;z-index:2600}",
    ".psa-open .psa-panel{visibility:visible;opacity:1;transform:none;transition:transform .32s cubic-bezier(.2,.85,.25,1),opacity .24s,visibility 0s}",
    ".psa-head{flex:0 0 auto;display:flex;align-items:center;gap:12px;padding:14px 14px 12px 16px;background:linear-gradient(180deg,#43250f,#24150b);border-bottom:3px solid var(--g2);color:#f7dd9b}",
    ".psa-av{flex:0 0 42px;width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,var(--g1),var(--g2));color:var(--b);display:flex;align-items:center;justify-content:center;font:800 17px Georgia,serif;border:2px solid #fff3cf}",
    ".psa-ht{flex:1;min-width:0}.psa-ht b{display:block;font-size:16px;color:#fff3cf;letter-spacing:.2px}.psa-ht span{display:block;font-size:12px;color:#d9c08a;margin-top:1px}",
    ".psa-x{flex:0 0 auto;width:38px;height:38px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#f7dd9b;cursor:pointer;display:flex;align-items:center;justify-content:center}",
    ".psa-x:hover{background:rgba(255,255,255,.2)}",
    ".psa-msgs{flex:1;overflow-y:auto;padding:14px 12px 6px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth;overscroll-behavior:contain}",
    ".psa-m{max-width:88%;font-size:14.5px;line-height:1.5;word-wrap:break-word;animation:psaIn .28s ease both}",
    "@keyframes psaIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
    ".psa-u{align-self:flex-end;background:linear-gradient(135deg,#5a3318,#3a200d);color:#fff3cf;padding:9px 14px;border-radius:16px 16px 4px 16px}",
    ".psa-b{align-self:flex-start;width:100%;max-width:100%;display:flex;flex-direction:column;gap:8px}",
    ".psa-t{align-self:flex-start;max-width:88%;background:#fff;border:1px solid #eadfc9;padding:10px 14px;border-radius:16px 16px 16px 4px}",
    ".psa-t b{color:var(--b)}",
    ".psa-note{font-size:12px;color:#8c7865;padding:0 4px}",
    ".psa-dots{display:inline-flex;gap:5px;padding:12px 16px;background:#fff;border:1px solid #eadfc9;border-radius:16px 16px 16px 4px;align-self:flex-start}",
    ".psa-dots i{width:7px;height:7px;border-radius:50%;background:#c9922e;animation:psaDot 1s infinite ease-in-out}.psa-dots i:nth-child(2){animation-delay:.15s}.psa-dots i:nth-child(3){animation-delay:.3s}",
    "@keyframes psaDot{0%,80%,100%{transform:scale(.6);opacity:.5}40%{transform:scale(1);opacity:1}}",
    ".psa-links,.psa-chips{display:flex;flex-wrap:wrap;gap:7px}",
    ".psa-link{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;background:linear-gradient(135deg,var(--g1),var(--g2));color:#24150b;font-weight:700;font-size:13px;text-decoration:none;border:0;cursor:pointer}",
    ".psa-link:hover{filter:brightness(1.05)}",
    ".psa-chip{padding:7px 13px;border-radius:999px;background:#fff;border:1.5px solid #e3c277;color:var(--b);font-weight:600;font-size:13px;cursor:pointer;white-space:nowrap}",
    ".psa-chip:hover{background:#fbf0d4}",
    ".psa-cards{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 8px;margin:0 -2px;-webkit-overflow-scrolling:touch}",
    ".psa-card{flex:0 0 150px;scroll-snap-align:start;background:#fff;border:1px solid #eadfc9;border-radius:14px;overflow:hidden;text-decoration:none;color:inherit;display:flex;flex-direction:column;transition:transform .2s,box-shadow .2s}",
    ".psa-card:hover{transform:translateY(-2px);box-shadow:0 8px 18px rgba(67,37,15,.15)}",
    ".psa-ci{width:100%;aspect-ratio:1/1;background:#f8f3e9;display:flex;align-items:center;justify-content:center;font-size:34px;overflow:hidden}",
    ".psa-ci img{width:100%;height:100%;object-fit:cover;display:block}",
    ".psa-cb{padding:9px 10px 11px;display:flex;flex-direction:column;gap:3px}",
    ".psa-cn{font-size:13px;font-weight:600;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:34px}",
    ".psa-cp{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.psa-cp b{font-size:15px}.psa-cp del{font-size:12px;color:#8a8a8a}.psa-cp em{font-style:normal;font-size:12px;font-weight:700;color:#188038}",
    ".psa-cr{font-size:12px;color:#5c4a38}.psa-cs{font-size:11.5px;color:#188038;font-weight:600}",
    ".psa-coupon{background:#fffaf0;border:1.5px dashed #c9922e;border-radius:14px;padding:11px 13px}",
    ".psa-coupon h4{margin:0 0 2px;font-size:14px;color:var(--b)}.psa-coupon p{margin:2px 0;font-size:12.5px;color:#5c4a38}",
    ".psa-cc{display:flex;align-items:center;gap:8px;margin-top:7px;flex-wrap:wrap}",
    ".psa-code{font:700 13px ui-monospace,Menlo,Consolas,monospace;letter-spacing:1px;background:#fff;border:1px solid #e3c277;border-radius:8px;padding:5px 10px;color:var(--b)}",
    ".psa-copy{border:0;background:var(--b);color:#f7dd9b;border-radius:8px;padding:6px 11px;font-size:12px;font-weight:700;cursor:pointer}",
    ".psa-quick{flex:0 0 auto;display:flex;gap:7px;overflow-x:auto;padding:8px 12px 4px;border-top:1px solid #eadfc9;background:var(--cream);scrollbar-width:none}.psa-quick::-webkit-scrollbar{display:none}",
    ".psa-form{flex:0 0 auto;display:flex;gap:8px;padding:8px 12px calc(12px + env(safe-area-inset-bottom,0px));background:var(--cream)}",
    ".psa-in{flex:1;min-width:0;height:44px;border:1.5px solid #e3c277;border-radius:999px;padding:0 16px;font-size:16px;background:#fff;color:#21170f;font-family:inherit;outline:none}",
    ".psa-in:focus{border-color:var(--g2);box-shadow:0 0 0 3px rgba(201,146,46,.2)}",
    ".psa-send{flex:0 0 44px;width:44px;height:44px;border-radius:50%;border:0;background:linear-gradient(135deg,var(--g1),var(--g2));color:var(--b);cursor:pointer;display:flex;align-items:center;justify-content:center}",
    ".psa-send:disabled{opacity:.5;cursor:default}",
    ".psa-foot{flex:0 0 auto;text-align:center;font-size:11px;color:#8c7865;padding:0 14px 8px;background:var(--cream)}",
    "@media(min-width:641px){.psa-scrim{display:none}}",
    "@media(max-width:640px){",
    ".psa-panel{right:0;left:0;bottom:0;width:100%;height:min(88vh,680px);border-radius:22px 22px 0 0;transform:translateY(100%);transform-origin:50% 100%}",
    ".psa-open .psa-panel{transform:none}",
    ".psa-card{flex-basis:140px}}",
    "@media(prefers-reduced-motion:reduce){#psa-root *{transition:none!important;animation:none!important}}"
  ].join("\n");

  /* ---------------- DOM ---------------- */
  var root, fab, tip, panel, msgs, quick, input, sendBtn, isOpen = false, busy = false, welcomed = false, lastAt = 0;
  var last = null;   /* pichhli product search (more / cheaper ke liye) */

  var ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" stroke-width="2.6"/></svg>';
  var ICON_X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICON_SEND = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  var QUICK = [
    { l: "\uD83D\uDD0D Find a product", q: "find a product" },
    { l: "\uD83C\uDFF7\uFE0F Offers", q: "offers" },
    { l: "\uD83D\uDE9A Delivery", q: "delivery" },
    { l: "\u21A9\uFE0F Returns", q: "returns" },
    { l: "\uD83D\uDCB3 Payments", q: "payment options" },
    { l: "\uD83D\uDCE6 My order", q: "where is my order" },
    { l: "\uD83D\uDCC2 Categories", q: "categories" }
  ];

  function build() {
    var st = document.createElement("style"); st.id = "psa-style"; st.textContent = css; document.head.appendChild(st);
    root = el("div"); root.id = "psa-root";
    root.innerHTML =
      '<button class="psa-fab" type="button" aria-label="Open PS Maart shopping assistant" aria-expanded="false" aria-controls="psa-panel">' + ICON_CHAT + "</button>" +
      '<div class="psa-tip" role="status">Need help shopping? Ask me!</div>' +
      '<div class="psa-scrim"></div>' +
      '<section class="psa-panel" id="psa-panel" role="dialog" aria-label="PS Maart Assistant">' +
        '<header class="psa-head"><div class="psa-av">PS</div><div class="psa-ht"><b>PS Maart Assistant</b><span>Products, offers &amp; policies</span></div>' +
        '<button class="psa-x" type="button" aria-label="Close assistant">' + ICON_X + "</button></header>" +
        '<div class="psa-msgs" role="log" aria-live="polite"></div>' +
        '<div class="psa-quick"></div>' +
        '<form class="psa-form" autocomplete="off"><input class="psa-in" type="text" maxlength="200" enterkeyhint="send" placeholder="Ask about a product, offer or policy" aria-label="Type your question"><button class="psa-send" type="submit" aria-label="Send">' + ICON_SEND + "</button></form>" +
        '<div class="psa-foot">I show real prices and stock from our store. I can\u2019t see your orders or personal details.</div>' +
      "</section>";
    document.body.appendChild(root);
    fab = root.querySelector(".psa-fab"); tip = root.querySelector(".psa-tip");
    panel = root.querySelector(".psa-panel"); msgs = root.querySelector(".psa-msgs");
    quick = root.querySelector(".psa-quick"); input = root.querySelector(".psa-in"); sendBtn = root.querySelector(".psa-send");

    QUICK.forEach(function (c) {
      var b = el("button", "psa-chip"); b.type = "button"; b.textContent = c.l;
      b.addEventListener("click", function () { ask(c.q, c.l.replace(/^[^\w]+/, "")); });
      quick.appendChild(b);
    });

    fab.addEventListener("click", open);
    tip.addEventListener("click", open);
    root.querySelector(".psa-x").addEventListener("click", close);
    root.querySelector(".psa-scrim").addEventListener("click", close);
    root.querySelector(".psa-form").addEventListener("submit", function (e) { e.preventDefault(); var v = input.value; input.value = ""; ask(v); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen) close(); });
    window.addEventListener("resize", place);
    if (window.visualViewport) { visualViewport.addEventListener("resize", fitViewport); visualViewport.addEventListener("scroll", fitViewport); }
    place(); setTimeout(place, 800); setTimeout(place, 2500);
    try {   /* page dheere load ho (jaise product ka action bar) to button ki jagah dobara tay ho */
      var tmr = null, mo = new MutationObserver(function () { clearTimeout(tmr); tmr = setTimeout(place, 450); });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
      setTimeout(function () { mo.disconnect(); }, 20000);
    } catch (e) {}
    try {
      if (!sessionStorage.getItem("psa_tip")) {
        setTimeout(function () { if (!isOpen) { tip.classList.add("show"); sessionStorage.setItem("psa_tip", "1"); setTimeout(function () { tip.classList.remove("show"); }, 6500); } }, 4000);
      }
    } catch (e) {}
  }

  /* neeche chipke hue bar (mobile nav, product page ka action bar) ke upar button rakho */
  function place() {
    var off = 16;
    try {
      var vh = window.innerHeight, vw = window.innerWidth, top = vh, nodes = document.querySelectorAll("body *");
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n.closest("#psa-root") || n.offsetHeight < 30 || n.offsetHeight > 170 || n.offsetWidth < vw * 0.6) continue;
        var cs = getComputedStyle(n);
        if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden") continue;
        var r = n.getBoundingClientRect();
        if (r.bottom >= vh - 2 && r.top < top) top = r.top;
      }
      if (top < vh) off = Math.round(vh - top) + 14;
    } catch (e) {}
    root.style.setProperty("--psa-b", off + "px");
  }
  function fitViewport() {
    if (!isOpen || !window.visualViewport || window.innerWidth > 640) { panel.style.bottom = ""; panel.style.height = ""; return; }
    var vv = visualViewport;
    panel.style.bottom = Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + "px";
    panel.style.height = Math.min(680, vv.height * 0.92) + "px";
    scrollDown();
  }

  function open() {
    if (isOpen) return;
    isOpen = true; root.classList.add("psa-open");
    fab.setAttribute("aria-expanded", "true"); tip.classList.remove("show");
    if (window.innerWidth <= 640) document.documentElement.style.overflow = "hidden";
    if (!welcomed) { welcomed = true; welcome(); }
    fitViewport();
    setTimeout(function () { if (window.innerWidth > 640) input.focus(); scrollDown(); }, 330);
  }
  function close() {
    if (!isOpen) return;
    isOpen = false; root.classList.remove("psa-open");
    fab.setAttribute("aria-expanded", "false");
    document.documentElement.style.overflow = "";
    panel.style.bottom = ""; panel.style.height = "";
    setTimeout(function () { try { fab.focus(); } catch (e) {} }, 320);
  }

  /* ---------------- rendering ---------------- */
  function scrollDown() { msgs.scrollTop = msgs.scrollHeight; }
  function userMsg(text) { var m = el("div", "psa-m psa-u"); m.textContent = text; msgs.appendChild(m); scrollDown(); }
  function typingOn() { var d = el("div", "psa-m psa-dots"); d.innerHTML = "<i></i><i></i><i></i>"; msgs.appendChild(d); scrollDown(); return d; }

  function linksBlock(list) {
    if (!list || !list.length) return null;
    var w = el("div", "psa-links");
    list.forEach(function (l) { var a = el("a", "psa-link"); a.href = l.h; a.textContent = l.t + " \u2192"; w.appendChild(a); });
    return w;
  }
  function chipsBlock(list) {
    var w = el("div", "psa-chips");
    list.forEach(function (c) { var b = el("button", "psa-chip"); b.type = "button"; b.textContent = c.l; b.addEventListener("click", function () { ask(c.q, c.show || c.l); }); w.appendChild(b); });
    return w;
  }
  function cardsBlock(rows) {
    var w = el("div", "psa-cards");
    rows.forEach(function (p) {
      var a = el("a", "psa-card"); a.href = "product.html?id=" + encodeURIComponent(p.id);
      var ci = el("div", "psa-ci"); var im = firstImage(p);
      if (im) { var i = el("img"); i.src = im; i.alt = ""; i.loading = "lazy"; ci.appendChild(i); } else ci.textContent = "\uD83D\uDECD\uFE0F";
      var cb = el("div", "psa-cb");
      var n = el("div", "psa-cn"); n.textContent = p.name || "Product";
      var pr = el("div", "psa-cp"); var b = el("b"); b.textContent = money(p.price); pr.appendChild(b);
      var oldP = Number(p.old_price), nowP = Number(p.price);
      if (oldP > nowP && nowP > 0) {
        var d = el("del"); d.textContent = money(oldP); pr.appendChild(d);
        var pc = Math.round((oldP - nowP) / oldP * 100);
        if (pc > 0) { var em = el("em"); em.textContent = pc + "% off"; pr.appendChild(em); }
      }
      cb.appendChild(n); cb.appendChild(pr);
      if (Number(p.rating) > 0) { var r = el("div", "psa-cr"); r.textContent = "\u2605 " + Number(p.rating).toFixed(1) + (Number(p.review_count) > 0 ? " (" + Number(p.review_count).toLocaleString("en-IN") + ")" : ""); cb.appendChild(r); }
      var s = el("div", "psa-cs"); s.textContent = "In stock"; cb.appendChild(s);
      a.appendChild(ci); a.appendChild(cb); w.appendChild(a);
    });
    return w;
  }
  function couponsBlock(rows) {
    var w = el("div", "psa-b"); w.style.gap = "8px"; w.style.animation = "none";
    rows.forEach(function (c) {
      var box = el("div", "psa-coupon");
      var fixed = String(c.discount_type || "").toLowerCase() === "fixed";
      var dv = Number(c.discount_value);
      var dtext = dv > 0 ? (fixed ? money(dv) + " OFF" : dv + "% OFF") : "";
      var h = el("h4"); h.textContent = (c.title || "Coupon") + (dtext ? " \u2013 " + dtext : ""); box.appendChild(h);
      if (c.description) { var p = el("p"); p.textContent = c.description; box.appendChild(p); }
      var meta = [];
      if (Number(c.minimum_order) > 0) meta.push("Min order " + money(c.minimum_order));
      if (Number(c.maximum_discount) > 0) meta.push("Max discount " + money(c.maximum_discount));
      if (meta.length) { var m = el("p"); m.textContent = meta.join(" \u00B7 "); box.appendChild(m); }
      if (c.code) {
        var row = el("div", "psa-cc"); var code = el("span", "psa-code"); code.textContent = c.code;
        var cp = el("button", "psa-copy"); cp.type = "button"; cp.textContent = "Copy";
        cp.addEventListener("click", function () {
          try { navigator.clipboard.writeText(String(c.code)).then(function () { cp.textContent = "Copied"; setTimeout(function () { cp.textContent = "Copy"; }, 1500); }); } catch (e) {}
        });
        row.appendChild(code); row.appendChild(cp); box.appendChild(row);
      }
      w.appendChild(box);
    });
    return w;
  }

  /* blocks -> screen */
  function render(blocks) {
    var wrap = el("div", "psa-m psa-b");
    blocks.forEach(function (b) {
      var node = null;
      if (b.t === "text") { node = el("div", "psa-t", rich(b.v)); }
      else if (b.t === "note") { node = el("div", "psa-note"); node.textContent = b.v; }
      else if (b.t === "links") node = linksBlock(b.v);
      else if (b.t === "chips") node = chipsBlock(b.v);
      else if (b.t === "cards") node = cardsBlock(b.v);
      else if (b.t === "coupons") node = couponsBlock(b.v);
      if (node) wrap.appendChild(node);
    });
    msgs.appendChild(wrap); scrollDown();
  }

  var CAT_CHIPS = KB.categories.map(function (c) { return { l: c.icon + " " + c.name, q: "category:" + c.id, show: c.name }; });

  function welcome() {
    render([
      { t: "text", v: "Hi! I\u2019m the **PS Maart assistant**. I can help you find products, check offers and explain delivery, returns and payments." },
      { t: "text", v: "Try: **watch under 1000**, **cheapest earbuds**, or pick an option below." },
      { t: "chips", v: CAT_CHIPS }
    ]);
  }

  /* ---------------- input handling ---------------- */
  function maskDigits(t) { return t.replace(/\d[\d\s-]{7,}\d/g, "\u2022\u2022\u2022\u2022"); }
  async function ask(text, shown) {
    text = String(text || "").trim().slice(0, 200);
    if (!text || busy) return;
    if (Date.now() - lastAt < 350) return;
    lastAt = Date.now();
    var sensitive = isSensitive(text);
    userMsg(sensitive ? maskDigits(text).replace(/\d{3,}/g, "\u2022\u2022\u2022") : (shown || text));
    busy = true; sendBtn.disabled = true;
    var dots = typingOn();
    var out;
    try { out = await respond(text, sensitive); }
    catch (e) {
      out = [{ t: "text", v: "Sorry, something went wrong on my side. Please try again, or contact our Support team." }, { t: "links", v: [{ t: "Contact Support", h: "contact.html" }] }];
    }
    await sleep(380);
    dots.remove(); render(out);
    busy = false; sendBtn.disabled = false;
  }

  function isSensitive(t) {
    var compact = t.replace(/[\s-]/g, "");
    if (/\d{9,}/.test(compact)) return true;
    return /\b(otp|cvv|pin|password|passcode)\b/i.test(t) && /\d{3,}/.test(t);
  }

  /* ---------------- brain ---------------- */
  var STOP = {};
  ("show me find search looking look for want need buy get give please pls i im i'm am a an the some any do you have there is are can could would like to of in on with and or my your our us we it this that these those best good great nice top new latest cheap cheapest products product item items thing things something anything sell selling available online rs rupees rupee inr price priced cost under below above over between budget less more than upto up within max min from at about what which where how many much").split(" ").forEach(function (w) { STOP[w] = 1; });

  function singular(w) {
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + "y";
    if (w.length > 4 && /(ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function num(s) {
    s = String(s || "").toLowerCase().replace(/,/g, "");
    var k = /k$/.test(s); var n = parseFloat(s);
    if (isNaN(n)) return null;
    return Math.round(k ? n * 1000 : n);
  }
  function parseQuery(text) {
    var t = " " + String(text).toLowerCase().replace(/[\u20B9]/g, " rs ").replace(/[^a-z0-9\s.,&'-]/g, " ") + " ";
    var min = null, max = null, sort = null, m;
    var N = "([0-9][0-9,.]*k?)";
    if ((m = t.match(new RegExp("between\\s+(?:rs\\.?\\s*)?" + N + "\\s*(?:and|to|-)\\s*(?:rs\\.?\\s*)?" + N)))) { min = num(m[1]); max = num(m[2]); t = t.replace(m[0], " "); }
    else if ((m = t.match(new RegExp("\\b" + N + "\\s*(?:to|-)\\s*" + N + "\\b")))) { min = num(m[1]); max = num(m[2]); t = t.replace(m[0], " "); }
    if ((m = t.match(new RegExp("(?:under|below|less than|upto|up to|within|maximum|max|budget(?: of)?)\\s*(?:rs\\.?|inr)?\\s*" + N)))) { max = num(m[1]); t = t.replace(m[0], " "); }
    if ((m = t.match(new RegExp("(?:above|over|more than|minimum|min)\\s*(?:rs\\.?|inr)?\\s*" + N)))) { min = num(m[1]); t = t.replace(m[0], " "); }
    if (min != null && max != null && min > max) { var x = min; min = max; max = x; }
    if (/\b(cheapest|lowest price|low price|lowest|cheaper|least expensive)\b/.test(t)) sort = "price_asc";
    else if (/\b(most expensive|highest price|expensive|premium|costly)\b/.test(t)) sort = "price_desc";
    else if (/\b(best|top rated|top-rated|highest rated|popular|bestseller|best seller|trending)\b/.test(t)) sort = "rating";
    t = t.replace(/\b(cheapest|lowest price|low price|lowest|cheaper|least expensive|most expensive|highest price|expensive|premium|costly|top rated|top-rated|highest rated|bestseller|best seller|popular|trending)\b/g, " ");
    var terms = [], seen = {};
    t.split(/[\s,.&]+/).forEach(function (w) {
      w = w.replace(/^['-]+|['-]+$/g, "");
      if (w.length < 2 || STOP[w] || /^\d+$/.test(w)) return;
      var s = singular(w);
      if (!seen[s]) { seen[s] = 1; terms.push(s); }
    });
    return { terms: terms, min: min, max: max, sort: sort };
  }

  function categoryFor(terms) {
    if (!terms.length) return null;
    for (var i = 0; i < KB.categories.length; i++) {
      var words = KB.categories[i].words.map(singular);
      if (terms.every(function (t) { return words.indexOf(t) >= 0; })) return KB.categories[i];
    }
    return null;
  }

  var COLS = "id,name,brand,category_id,subcategory,price,old_price,image_url,image_urls,rating,review_count,stock";
  function cleanTerm(t) { return String(t).replace(/[%,()*\\"']/g, " ").trim(); }

  async function fetchProducts(q) {
    var variants = [{ cols: COLS, hidden: true }, { cols: COLS, hidden: false }, { cols: "*", hidden: false }];
    for (var i = 0; i < variants.length; i++) {
      try {
        var qb = supabaseClient.from("products").select(variants[i].cols).eq("status", "approved").gt("stock", 0);
        if (variants[i].hidden) qb = qb.eq("listing_hidden", false);
        if (q.cat) qb = qb.eq("category_id", q.cat);
        if (q.min != null) qb = qb.gte("price", q.min);
        if (q.max != null) qb = qb.lte("price", q.max);
        var terms = (q.terms || []).map(cleanTerm).filter(Boolean);
        if (terms.length) {
          qb = qb.or(terms.map(function (t) { return "name.ilike.%" + t + "%,subcategory.ilike.%" + t + "%,brand.ilike.%" + t + "%"; }).join(","));
        }
        if (q.sort === "price_asc") qb = qb.order("price", { ascending: true });
        else if (q.sort === "price_desc") qb = qb.order("price", { ascending: false });
        else qb = qb.order("review_count", { ascending: false, nullsFirst: false });
        var r = await qb.limit(40);
        if (!r.error) return r.data || [];
      } catch (e) { /* agla variant */ }
    }
    throw new Error("products query failed");
  }

  function rank(rows, terms, sort) {
    if (sort === "price_asc" || sort === "price_desc") return rows;   /* server ne price se sort kiya hai */
    if (sort === "rating") return rows.slice().sort(function (a, b) { return (Number(b.rating) || 0) - (Number(a.rating) || 0) || (Number(b.review_count) || 0) - (Number(a.review_count) || 0); });
    if (!terms.length) return rows;
    function score(p) {
      var n = String(p.name || "").toLowerCase(), b = String(p.brand || "").toLowerCase(), s = String(p.subcategory || "").toLowerCase(), sc = 0;
      terms.forEach(function (t) { if (n.indexOf(t) >= 0) sc += 3; if (b.indexOf(t) >= 0) sc += 2; if (s.indexOf(t) >= 0) sc += 2; });
      return sc;
    }
    return rows.slice().sort(function (a, b) { return score(b) - score(a) || (Number(b.review_count) || 0) - (Number(a.review_count) || 0); });
  }

  /* galat spelling: sirf store ke asli shabdon se milan */
  var vocab = null;
  function dl(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      var c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  async function loadVocab() {
    if (vocab) return vocab;
    vocab = {};
    try {
      var r = await supabaseClient.from("products").select("name,brand,subcategory").eq("status", "approved").limit(600);
      (r.data || []).forEach(function (p) {
        (String(p.name || "") + " " + String(p.brand || "") + " " + String(p.subcategory || "")).toLowerCase().split(/[^a-z]+/).forEach(function (w) {
          if (w.length >= 3) vocab[w] = (vocab[w] || 0) + 1;
        });
      });
    } catch (e) {}
    return vocab;
  }
  async function correct(terms) {
    var v = await loadVocab(), words = Object.keys(v), changed = false, out = [];
    terms.forEach(function (t) {
      if (t.length < 4 || words.some(function (w) { return w.indexOf(t) >= 0; })) { out.push(t); return; }
      var best = null, bd = 99;
      words.forEach(function (w) {
        var d = dl(t, singular(w));
        var lim = t.length <= 5 ? 1 : 2;
        if (d <= lim && (d < bd || (d === bd && v[w] > (v[best] || 0)))) { best = w; bd = d; }
      });
      if (best) { out.push(singular(best)); changed = true; } else out.push(t);
    });
    return changed ? out : null;
  }

  function describe(q, catName) {
    var parts = [];
    if (q.terms.length) parts.push("\u201C" + q.terms.join(" ") + "\u201D");
    else if (catName) parts.push(catName);
    var s = parts.join(" ");
    if (q.min != null && q.max != null) s += " between " + money(q.min) + " and " + money(q.max);
    else if (q.max != null) s += " under " + money(q.max);
    else if (q.min != null) s += " above " + money(q.min);
    return s.trim() || "your search";
  }
  function productsLink(q) {
    var p = [];
    if (q.cat) p.push("cat=" + q.cat);
    if (q.terms && q.terms.length) p.push("q=" + encodeURIComponent(q.terms.join(" ")));
    return "products.html" + (p.length ? "?" + p.join("&") : "");
  }

  var PAGE = 4;
  async function productSearch(q) {
    if (!hasDB()) return [{ t: "text", v: "Product search isn\u2019t available on this page right now. Please open the Products page." }, { t: "links", v: [{ t: "Browse products", h: "products.html" }] }];
    var cat = q.cat ? KB.categories.filter(function (c) { return c.id === q.cat; })[0] : null;
    var rows = rank(await fetchProducts(q), q.terms, q.sort);
    var fixedNote = "";
    if (!rows.length && q.terms.length) {
      var fixed = await correct(q.terms);
      if (fixed) {
        var q2 = { terms: fixed, cat: q.cat, min: q.min, max: q.max, sort: q.sort };
        var r2 = rank(await fetchProducts(q2), fixed, q.sort);
        if (r2.length) { rows = r2; q = q2; fixedNote = "Showing results for \u201C" + fixed.join(" ") + "\u201D."; }
      }
    }
    if (!rows.length) {
      return [
        { t: "text", v: "I couldn\u2019t find products for " + describe(q, cat && cat.name) + " right now. Try another name, a different budget, or browse a category." },
        { t: "chips", v: CAT_CHIPS },
        { t: "links", v: [{ t: "Browse all products", h: "products.html" }, { t: "Contact Support", h: "contact.html" }] }
      ];
    }
    last = { q: q, rows: rows, shown: 0 };
    return pageOfResults(true, fixedNote, cat);
  }
  function pageOfResults(first, fixedNote, cat) {
    var q = last.q, from = last.shown, slice = last.rows.slice(from, from + PAGE);
    last.shown = from + slice.length;
    var blocks = [];
    if (first) {
      var intro = (fixedNote ? fixedNote + " " : "") + "Here " + (last.rows.length === 1 ? "is 1 match" : "are the top matches") + " for " + describe(q, cat && cat.name) + (q.sort === "price_asc" ? ", lowest price first" : q.sort === "price_desc" ? ", highest price first" : "") + ":";
      blocks.push({ t: "text", v: intro });
    }
    blocks.push({ t: "cards", v: slice });
    var more = [];
    if (last.shown < last.rows.length) more.push({ l: "Show more", q: "show more" });
    if (q.sort !== "price_asc") more.push({ l: "Cheapest first", q: "cheaper" });
    var links = [{ t: "See all results", h: productsLink(q) }];
    blocks.push({ t: "links", v: links });
    if (more.length) blocks.push({ t: "chips", v: more });
    if (first) blocks.push({ t: "note", v: "Prices and stock are shown as of now. The final price is confirmed at checkout." });
    else if (last.shown >= last.rows.length) blocks.push({ t: "note", v: "That\u2019s all I have for this search." });
    return blocks;
  }

  async function offers() {
    if (!hasDB()) return [{ t: "text", v: "You can see all offers on the Coupons page." }, { t: "links", v: [{ t: "Coupons", h: "coupons.html" }] }];
    var coupons = null, deals = [];
    try {
      var r = await supabaseClient.from("coupons").select("*").eq("active", true).order("created_at", { ascending: false }).limit(5);
      if (!r.error) coupons = r.data || [];
    } catch (e) {}
    try {
      var qb = supabaseClient.from("products").select(COLS).eq("status", "approved").gt("stock", 0);
      var p = await qb.order("review_count", { ascending: false, nullsFirst: false }).limit(60);
      if (!p.error) {
        deals = (p.data || []).filter(function (x) { return Number(x.old_price) > Number(x.price) && Number(x.price) > 0; })
          .sort(function (a, b) { return (1 - b.price / b.old_price) - (1 - a.price / a.old_price); }).slice(0, 4);
      }
    } catch (e) {}
    var out = [];
    if (coupons === null && !deals.length) {
      return [{ t: "text", v: "I couldn\u2019t load offers right now. Please check the Coupons page." }, { t: "links", v: [{ t: "Coupons", h: "coupons.html" }] }];
    }
    if (coupons && coupons.length) {
      out.push({ t: "text", v: "**Active coupons** on PS Maart:" });
      out.push({ t: "coupons", v: coupons });
      out.push({ t: "note", v: "Coupons apply on eligible orders. Minimum order and limits are as shown on each coupon." });
    } else if (coupons) {
      out.push({ t: "text", v: "There are no active coupons right now." });
    }
    if (deals.length) {
      out.push({ t: "text", v: "**Products with a price drop** right now:" });
      out.push({ t: "cards", v: deals });
    }
    out.push({ t: "links", v: [{ t: "All coupons", h: "coupons.html" }, { t: "Gift Cards", h: "gift-cards.html" }] });
    return out;
  }

  function kbBlocks(f) {
    var b = f.paras.map(function (p) { return { t: "text", v: p }; });
    if (f.links && f.links.length) b.push({ t: "links", v: f.links });
    return b;
  }

  async function respond(text, sensitive) {
    var raw = text.trim();
    var low = raw.toLowerCase();

    if (sensitive) {
      return [{ t: "text", v: "Please **don\u2019t share OTPs, CVV, PINs, passwords or card numbers** here. I can\u2019t use them, and PS Maart will never ask you for them in chat." },
        { t: "text", v: "I\u2019ve hidden that message. What would you like help with?" },
        { t: "chips", v: [{ l: "Find a product", q: "find a product" }, { l: "Offers", q: "offers" }, { l: "Contact Support", q: "contact support" }] }];
    }

    if (low.indexOf("category:") === 0) {
      var cid = parseInt(low.slice(9), 10);
      var cat = KB.categories.filter(function (c) { return c.id === cid; })[0];
      if (cat) return productSearch({ terms: [], cat: cat.id, min: null, max: null, sort: null });
    }
    if (/^(hi+|hello+|hey+|hola|namaste|yo|good (morning|afternoon|evening))\b/.test(low) && low.length < 30) {
      return [{ t: "text", v: "Hello! \uD83D\uDC4B How can I help you shop today?" }, { t: "chips", v: CAT_CHIPS }];
    }
    if (/\b(thanks|thank you|thx|ty)\b/.test(low) && low.length < 40) return [{ t: "text", v: "You\u2019re welcome! Ask me anything else about products, offers or policies." }];
    if (/^(bye|goodbye|see you|ok bye)\b/.test(low)) return [{ t: "text", v: "Goodbye! Happy shopping at PS Maart. \uD83D\uDECD\uFE0F" }];
    if (/\b(are you (a )?(bot|human|real|ai|person)|who are you|what are you)\b/.test(low)) {
      return [{ t: "text", v: "I\u2019m PS Maart\u2019s **automated shopping assistant**, not a person. I use our store\u2019s real product information and policies. For personal help, contact Support." },
        { t: "links", v: [{ t: "Contact Support", h: "contact.html" }] }];
    }
    if (/^(help|menu|options|start|what can you do|what do you do)\b/.test(low)) {
      return [{ t: "text", v: "I can help you:\n\u2022 **Find products** (e.g. \u201Cwatch under 1000\u201D)\n\u2022 **Browse categories**\n\u2022 See **offers & coupons**\n\u2022 Understand **delivery, returns, refunds & payments**\n\u2022 Reach the right page for **orders & support**" }, { t: "chips", v: CAT_CHIPS }];
    }
    if (/\b(my orders?|order status|order details|track(ing)?( my| an| the)? (order|parcel|package)?|where is my|parcel|package|order\s*(#|no\.?|number|id)|#\d{3,})\b/.test(low)) {
      return [{ t: "text", v: KB.orderHelp.paras[0] }, { t: "text", v: KB.orderHelp.paras[1] }, { t: "links", v: KB.orderHelp.links }];
    }

    /* offers: sirf tab jab saath me koi product ka naam na ho (jaise "show me offers") */
    var offerRe = /\b(offers?|coupons?|deals?|discounts?|sale|promo|promotions?|vouchers?)\b/i;
    if (offerRe.test(low)) {
      var pq0 = parseQuery(raw.replace(new RegExp(offerRe.source, "gi"), " "));
      if (!pq0.terms.length && pq0.min == null && pq0.max == null) return offers();
    }

    var productIntent = /\b(show|find|buy|looking for|search|want|need|get me|under|below|above|price|cost|cheap|cheapest|best)\b/.test(low) && !/\b(policy|how|can i|do you|is there|what is|when|why)\b/.test(low);
    if (!productIntent) {
      for (var i = 0; i < KB.faqs.length; i++) {
        if (KB.faqs[i].test.test(raw)) return kbBlocks(KB.faqs[i]);
      }
    }

    if (/\b(categor(y|ies)|what (do you|can i) (sell|buy)|browse|shop by|departments?)\b/.test(low)) {
      return [{ t: "text", v: "Here are our categories. Tap one to see products:" }, { t: "chips", v: CAT_CHIPS }, { t: "links", v: [{ t: "Browse all products", h: "products.html" }] }];
    }

    if (/^(more|show more|show me more|next|more results|see more|more please)$/.test(low) && last) {
      if (last.shown >= last.rows.length) return [{ t: "text", v: "That\u2019s all I have for this search. You can see more on the Products page." }, { t: "links", v: [{ t: "See all results", h: productsLink(last.q) }] }];
      return pageOfResults(false);
    }
    if (/^(cheaper|cheapest|lower price|less expensive|sort by price)( please| first| one| ones| options?)?$/.test(low) && last) {
      var q3 = { terms: last.q.terms, cat: last.q.cat, min: last.q.min, max: last.q.max, sort: "price_asc" };
      return productSearch(q3);
    }
    if (/^(find a product|find product|search|search products?|show products?|products?)$/.test(low)) {
      return [{ t: "text", v: "What are you looking for? Type a product name (like **\u201Cheadphones\u201D**), add a budget (like **\u201Cunder 1500\u201D**), or pick a category:" }, { t: "chips", v: CAT_CHIPS }];
    }

    /* baaki sab: product search */
    var pq = parseQuery(raw);
    var catMatch = categoryFor(pq.terms);
    if (catMatch) { pq.cat = catMatch.id; pq.terms = []; }
    if (!pq.terms.length && !pq.cat && pq.min == null && pq.max == null && !pq.sort) {
      return [{ t: "text", v: "I didn\u2019t quite get that. I can help with products, offers, delivery, returns, refunds and payments. Try a product name or pick an option:" }, { t: "chips", v: CAT_CHIPS },
        { t: "links", v: [{ t: "Help Center", h: "help-center.html" }, { t: "Contact Support", h: "contact.html" }] }];
    }
    return productSearch(pq);
  }

  window.PSAssistant = { open: open, close: close, ask: ask };

  function init() { try { build(); } catch (e) { /* assistant fail ho to site par asar nahi */ } }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
