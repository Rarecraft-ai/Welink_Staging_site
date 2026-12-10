// Clean line pages on the review site: header menus and the phone bottom bar.
// Spec: docs/brand/floating-cta.md (bar shows after the hero, hides while a page button is on screen).
(function () {
  var open = null;
  var menus = document.querySelectorAll("[data-menu]");
  var toggles = document.querySelectorAll("[data-toggle]");
  var scrim = document.querySelector("[data-scrim]");

  function render() {
    menus.forEach(function (m) { m.hidden = m.getAttribute("data-menu") !== open; });
    toggles.forEach(function (b) {
      var on = b.getAttribute("data-toggle") === open;
      b.setAttribute("aria-expanded", on ? "true" : "false");
      b.classList.toggle("is-open", on);
    });
    if (scrim) scrim.hidden = open === null;
  }
  toggles.forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.getAttribute("data-toggle");
      open = open === k ? null : k;
      render();
    });
  });
  document.querySelectorAll("[data-close]").forEach(function (b) {
    b.addEventListener("click", function () { open = null; render(); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && open !== null) { open = null; render(); }
  });
  // A menu link that jumps within the page closes the menu.
  menus.forEach(function (m) {
    m.addEventListener("click", function (e) { if (e.target.closest("a[href^='#']")) { open = null; render(); } });
  });
  render();

  // Phone bottom bar.
  var bar = document.querySelector("[data-bar]");
  if (!bar || !("IntersectionObserver" in window)) return;
  var hero = document.querySelector("section");
  var dismissed = false, pastHero = false, visibleButtons = new Set();
  function update() { bar.classList.toggle("is-shown", !dismissed && pastHero && visibleButtons.size === 0); }
  new IntersectionObserver(function (es) {
    es.forEach(function (e) { pastHero = !e.isIntersecting && e.boundingClientRect.top < 0; });
    update();
  }).observe(hero);
  var pageButtons = Array.prototype.filter.call(document.querySelectorAll("main .wl-btn, section .wl-btn"), function (b) { return !bar.contains(b); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) visibleButtons.add(e.target); else visibleButtons.delete(e.target); });
    update();
  });
  pageButtons.forEach(function (b) { io.observe(b); });
  var x = bar.querySelector("[data-hidebar]");
  if (x) x.addEventListener("click", function () { dismissed = true; update(); });
})();
