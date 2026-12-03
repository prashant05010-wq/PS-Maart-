/* PS Maart - search-open.js
   Kisi bhi page par search box par click / tap karte hi Flipkart ki tarah poora naya Search page (search.html) khulta hai.
   Wahan recent searches, popular categories aur asli suggested products dikhte hain. */
(function () {
  "use strict";
  function openSearch(input) {
    var q = (input && input.value || "").trim();
    location.href = "search.html" + (q ? "?q=" + encodeURIComponent(q) : "");
  }
  function isMain(el) { return el && el.id === "search" && el.tagName === "INPUT"; }

  /* capture phase: search-suggest.js ke dropdown se pehle chalta hai */
  document.addEventListener("focus", function (e) {
    if (!isMain(e.target)) return;
    e.stopImmediatePropagation();
    openSearch(e.target);
  }, true);
  document.addEventListener("click", function (e) {
    if (!isMain(e.target)) return;
    e.stopImmediatePropagation();
    openSearch(e.target);
  }, true);

  /* back dabane par page wapas aaye to box focus me na rahe */
  window.addEventListener("pageshow", function () {
    var i = document.getElementById("search");
    if (i && document.activeElement === i) i.blur();
  });

  /* khali box me 🔍 button dabane par bhi search page khule */
  document.addEventListener("DOMContentLoaded", function () {
    var orig = window.search;
    window.search = function () {
      var i = document.getElementById("search");
      if (i && i.value.trim() && typeof orig === "function") return orig();
      openSearch(i);
    };
  });
})();
