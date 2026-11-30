// The inflated-ball figure on the Chamfer page: the paper's fig:ball-insensitivity
// made interactive (markup and styles in _includes/chamfer/inflated-ball.liquid).
//
// The picture: grey dots trace the data manifold, blue squares are real samples
// on it, and a ball is drawn around one of them, x, out to its k-th nearest real
// neighbour. Each noise level puts a distorted version of x further off the
// manifold, along one line out of x; the marks of every level up to the chosen
// one are shown, each in its level's colour and each with a tick, since each is
// still inside the ball. When the level changes, a front runs along that line:
// going up, the new marks leave the last one and drop off at their own places;
// going down, the front sweeps the extra marks back and they fade. The distorted
// image and the slider change with it. While the figure is on screen it plays by
// itself, as the video does: up through the levels, a rest, back down, and again,
// until the reader moves the slider; from then on it is the reader's.
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var MOVE = 550; // ms for the front to run from one level to the next
  var STEP = 800; // ms between levels when the figure steps through them by itself
  var HOLD_TOP = 2200; // ms it rests on the last level before sweeping back
  var HOLD_BOTTOM = 1600; // ms it rests on the first level (counted from the start of the sweep back)
  var SQ = 0.17; // side of a real sample's square, in the picture's units
  var SQ_X = 0.26; // x's square
  var SQ_K = 0.2; // the k-th neighbour's square
  var MARK = 0.068; // radius of a distorted sample's mark
  var TICK = "M0,-0.005 L0.05,0.05 L0.194,-0.05"; // a check mark 0.1 tall, its left edge at 0
  var TICK_DX = 0.1; // gap from a mark's centre to its tick

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function setup(root) {
    if (root.dataset.ready) return;
    root.dataset.ready = "1";

    var cfg = JSON.parse(root.querySelector(".ib-data").textContent);
    var d = cfg.data;
    var view = d.view;
    var n = d.sigmas.length;
    var svg = root.querySelector(".ib-svg");
    var x = d.real[d.x];
    var kth = d.real[d.nn[d.nn.length - 1]];

    // Where a distorted sample sits at distance t (a fraction of the radius) from x.
    function along(t) {
      return [x[0] + t * d.r * d.ramp[0], x[1] + t * d.r * d.ramp[1]];
    }

    // ---- the picture, back to front ----
    var dots = el("g", {}, svg);
    d.dots.forEach(function (p) {
      el("circle", { class: "ib-dot", cx: p[0], cy: p[1], r: 0.028, "fill-opacity": p[2] }, dots);
    });
    el("circle", { class: "ib-ball", cx: x[0], cy: x[1], r: d.r }, svg);
    el("line", { class: "ib-radius", x1: x[0], y1: x[1], x2: kth[0], y2: kth[1] }, svg);
    var path = el("line", { class: "ib-path", x1: x[0], y1: x[1], x2: x[0], y2: x[1], stroke: d.colors[0] }, svg);
    d.real.forEach(function (p, i) {
      var side = i === d.x ? SQ_X : i === d.nn[d.nn.length - 1] ? SQ_K : SQ;
      var cls = "ib-real" + (i === d.x ? " ib-x" : i === d.nn[d.nn.length - 1] ? " ib-kth" : "");
      el("rect", { class: cls, x: p[0] - side / 2, y: p[1] - side / 2, width: side, height: side }, svg);
    });
    var marks = [];
    var ticks = [];
    for (var k = 0; k < n; k++) {
      var at = along(d.levels[k]);
      ticks.push(el("path", { class: "ib-tick", d: TICK, transform: "translate(" + (at[0] + TICK_DX) + " " + at[1] + ")" }, svg));
    }
    // Marks after ticks, mildest first, so a stronger level's mark is on top while they travel together.
    for (k = 0; k < n; k++) {
      marks.push(el("circle", { class: "ib-star", r: MARK, cx: x[0], cy: x[1], fill: d.colors[k], opacity: 0 }, svg));
    }

    // Labels: x below and left of x, the k-th neighbour's label below and right of it.
    function place(sel, p, dx, dy) {
      var e = root.querySelector(sel);
      e.style.left = ((p[0] + dx - view[0]) / view[2]) * 100 + "%";
      e.style.top = ((p[1] + dy - view[1]) / view[3]) * 100 + "%";
    }
    place(".ib-lbl-x", x, -0.27, 0.3);
    place(".ib-lbl-kth", kth, 0.12, 0.3);

    // ---- state ----
    var input = root.querySelector(".ib-input");
    var range = root.querySelector(".ib-range");
    var fill = root.querySelector(".ib-fill");
    var knob = root.querySelector(".ib-knob");
    var out = root.querySelector(".ib-out span");
    var images = root.querySelectorAll(".ib-img-dis img");
    var level = 0; // the chosen level
    var front = d.levels[0]; // how far out the front is, as a fraction of the radius
    var raf = 0;

    // Draw everything for the front at f, heading to level `to`.
    function draw(f, to) {
      var tip = along(f);
      path.setAttribute("x2", tip[0]);
      path.setAttribute("y2", tip[1]);
      for (var k = 0; k < n; k++) {
        var p = along(Math.min(d.levels[k], f));
        var o;
        if (k <= to) o = 1;
        else {
          // A mark beyond the chosen level: fades as the front sweeps it back.
          var span = d.levels[k] - d.levels[to];
          o = Math.max(0, Math.min(1, (f - d.levels[to]) / span));
        }
        marks[k].setAttribute("cx", p[0]);
        marks[k].setAttribute("cy", p[1]);
        marks[k].setAttribute("opacity", o);
        ticks[k].classList.toggle("ib-on", k <= to && f >= d.levels[k] - 1e-6);
      }
    }

    function go(i, animate) {
      i = Math.max(0, Math.min(n - 1, i));
      level = i;
      input.value = i;
      input.setAttribute("aria-valuetext", "σ = " + d.sigmas[i]);
      out.textContent = d.sigmas[i];
      // Inline, not through a CSS variable in calc(), which the production minifier breaks.
      var at = i / (n - 1);
      fill.style.clipPath = "inset(0 " + (1 - at) * 100 + "% 0 0)";
      knob.style.left = "calc(9px + " + at + " * (100% - 18px))";
      root.style.setProperty("--ib-c", d.colors[i]);
      path.setAttribute("stroke", d.colors[i]);
      Array.prototype.forEach.call(images, function (img, k) {
        img.classList.toggle("ib-on", k === i);
      });

      cancelAnimationFrame(raf);
      var from = front;
      var to = d.levels[i];
      if (!animate || reduceMotion || from === to) {
        front = to;
        draw(front, i);
        return;
      }
      // Longer runs take a little longer, but never drag.
      var dur = MOVE * Math.min(1.6, 0.7 + Math.abs(to - from) / (d.levels[1] - d.levels[0]) / 3);
      var t0 = performance.now();
      (function frame(now) {
        var u = Math.min(1, (now - t0) / dur);
        var e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        front = from + (to - from) * e;
        draw(front, i);
        if (u < 1) raf = requestAnimationFrame(frame);
      })(t0);
    }

    // ---- on its own: while on screen, step up through the levels, hold, sweep back, and again,
    // so the reader sees it move and knows the slider is theirs; it stops for good once they use it ----
    var touched = false;
    var playing = false;
    var onScreen = false;
    var timer = 0;

    function next() {
      timer = 0;
      if (touched || !onScreen) {
        playing = false;
        return;
      }
      if (level < n - 1) {
        go(level + 1, true);
        timer = setTimeout(next, level < n - 1 ? STEP : HOLD_TOP);
      } else {
        go(0, true);
        timer = setTimeout(next, HOLD_BOTTOM);
      }
    }
    function play() {
      if (touched || playing || reduceMotion) return;
      playing = true;
      timer = setTimeout(next, level < n - 1 ? STEP / 2 : HOLD_TOP / 2);
    }
    function pause() {
      clearTimeout(timer);
      playing = false;
    }

    function take() {
      touched = true;
      pause();
    }
    range.addEventListener("pointerdown", take);
    input.addEventListener("keydown", take);
    input.addEventListener("input", function () {
      take();
      go(+input.value, true);
    });

    if (reduceMotion) {
      go(n - 1, false); // the finished picture, as the paper shows it
    } else {
      go(0, false);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(
          function (entries) {
            onScreen = entries[0].isIntersecting;
            if (onScreen) play();
            else pause();
          },
          { threshold: 0.5 }
        ).observe(svg);
      } else {
        onScreen = true;
        play();
      }
    }
  }

  function init() {
    document.querySelectorAll("[data-inflated-ball]").forEach(setup);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
