/* PS Maart - home-3d.js
   Sirf homepage ka animation: header shadow, hero tilt, hero pause (screen se bahar), scroll reveal.
   Koi data, Supabase, login ya payment ka code nahi. Koi global variable nahi. Error aaye to chup-chaap ruk jata hai. */
(function () {
  "use strict";
  var d = document;
  function ready(fn) { if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", fn); else fn(); }
  function mq(q) { try { return window.matchMedia && window.matchMedia(q).matches; } catch (e) { return false; } }

  ready(function () {
    try {
      var reduce = mq("(prefers-reduced-motion: reduce)");

      /* 1) header: scroll par halka gehra shadow */
      var hd = d.querySelector(".ps-header");
      if (hd) {
        var tick = false;
        var onScroll = function () {
          if (tick) return; tick = true;
          requestAnimationFrame(function () { hd.classList.toggle("is-scrolled", window.scrollY > 8); tick = false; });
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      }

      /* 2) hero: screen se bahar ho to animation pause, mouse se halka tilt (sirf mouse wale device par) */
      var hero = d.querySelector(".h3d-hero");
      var stage = hero && hero.querySelector(".h3d-stage");
      if (hero && "IntersectionObserver" in window) {
        new IntersectionObserver(function (es) {
          hero.classList.toggle("is-paused", !es[0].isIntersecting);
        }, { threshold: 0.05 }).observe(hero);
      }
      if (stage && !reduce && mq("(hover: hover) and (pointer: fine)")) {
        var raf = 0, rx = 0, ry = 0;
        var apply = function () { raf = 0; stage.style.setProperty("--rx", rx.toFixed(2) + "deg"); stage.style.setProperty("--ry", ry.toFixed(2) + "deg"); };
        hero.addEventListener("mousemove", function (e) {
          var r = hero.getBoundingClientRect();
          ry = ((e.clientX - r.left) / r.width - 0.5) * 14;
          rx = -((e.clientY - r.top) / r.height - 0.5) * 9;
          if (!raf) raf = requestAnimationFrame(apply);
        }, { passive: true });
        hero.addEventListener("mouseleave", function () { rx = 0; ry = 0; if (!raf) raf = requestAnimationFrame(apply); });
      }

      /* 3) scroll reveal: element tabhi chhupta hai jab wo screen ke neeche ho; JS na chale to sab dikhta rehta hai */
      if (reduce || !("IntersectionObserver" in window)) return;
      var items = d.querySelectorAll("[data-h3d-reveal]");
      if (!items.length) return;
      var vh = window.innerHeight || 800;
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          var el = en.target;
          if (el.getAttribute("data-h3d-reveal") === "cats") el.classList.add("h3d-in");
          else { el.classList.remove("h3d-pre"); el.classList.add("h3d-in-view"); }
          io.unobserve(el);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
      for (var i = 0; i < items.length; i++) {
        var el = items[i], below = el.getBoundingClientRect().top > vh * 0.92;
        if (el.getAttribute("data-h3d-reveal") !== "cats" && below) el.classList.add("h3d-pre");
        io.observe(el);
      }
      /* safety: 5 second baad kuch bhi chhupa na rahe */
      setTimeout(function () {
        var p = d.querySelectorAll(".h3d-pre");
        for (var j = 0; j < p.length; j++) { p[j].classList.remove("h3d-pre"); p[j].classList.add("h3d-in-view"); }
      }, 5000);
    } catch (e) { /* animation fail ho to bhi site normal chalti rahe */ }
  });
})();
