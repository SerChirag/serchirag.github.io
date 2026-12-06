// The inflated-ball figure on the Chamfer page: the tweet 4 video
// (Chamfer/tweets/04-distortion/anim-zoomfirst.html) played live on the page.
// Markup and styles in _includes/chamfer/inflated-ball.liquid.
//
// 1. The Reference big, then the Distorted (sigma = 0.225) beside it. 2. Both zoom in,
//    Precision / Recall appear (tab:noise-dino at sigma = 0.225: 0.996 / 0.996, shown
//    as 1.00), and they zoom out. 3. The images move to the right column. 4. The manifold,
//    x (a copy of the Reference flies into it), neighbours 1 2 3, the ball. 5. A copy of
//    the Distorted flies into its mark inside the ball; the dashed line; the tick.
//
// The stage is laid out at the video's 1920 x 1080 and scaled to the box. While the
// figure is on screen it plays and loops; a click stops it for good on the last frame.
(function () {
  "use strict";
  function setup(root) {
    if (root.dataset.ready) return;
    root.dataset.ready = "1";
    const D = JSON.parse(root.querySelector(".ib-data").textContent);
    const BASE = root.dataset.images;
    // the page's colours, so the stage follows the light and dark themes
    const hexOf = (v) => {
      v = v.trim();
      return v.length === 4 ? "#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3] : v;
    };
    const css = (name, dflt) => hexOf(getComputedStyle(root).getPropertyValue(name) || dflt) || dflt;
    const PAGE_BG = () => css("--global-bg-color", "#ffffff");
    const PAGE_TX = () => css("--global-text-color", "#444444");
    const LV = D.sigmas.indexOf("0.225"); // the one noise level shown
    const DCOL = D.colors[LV];

    const IMG = { clean: BASE + D.reference, level: () => BASE + D.distorted[LV], zoom: D.zoom };

    const $ = (id) => document.getElementById("ibv-" + id);
    const NS = "http://www.w3.org/2000/svg";
    const el = (name, a, parent) => {
      const e = document.createElementNS(NS, name);
      for (const k in a) e.setAttribute(k, a[k]);
      (parent || $("fig")).appendChild(e);
      return e;
    };
    const add = (parent, src) => {
      const i = document.createElement("img");
      i.src = src;
      $(parent).appendChild(i);
      return i;
    };
    add("zR", IMG.clean);
    add("cR", IMG.clean);
    add("zD", IMG.level("0.225"));
    add("cD", IMG.level("0.225"));
    $("imgD").style.borderColor = $("cD").style.borderColor = $("labD").style.color = DCOL; // the Distorted label in its border's colour

    // ---- layout ----
    const FIG = { x: 96, w: 1180 };
    FIG.h = (FIG.w * D.view[3]) / D.view[2];
    FIG.y = 526 - FIG.h / 2;
    const fig = $("fig");
    Object.assign(fig.style, { left: FIG.x + "px", top: FIG.y + "px", width: FIG.w + "px", height: FIG.h + "px" });
    fig.setAttribute("viewBox", D.view.join(" "));
    const U = D.view[2] / FIG.w; // picture units per pixel
    // big: side by side, centred; small: stacked on the right
    const BG = { r: [270, 150, 650], d: [1000, 150, 650], lab: 70 },
      SM = { r: [1430, 206, 300], d: [1430, 602, 300], lab: 56 };

    // ---- the picture, back to front (as in anim.html) ----
    const X = D.real[D.x],
      K = D.real[D.nn[D.nn.length - 1]];
    const along = (t) => [X[0] + t * D.r * D.ramp[0], X[1] + t * D.r * D.ramp[1]];
    const px = (p) => [FIG.x + ((p[0] - D.view[0]) / D.view[2]) * FIG.w, FIG.y + ((p[1] - D.view[1]) / D.view[3]) * FIG.h]; // picture -> screen
    const xs = D.dots.map((p) => p[0]),
      XMIN = Math.min(...xs),
      XMAX = Math.max(...xs);
    const dots = D.dots.map((p) => el("circle", { cx: p[0], cy: p[1], r: 0.028, fill: "#b7bdc8", "fill-opacity": 0 }));
    const ballC = el("circle", { cx: X[0], cy: X[1], r: 0, fill: "rgba(78,106,138,0.12)", stroke: "#4e6a8a", "stroke-width": 0.022 });
    const KI = D.nn[D.nn.length - 1];
    const nnL = D.nn.map((j) =>
      el("line", { x1: X[0], y1: X[1], x2: X[0], y2: X[1], stroke: "#9aa0a6", "stroke-width": 0.02, "stroke-linecap": "round", opacity: 0 })
    );
    const nnT = D.nn.map((j, k) => {
      const q = D.real[j];
      const e = el("text", {
        x: q[0],
        y: q[1] + 0.3,
        "font-size": 28 * U,
        "font-weight": 600,
        fill: PAGE_TX(),
        "text-anchor": "middle",
        "dominant-baseline": "middle",
        opacity: 0,
      });
      e.textContent = String(k + 1);
      return e;
    });
    const path = el("line", {
      x1: X[0],
      y1: X[1],
      x2: X[0],
      y2: X[1],
      "stroke-width": 0.018,
      "stroke-dasharray": "0.05 0.045",
      "stroke-linecap": "round",
      stroke: DCOL,
      opacity: 0,
    });
    const order = D.real.map((p, i) => i).sort((a, b) => D.real[a][0] - D.real[b][0]);
    const sq = D.real.map((p, i) => el("rect", { fill: "#2f80ed", stroke: PAGE_BG(), "stroke-width": 0.02 }));
    const M = along(D.levels[LV]);
    const tick = el("path", {
      d: "M0,-0.005 L0.05,0.05 L0.194,-0.05",
      transform: `translate(${M[0] + 0.1} ${M[1]})`,
      fill: "none",
      stroke: "#1a7f4b",
      "stroke-width": 0.03,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      opacity: 0,
    });
    const mark = el("circle", { r: 0.068, cx: M[0], cy: M[1], fill: DCOL, stroke: PAGE_BG(), "stroke-width": 0.018, opacity: 0 });
    const tx = el("text", {
      x: X[0] - 0.27,
      y: X[1] + 0.3,
      "font-size": 40 * U,
      "font-style": "italic",
      "font-family": '"Times New Roman",serif',
      fill: "#1d5fb8",
      "text-anchor": "middle",
      "dominant-baseline": "middle",
      opacity: 0,
    });
    tx.textContent = "x";
    const tk = el("text", { x: K[0] + 0.12, y: K[1] + 0.3, "font-size": 26 * U, fill: "#4e6a8a", "dominant-baseline": "middle", opacity: 0 });
    tk.textContent = "k-th NN";

    // ---- timing ----
    const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    const L = (a, b, u) => a + (b - a) * u,
      C = (u) => Math.max(0, Math.min(1, u)),
      E = (t, a, d) => ease((t - a) / d);
    // 1. Reference on screen from the start; the Distorted fades in next to it
    const TDIN = 1.0;
    // 2. zoom in; Precision / Recall; zoom out
    const TZIN = 2.8,
      TROW = 4.1,
      TZOUT = 7.2,
      DZ = 1.1;
    // 3. images to the right column; Precision / Recall to the bottom left
    const TRT = 8.6;
    // 4. manifold, real samples, x (Reference copy flies in), neighbours 1 2 3, k-th NN, ball
    const TDOT = 10.0,
      TSQ = 11.0,
      TXC = 12.0,
      TX = 12.7,
      TNN = 13.5,
      TK = 15.0,
      TBALL = 15.7;
    // 5. Distorted copy flies into its mark; dashed line from x; tick; hold
    const TDC = 17.1,
      TPATH = 18.0,
      TTICK = 18.5;
    const DURATION = 21.6;

    function box(e, a, b, u, us) {
      const x = L(a[0], b[0], u),
        y = L(a[1], b[1], u),
        s = L(a[2], b[2], us === undefined ? u : us);
      Object.assign(e.style, { left: x + "px", top: y + "px", width: s + "px", height: s + "px" });
      return [x, y, s];
    }
    function zoomAt(u) {
      const Z = IMG.zoom.z,
        s = Math.pow(Z, u),
        w = 1 / s,
        k = (1 - w) / (1 - 1 / Z);
      const tr = IMG.zoom.c.map((c) => {
        c = Math.min(1 - 0.5 / Z, Math.max(0.5 / Z, c));
        return 0.5 + (c - 0.5) * k - w / 2;
      });
      return `translate(${-tr[0] * s * 100}%,${-tr[1] * s * 100}%) scale(${s})`;
    }
    function setSq(i, side, stroke, sw) {
      const p = D.real[i];
      const r = sq[i];
      r.setAttribute("x", p[0] - side / 2);
      r.setAttribute("y", p[1] - side / 2);
      r.setAttribute("width", side);
      r.setAttribute("height", side);
      r.setAttribute("stroke", stroke);
      r.setAttribute("stroke-width", sw);
    }
    function lineTo(e, q, u, buff) {
      const dx = q[0] - X[0],
        dy = q[1] - X[1],
        d = Math.hypot(dx, dy),
        ux = dx / d,
        uy = dy / d;
      const a = [X[0] + ux * buff, X[1] + uy * buff],
        b = [q[0] - ux * buff, q[1] - uy * buff];
      e.setAttribute("x1", a[0]);
      e.setAttribute("y1", a[1]);
      e.setAttribute("x2", L(a[0], b[0], u));
      e.setAttribute("y2", L(a[1], b[1], u));
    }
    const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const mixc = (a, b, u) => {
      a = hex(a);
      b = hex(b);
      return "rgb(" + a.map((x, k) => Math.round(x + (b[k] - x) * u)).join(",") + ")";
    };
    // a copy of an image flies from its tile into a point of the picture, shrinking, and fades as it lands
    // (a straight path; it shrinks a little ahead of its move, so it is off the column's labels quickly)
    function fly(e, from, to, t, a, d, bw) {
      const u = E(t, a, d),
        us = E(t, a, 0.75 * d),
        x = L(from[0], to[0] - 9, u),
        y = L(from[1], to[1] - 9, u),
        s = L(from[2], 18, us);
      Object.assign(e.style, { left: x + "px", top: y + "px", width: s + "px", height: s + "px" });
      e.style.borderWidth = Math.max(1, (bw * s) / 300) + "px";
      e.style.borderRadius = (14 * s) / 300 + "px";
      e.style.opacity = t < a ? 0 : 1 - C((t - (a + d - 0.3)) / 0.3);
    }

    const seek = function (t) {
      // ---- 1./2./3. the two images: big (Reference, then Distorted) -> right column; zoom in and out while big ----
      const dIn = E(t, TDIN, 0.6);
      // to the right column the Distorted leads, so the Reference passes behind it rather than across it
      const s1 = E(t, TRT + 0.4, 0.9),
        s2 = E(t, TRT, 0.9);
      // (and the Reference shrinks a little ahead of its move, so it clears the Distorted label)
      const [rx, ry] = box($("imgR"), BG.r, SM.r, s1, E(t, TRT + 0.4, 0.7));
      const [dx, dy] = box($("imgD"), BG.d, SM.d, s2);
      const lr = L(BG.lab, SM.lab, s1),
        ld = L(BG.lab, SM.lab, s2);
      Object.assign($("labR").style, { left: rx + "px", top: ry - lr + "px" });
      Object.assign($("labD").style, { left: dx + "px", top: dy - ld + "px", opacity: dIn });
      $("imgD").style.opacity = dIn;
      $("zR").style.transform = $("zD").style.transform = zoomAt(E(t, TZIN, DZ) - E(t, TZOUT, DZ));
      // Precision / Recall: under the big Distorted, then it moves to the bottom left and stays to the end
      const row = $("row"),
        RW = row.offsetWidth,
        rp = E(t, TRT, 0.7);
      Object.assign(row.style, { left: L(BG.d[0] + (BG.d[2] - RW) / 2, 96, rp) + "px", top: L(826, 856, rp) + "px", opacity: E(t, TROW, 0.6) });
      // ---- 4. manifold sweeps in, real samples grow ----
      D.dots.forEach((p, i) => dots[i].setAttribute("fill-opacity", p[2] * C((t - TDOT - (1.0 * (p[0] - XMIN)) / (XMAX - XMIN)) / 0.2)));
      order.forEach((i, r) => {
        const g = E(t, TSQ + (0.45 * r) / (order.length - 1), 0.35);
        if (i === D.x) {
          const u = E(t, TX, 0.6);
          setSq(i, g * L(0.17, 0.26, u), mixc(PAGE_BG(), "#1d5fb8", u), L(0.02, 0.03, u));
        } else if (i === KI) {
          const u = E(t, TK, 0.7);
          setSq(i, g * L(0.17, 0.2, u), mixc(PAGE_BG(), "#4e6a8a", u), L(0.02, 0.035, u));
        } else setSq(i, g * 0.17, PAGE_BG(), 0.02);
      });
      // x: a copy of the Reference flies from its tile into x
      fly($("cR"), SM.r, px(X), t, TXC, 1.0, 5);
      tx.setAttribute("opacity", E(t, TX + 0.1, 0.6));
      // neighbours 1, 2, 3; the first two go, the 3rd becomes the radius; the ball grows
      D.nn.forEach((j, k) => {
        const a = TNN + 0.45 * k,
          u = E(t, a, 0.4),
          q = D.real[j];
        lineTo(nnL[k], q, u, 0.14);
        const gone = k < 2 ? 1 - E(t, TK, 0.7) : 1;
        nnL[k].setAttribute("opacity", (t > a ? 1 : 0) * gone);
        nnT[k].setAttribute("opacity", E(t, a, 0.4) * (k < 2 ? gone : 1 - E(t, TK, 0.5)));
      });
      const kr = E(t, TK, 0.7);
      nnL[2].setAttribute("stroke", mixc("#9aa0a6", PAGE_TX(), kr));
      nnL[2].setAttribute("stroke-width", L(0.02, 0.026, kr));
      if (kr > 0) lineTo(nnL[2], K, 1, L(0.14, 0, kr));
      tk.setAttribute("opacity", E(t, TK + 0.2, 0.5));
      ballC.setAttribute("r", D.r * E(t, TBALL, 1.0));
      // ---- 5. a copy of the Distorted flies into its mark; dashed line from x; tick ----
      fly($("cD"), SM.d, px(M), t, TDC, 1.0, 6);
      const m0 = E(t, TDC + 0.7, 0.4);
      mark.setAttribute("opacity", t > TDC + 0.7 ? 1 : 0);
      mark.setAttribute("r", 0.068 * L(0.2, 1, m0));
      const pu = E(t, TPATH, 0.5);
      path.setAttribute("x2", L(X[0], M[0], pu));
      path.setAttribute("y2", L(X[1], M[1], pu));
      path.setAttribute("opacity", t > TPATH ? 0.85 : 0);
      tick.setAttribute("opacity", E(t, TTICK, 0.4));
    };

    // ---- scale the 1920 x 1080 stage to the box ----
    const wrap = root.querySelector(".ibv-wrap"),
      stage = root.querySelector(".ibv-stage");
    // The video leaves room above and below; the page shows only stage rows CROP_TOP to CROP_TOP + 864
    // (the height in the include's aspect-ratio), from the big images' labels to the Precision / Recall row.
    const CROP_TOP = 60;
    const fit = () => {
      stage.style.transform = "scale(" + wrap.clientWidth / 1920 + ") translateY(-" + CROP_TOP + "px)";
    };
    fit();
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(wrap);
    else window.addEventListener("resize", fit);

    // ---- play while on screen, loop; a click stops it on the last frame ----
    const HOLD = 3; // s it rests on the last frame before starting again
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let elapsed = 0,
      t0 = 0,
      raf = 0,
      done = false;
    function frame(now) {
      elapsed = (now - t0) / 1000;
      seek(Math.min(elapsed % (DURATION + HOLD), DURATION));
      raf = requestAnimationFrame(frame);
    }
    function play() {
      if (done || raf) return;
      t0 = performance.now() - elapsed * 1000;
      raf = requestAnimationFrame(frame);
    }
    function pause() {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (reduce) {
      done = true;
      seek(DURATION);
      return;
    }
    seek(0);
    wrap.addEventListener("pointerdown", () => {
      done = true;
      pause();
      seek(DURATION);
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (es) => {
          es[0].isIntersecting ? play() : pause();
        },
        { threshold: 0.4 }
      ).observe(wrap);
    } else play();
  }
  function init() {
    document.querySelectorAll("[data-inflated-ball]").forEach(setup);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
