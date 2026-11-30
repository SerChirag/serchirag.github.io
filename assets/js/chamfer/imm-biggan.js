// BigGAN against IMM (1 step) on the Chamfer page: the paper's random samples,
// one ImageNet class at a time (markup and styles in _includes/chamfer/imm-biggan.liquid).
//
// Only the shown class's grids are fetched, plus the next class's, ahead of time.
// A change of class waits for both new grids, then fades them in together.
// While the figure is on screen it moves through the classes by itself; once the
// reader picks a class (by pointer or key), it is theirs.
(function () {
  "use strict";

  var EVERY = 4000; // ms on each class when the figure moves by itself

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setup(root) {
    if (root.dataset.ready) return;
    root.dataset.ready = "1";

    var tabs = Array.prototype.slice.call(root.querySelectorAll(".ibg-classes [role='tab']"));
    var grids = Array.prototype.slice.call(root.querySelectorAll(".ibg-grid"));
    var n = tabs.length;
    var cur = 0;
    var token = 0; // the latest change; an older one that finishes loading late is dropped

    // Ask for class i's grids; resolves once both can be drawn (or have failed).
    function fetch(i) {
      return Promise.all(
        grids.map(function (g) {
          var img = g.children[i];
          if (!img.getAttribute("src")) img.src = img.dataset.src;
          if (img.decode) return img.decode().catch(function () {});
          if (img.complete) return Promise.resolve();
          return new Promise(function (resolve) {
            img.onload = img.onerror = resolve;
          });
        })
      );
    }

    function show(i) {
      cur = i;
      tabs.forEach(function (t, k) {
        t.setAttribute("aria-selected", k === i ? "true" : "false");
        t.tabIndex = k === i ? 0 : -1;
      });
      var mine = ++token;
      fetch(i).then(function () {
        if (mine !== token) return;
        grids.forEach(function (g) {
          Array.prototype.forEach.call(g.children, function (img, k) {
            img.classList.toggle("ibg-on", k === i);
          });
        });
        fetch((i + 1) % n); // the next class, ready ahead of time
      });
    }

    // ---- by itself, while on screen, until the reader picks a class ----
    var touched = false;
    var onScreen = false;
    var timer = 0;
    function next() {
      timer = 0;
      if (touched || !onScreen) return;
      show((cur + 1) % n);
      timer = setTimeout(next, EVERY);
    }
    function play() {
      if (touched || timer || reduceMotion) return;
      fetch((cur + 1) % n);
      timer = setTimeout(next, EVERY);
    }
    function pause() {
      clearTimeout(timer);
      timer = 0;
    }

    // ---- the reader ----
    // Zooming a grid counts as taking over: the class must not change under the zoomed picture.
    grids.forEach(function (g) {
      g.addEventListener("pointerdown", function () {
        touched = true;
        pause();
      });
    });
    var list = root.querySelector(".ibg-classes");
    list.addEventListener("pointerdown", function () {
      touched = true;
      pause();
    });
    tabs.forEach(function (t, k) {
      t.addEventListener("click", function () {
        touched = true;
        pause();
        if (k !== cur) show(k);
      });
    });
    list.addEventListener("keydown", function (e) {
      var j = { ArrowRight: cur + 1, ArrowDown: cur + 1, ArrowLeft: cur - 1, ArrowUp: cur - 1, Home: 0, End: n - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault();
      touched = true;
      pause();
      j = (j + n) % n;
      show(j);
      tabs[j].focus();
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        function (entries) {
          onScreen = entries[0].isIntersecting;
          if (onScreen) play();
          else pause();
        },
        { threshold: 0.4 }
      ).observe(root);
    } else {
      onScreen = true;
      play();
    }
  }

  function init() {
    document.querySelectorAll("[data-imm-biggan]").forEach(setup);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
