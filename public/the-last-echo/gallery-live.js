/* Gallery v2: category filters + click-to-zoom lightbox */
(function () {
  "use strict";
  var d = document;
  var figures = [].slice.call(d.querySelectorAll(".gallery-grid figure"));
  figures.forEach(function (f, i) { f.setAttribute("tabindex", "0"); f.setAttribute("role", "button"); var img = f.querySelector("img"); f.setAttribute("aria-label", "Zoom: " + (img ? img.alt : "")); var z = d.createElement("span"); z.className = "zoom-hint"; z.setAttribute("aria-hidden", "true"); z.textContent = "\u2922"; f.appendChild(z); });

  /* filters */
  var pills = [].slice.call(d.querySelectorAll(".gal-filters button"));
  function apply(cat) {
    pills.forEach(function (p) { p.setAttribute("aria-pressed", String(p.getAttribute("data-cat") === cat)); });
    d.querySelectorAll(".gallery-group").forEach(function (g) {
      var grid = g.querySelector(".gallery-grid");
      var vis = 0;
      g.querySelectorAll("figure").forEach(function (f) {
        var show = cat === "all" || (f.getAttribute("data-cat") || "").split(" ").indexOf(cat) >= 0;
        f.hidden = !show; if (show) vis++;
      });
      g.hidden = vis === 0;
      grid.classList.toggle("filtered", cat !== "all");
      grid.setAttribute("data-n", String(vis));
    });
  }
  pills.forEach(function (p) { p.addEventListener("click", function () { apply(p.getAttribute("data-cat")); }); });

  /* lightbox */
  var lb = d.querySelector(".lb");
  if (!lb) return;
  var lbImg = lb.querySelector("img"), lbCap = lb.querySelector("figcaption"), lbCount = lb.querySelector(".lb-count");
  var cur = -1, lastFocus = null;
  function visible() { return figures.filter(function (f) { return !f.hidden && !f.closest(".gallery-group").hidden; }); }
  function show(i) {
    var list = visible(); if (!list.length) return;
    cur = (i + list.length) % list.length;
    var f = list[cur], img = f.querySelector("img"), cap = f.querySelector("figcaption");
    lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
    lbCap.innerHTML = cap ? cap.innerHTML : "";
    lbCount.textContent = (cur + 1) + " / " + list.length;
  }
  function open(f) {
    lastFocus = d.activeElement;
    show(visible().indexOf(f));
    lb.classList.add("open"); lb.setAttribute("aria-hidden", "false");
    d.body.classList.add("lb-lock");
    lb.querySelector(".lb-close").focus();
  }
  function close() {
    lb.classList.remove("open"); lb.setAttribute("aria-hidden", "true");
    d.body.classList.remove("lb-lock");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  figures.forEach(function (f) {
    f.addEventListener("click", function () { open(f); });
    f.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(f); } });
  });
  lb.querySelector(".lb-close").addEventListener("click", close);
  lb.querySelector(".lb-prev").addEventListener("click", function () { show(cur - 1); });
  lb.querySelector(".lb-next").addEventListener("click", function () { show(cur + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.tagName === "FIGURE" && e.target.parentElement === lb) close(); });
  d.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft") show(cur - 1);
    else if (e.key === "ArrowRight") show(cur + 1);
    else if (e.key === "Tab") {
      var bs = [].slice.call(lb.querySelectorAll("button")), i = bs.indexOf(d.activeElement);
      e.preventDefault(); bs[(i + (e.shiftKey ? bs.length - 1 : 1)) % bs.length].focus();
    }
  });
  var tx = null;
  lb.addEventListener("touchstart", function (e) { tx = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); tx = null; }, { passive: true });
})();
