/* PS Maart - Animated Order Tracking (Phase 4)
   Sirf asli record dikhata hai:
   - status = seller_orders.status (ya shipment na ho to orders.status)
   - waqt = order_status_events (agar hai) ya orders.created_at (order placed)
   - purane orders jinki history nahi hai: sirf "Last updated" likha jata hai, koi guess ki hui date nahi
   - delivery ki koi tareekh khud se nahi banayi jati */
(function () {
  "use strict";
  if (window.PSTrack) return;

  var STAGES = [
    { k: "placed", label: "Order Placed" },
    { k: "confirmed", label: "Confirmed" },
    { k: "packed", label: "Packed" },
    { k: "shipped", label: "Shipped" },
    { k: "out_for_delivery", label: "Out for Delivery" },
    { k: "delivered", label: "Delivered" }
  ];
  var KEYS = STAGES.map(function (s) { return s.k; });

  var I = {
    placed: '<path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    confirmed: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.8"/>',
    packed: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5v-9z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>',
    shipped: '<path d="M2 6h11v9H2z"/><path d="M13 9h4l3 3v3h-7z"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
    out_for_delivery: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    delivered: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M9 15l2.2 2.2L15.5 13"/>',
    cancelled: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    ret: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'
  };
  function icon(k) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (I[k] || I.placed) + "</svg>";
  }

  var css =
    ".pst{margin:14px 0 6px}" +
    ".pst-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-bottom:10px}" +
    ".pst-title{font-weight:700;color:#43250f;font-size:15px}" +
    ".pst-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:999px;font-size:12.5px;font-weight:700;background:#fbf0d4;color:#7a5410;border:1px solid #ecd48e}" +
    ".pst-badge.ok{background:#e6f4ea;color:#137333;border-color:#b7dfc3}" +
    ".pst-badge.bad{background:#fdecea;color:#b3261e;border-color:#f3b8b3}" +
    ".pst-info{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13.5px;color:#5c4a38;margin:0 0 10px}" +
    ".pst-info b{color:#21170f}" +
    ".pst-ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}" +
    ".pst-step{position:relative;display:flex;gap:14px;min-height:72px}" +
    ".pst-step:last-child{min-height:0}" +
    ".pst-dot{flex:0 0 40px;width:40px;height:40px;border-radius:50%;background:#fff;border:2px solid #e3d6b8;color:#b6a584;display:flex;align-items:center;justify-content:center;position:relative;z-index:2;transform:scale(.55);opacity:0;transition:transform .45s cubic-bezier(.2,1.4,.4,1),opacity .3s ease,background .3s;transition-delay:calc(var(--i) * .32s)}" +
    ".pst-dot svg{width:20px;height:20px}" +
    ".pst-body{padding:2px 0 16px;min-width:0}" +
    ".pst-step:last-child .pst-body{padding-bottom:0}" +
    ".pst-label{font-weight:700;font-size:15px;color:#9a8a73;line-height:1.3}" +
    ".pst-time{font-size:12.5px;color:#8c7865;margin-top:2px}" +
    ".pst-time i{font-style:normal;opacity:.85}" +
    ".pst-step:not(:last-child)::before{content:'';position:absolute;left:19px;top:40px;height:calc(100% - 40px);width:2px;background:#eadfc6}" +
    ".pst-step:not(:last-child)::after{content:'';position:absolute;left:19px;top:40px;height:calc(100% - 40px);width:2px;background:linear-gradient(180deg,#f3cf72,#c9922e);transform:scaleY(0);transform-origin:top;transition:transform .5s ease;transition-delay:calc(var(--i) * .32s + .25s)}" +
    ".pst-in .pst-dot{transform:scale(1);opacity:1}" +
    ".pst-in .pst-step.fill::after{transform:scaleY(1)}" +
    ".pst-step.done .pst-dot{background:linear-gradient(135deg,#f9e2a2,#c9922e);border-color:#b78122;color:#43250f}" +
    ".pst-step.done .pst-label{color:#2b1a0c}" +
    ".pst-step.current .pst-dot{background:#43250f;border-color:#c9922e;color:#f7dd9b}" +
    ".pst-in .pst-step.current .pst-dot{animation:pstPulse 1.9s ease-out infinite;animation-delay:calc(var(--i) * .32s + .5s)}" +
    ".pst-step.current .pst-label{color:#43250f}" +
    ".pst-step.final.done .pst-dot{background:linear-gradient(135deg,#46b866,#188038);border-color:#137333;color:#fff}" +
    ".pst-step.skipped .pst-dot{border-style:dashed;color:#cbbd9f}" +
    ".pst-step.skipped .pst-label{color:#b5a68c;font-weight:600}" +
    ".pst-step.cancel .pst-dot{background:#fdecea;border-color:#c0392b;color:#c0392b}" +
    ".pst-step.cancel .pst-label{color:#b3261e}" +
    ".pst-step.pre-cancel::after{background:#c0392b!important}" +
    "@keyframes pstPulse{0%{box-shadow:0 0 0 0 rgba(201,146,46,.55)}70%{box-shadow:0 0 0 13px rgba(201,146,46,0)}100%{box-shadow:0 0 0 0 rgba(201,146,46,0)}}" +
    ".pst-note{margin-top:12px;font-size:13px;color:#7a6753}" +
    ".pst-ret{margin-top:18px;padding-top:14px;border-top:1px dashed #e3d6b8}" +
    "@media(min-width:720px){" +
      ".pst-ol{flex-direction:row}" +
      ".pst-step{flex:1;flex-direction:column;align-items:center;text-align:center;gap:10px;min-height:0}" +
      ".pst-step:last-child{min-height:0}" +
      ".pst-body{padding:0 6px}" +
      ".pst-step:not(:last-child)::before,.pst-step:not(:last-child)::after{left:calc(50% + 26px);right:calc(-50% + 26px);top:19px;height:2px;width:auto}" +
      ".pst-step:not(:last-child)::after{transform:scaleX(0);transform-origin:left}" +
      ".pst-in .pst-step.fill::after{transform:scaleX(1)}" +
    "}" +
    "@media(prefers-reduced-motion:reduce){.pst *,.pst *::before,.pst *::after{transition:none!important;animation:none!important}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function key(s) { return String(s == null ? "" : s).trim().toLowerCase().replace(/[\s-]+/g, "_"); }
  function nice(s) { return String(s || "").replace(/_/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }
  function fmt(d) {
    if (!d) return "";
    var t = new Date(d);
    if (isNaN(t.getTime())) return "";
    return t.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
  }

  /* shipment ke liye steps banao - sirf record se */
  function buildSteps(ship, ctx) {
    var st = key(ship.status) || "placed";
    var events = (ship.events || []).slice().sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); });
    var by = {};
    events.forEach(function (e) { by[key(e.status)] = e; });          /* har status ka sabse naya event */
    var hasEvents = events.length > 0;
    var steps = [];

    if (st === "cancelled") {
      steps.push({ k: "placed", label: "Order Placed", icon: "placed", state: "done", time: ctx.createdAt });
      for (var c = 1; c < 5; c++) {
        if (by[KEYS[c]]) steps.push({ k: KEYS[c], label: STAGES[c].label, icon: KEYS[c], state: "done", time: by[KEYS[c]].created_at });
      }
      var ce = by.cancelled;
      steps.push({
        k: "cancelled", label: "Cancelled", icon: "cancelled", state: "cancel",
        time: ce ? ce.created_at : (ship.updated_at || ""), timeLabel: ce ? "" : (ship.updated_at ? "Last updated" : "")
      });
      return { steps: steps, cancelled: true, unknown: "" };
    }

    var cur = KEYS.indexOf(st), unknown = "";
    if (cur < 0) { unknown = st; cur = 0; }                           /* anjaan status ko guess nahi karte */
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i], step = { k: k, label: STAGES[i].label, icon: k, time: "", timeLabel: "" };
      if (i === 0) step.time = ctx.createdAt;
      else if (by[k]) step.time = by[k].created_at;
      if (i < cur) step.state = (!hasEvents || i === 0 || by[k]) ? "done" : "skipped";
      else if (i === cur) {
        step.state = i === KEYS.length - 1 ? "done final" : "current";
        if (i > 0 && !by[k] && !unknown && ship.updated_at) { step.time = ship.updated_at; step.timeLabel = "Last updated"; }
      } else step.state = "todo";
      if (i === KEYS.length - 1) step.state += (step.state.indexOf("final") < 0 ? " final" : "");
      steps.push(step);
    }
    return { steps: steps, cancelled: false, unknown: unknown, cur: cur };
  }

  function stepsHtml(steps, seed) {
    var n = steps.length;
    return '<ol class="pst-ol" role="list">' + steps.map(function (s, i) {
      var cls = "pst-step " + s.state;
      var next = steps[i + 1];
      if (next && next.state.indexOf("todo") < 0) cls += " fill";
      if (next && next.state.indexOf("cancel") >= 0) cls += " pre-cancel";
      var t = s.time ? '<div class="pst-time">' + (s.timeLabel ? "<i>" + esc(s.timeLabel) + ":</i> " : "") + esc(fmt(s.time)) + "</div>" : "";
      return '<li class="' + cls + '" style="--i:' + i + '"' + (s.state.indexOf("current") >= 0 ? ' aria-current="step"' : "") + ">" +
        '<div class="pst-dot">' + icon(s.icon) + "</div>" +
        '<div class="pst-body"><div class="pst-label">' + esc(s.label) + "</div>" + t + "</div></li>";
    }).join("") + "</ol>";
  }

  var seen = {};   /* jo animation ek baar chal chuki, refresh par dobara na chale */
  function badgeHtml(status) {
    var k = key(status) || "placed";
    var cls = k === "delivered" ? "ok" : (k === "cancelled" ? "bad" : "");
    var lab = k === "cancelled" ? "Cancelled" : (KEYS.indexOf(k) >= 0 ? STAGES[KEYS.indexOf(k)].label : nice(k));
    return '<span class="pst-badge ' + cls + '">' + esc(lab) + "</span>";
  }

  /* ek shipment ka poora tracker */
  function shipmentHtml(ship, ctx, opts) {
    opts = opts || {};
    var r = buildSteps(ship, ctx);
    var sk = [ctx.orderId, ship.id || "o", key(ship.status)].join("-");
    var info = "";
    if (ship.tracking_number) info += "<span>Tracking number: <b>" + esc(ship.tracking_number) + "</b></span>";
    if (ship.shipping_provider) info += "<span>Courier: <b>" + esc(ship.shipping_provider) + "</b></span>";
    var title = opts.title ? '<span class="pst-title">' + esc(opts.title) + "</span>" : "";
    var note = r.unknown ? '<div class="pst-note">Current status: <b>' + esc(nice(r.unknown)) + "</b></div>" : "";
    var html = '<div class="pst' + (seen[sk] ? " pst-in" : "") + '" data-sk="' + esc(sk) + '">' +
      '<div class="pst-head">' + title + badgeHtml(ship.status) + "</div>" +
      (info ? '<div class="pst-info">' + info + "</div>" : "") +
      stepsHtml(r.steps) + note + "</div>";
    return html;
  }

  /* return / refund ka chhota timeline - sirf return_requests ke record se */
  function returnHtml(rr) {
    if (!rr) return "";
    var s = key(rr.status) || "requested";
    var steps = [{ k: "ret", label: "Return Requested", icon: "ret", state: "done", time: rr.created_at }];
    if (s !== "requested" && s !== "pending") {
      var map = { approved: "Return Approved", rejected: "Return Rejected", refunded: "Refunded" };
      steps.push({
        k: s, label: map[s] || nice(s), icon: s === "rejected" ? "cancelled" : "confirmed",
        state: s === "rejected" ? "cancel" : "done final", time: rr.updated_at || "", timeLabel: rr.updated_at ? "Last updated" : ""
      });
    }
    var sk = "ret-" + (rr.order_id || "") + "-" + s;
    return '<div class="pst pst-ret' + (seen[sk] ? " pst-in" : "") + '" data-sk="' + esc(sk) + '">' +
      '<div class="pst-head"><span class="pst-title">Return / Refund</span></div>' + stepsHtml(steps) +
      (rr.admin_note ? '<div class="pst-note">' + esc(rr.admin_note) + "</div>" : "") + "</div>";
  }

  /* order ka overall status (sabse pichhli shipment ke hisaab se) */
  function overall(order, ships) {
    var os = key(order && order.status);
    if (os === "cancelled") return "cancelled";
    if (!ships || !ships.length) return os || "placed";
    if (ships.every(function (s) { return key(s.status) === "cancelled"; })) return "cancelled";
    var live = ships.filter(function (s) { return key(s.status) !== "cancelled"; });
    var idx = Math.min.apply(null, live.map(function (s) { var i = KEYS.indexOf(key(s.status)); return i < 0 ? 0 : i; }));
    return KEYS[idx];
  }

  /* jab dikhne lage tab animation chalao */
  function observe(root) {
    root = root || document;
    var list = root.querySelectorAll(".pst:not(.pst-in)");
    if (!list.length) return;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function go(el) { el.classList.add("pst-in"); seen[el.getAttribute("data-sk")] = 1; }
    if (reduce || !("IntersectionObserver" in window)) { list.forEach(go); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { go(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.25 });
    list.forEach(function (el) { io.observe(el); });
  }

  /* ---------- data load: sirf logged-in customer ka apna order ---------- */
  async function load(orderId) {
    var id = String(orderId || "");
    if (!/^\d{1,18}$/.test(id)) return { error: "notfound" };
    var s = await supabaseClient.auth.getSession();
    var user = s && s.data && s.data.session ? s.data.session.user : null;
    if (!user) return { error: "login" };

    /* RLS + customer_id filter: dusre ka order kabhi nahi milta */
    var o = await supabaseClient.from("orders").select("*").eq("id", id).eq("customer_id", user.id).maybeSingle();
    if (o.error) return { error: "fail", message: o.error.message };
    if (!o.data) return { error: "notfound" };
    var order = o.data;

    var res = await Promise.all([
      supabaseClient.from("order_items").select("*").eq("order_id", order.id),
      supabaseClient.from("seller_orders").select("*").eq("order_id", order.id),
      supabaseClient.from("order_status_events").select("order_id,seller_order_id,status,created_at").eq("order_id", order.id).order("created_at", { ascending: true }),
      supabaseClient.from("return_requests").select("order_id,status,admin_note,created_at,updated_at").eq("order_id", String(order.id))
    ]);
    var items = (res[0].data) || [];
    var ships = (res[1].data) || [];
    var events = res[2].error ? [] : ((res[2].data) || []);          /* table na ho to purane tareeke se chalega */
    var rets = (res[3].data) || [];

    var products = [];
    var pids = items.map(function (i) { return i.product_id; });
    if (pids.length) { var pr = await supabaseClient.from("products").select("id,name,image_url").in("id", pids); products = pr.data || []; }

    var otps = [];
    if (ships.some(function (x) { return key(x.status) === "out_for_delivery"; })) {
      try { var g = await supabaseClient.rpc("get_delivery_otp", { p_order_id: String(order.id) }); if (g.data && g.data.length) otps = g.data; } catch (e) {}
    }

    ships.forEach(function (sh) {
      sh.events = events.filter(function (e) { return e.seller_order_id != null && String(e.seller_order_id) === String(sh.id); });
    });
    var orderEvents = events.filter(function (e) { return e.seller_order_id == null; });
    return { order: order, items: items, ships: ships, orderEvents: orderEvents, products: products, ret: rets[0] || null, otps: otps };
  }

  window.PSTrack = {
    STAGES: STAGES, shipmentHtml: shipmentHtml, returnHtml: returnHtml, overall: overall,
    badgeHtml: badgeHtml, observe: observe, load: load, fmt: fmt, esc: esc, key: key, nice: nice
  };
})();
