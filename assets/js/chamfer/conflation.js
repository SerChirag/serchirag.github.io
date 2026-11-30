// The conflation figure on the Chamfer page (markup and styles in
// _includes/chamfer/conflation.liquid): the paper's Figure 1 with real scores.
//
// Real samples sit in eight Gaussians on a circle. Model A matches them. Model C
// covers only four of the eight (every other one). Model B covers all eight, but
// some of its samples sit at random spots in the plot instead; how many is tuned
// so that Model B's MMD equals Model C's. Two models that fail in different ways
// get one and the same score.
//
// The score is the squared MMD with a Gaussian kernel of width 1 (about the
// spacing between clusters), times 100. The points come from a fixed seed, so
// every visitor sees the same figure.
(function () {
  "use strict";

  const K = 8; // clusters
  const PER = 30; // samples per cluster, in each set
  const N = K * PER;
  const SD = 0.07; // a cluster's spread
  const MARK = 0.025; // half the side of a real sample's square
  const DOT = 0.024; // a generated sample's radius
  const SPAN = 1.3; // Model B's stray samples sit at random spots in [-SPAN, SPAN]^2
  const WIDTH = 1; // the kernel's width
  const COVERED = [0, 2, 4, 6]; // Model C's clusters
  const NS = "http://www.w3.org/2000/svg";

  // A fixed-seed generator (Park–Miller) and standard normal draws from it.
  let seed = 5;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const normal = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());

  const centres = Array.from({ length: K }, (_, k) => [Math.cos((2 * Math.PI * k) / K), Math.sin((2 * Math.PI * k) / K)]);
  const real = Array.from({ length: N }, (_, i) => {
    const c = centres[i % K];
    return [c[0] + SD * normal(), c[1] + SD * normal()];
  });
  // Each generated sample's own draws, shared by the three models so they differ only where they should.
  const draws = Array.from({ length: N }, () => ({
    x: normal(),
    y: normal(),
    to: [(2 * rand() - 1) * SPAN, (2 * rand() - 1) * SPAN],
  }));
  // The order in which Model B's samples go astray: a shuffle of 0..N-1.
  const rank = draws.map((_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rank[i], rank[j]] = [rank[j], rank[i]];
  }

  const onCluster = (d, i, clusters) => {
    const c = centres[clusters[i % clusters.length]];
    return [c[0] + SD * d.x, c[1] + SD * d.y];
  };
  const all = centres.map((_, k) => k);
  // Model B with a share f of its samples astray: 0 is Model A. The first f·N samples
  // in rank order sit at their random spots; the one at the boundary sits part of the
  // way there, so the score changes smoothly with f and can be matched exactly.
  const modelB = (f) =>
    draws.map((d, i) => {
      const p = onCluster(d, i, all);
      const t = Math.min(1, Math.max(0, f * N - rank[i]));
      return [p[0] + t * (d.to[0] - p[0]), p[1] + t * (d.to[1] - p[1])];
    });
  const modelC = draws.map((d, i) => onCluster(d, i, COVERED));

  const kernel = (p, q) => Math.exp(-((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) / (2 * WIDTH * WIDTH));
  const meanKernel = (X, Y) => {
    let total = 0;
    for (const p of X) for (const q of Y) total += kernel(p, q);
    return total / (X.length * Y.length);
  };
  const realReal = meanKernel(real, real);
  const mmd = (G) => Math.max(0, realReal + meanKernel(G, G) - 2 * meanKernel(real, G)) * 100;

  function models() {
    const a = modelB(0);
    const target = mmd(modelC);
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (mmd(modelB(mid)) < target) lo = mid;
      else hi = mid;
    }
    const b = modelB((lo + hi) / 2);
    return [
      { points: a, score: mmd(a) },
      { points: b, score: mmd(b) },
      { points: modelC, score: target },
    ];
  }

  function el(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    parent.appendChild(node);
    return node;
  }

  function draw(svg, points) {
    const reals = el("g", {}, svg);
    const gens = el("g", {}, svg);
    real.forEach(([x, y]) => el("rect", { class: "cnf-real", x: x - MARK, y: y - MARK, width: 2 * MARK, height: 2 * MARK, rx: 0.008 }, reals));
    points.forEach(([x, y]) => el("circle", { class: "cnf-gen", cx: x, cy: y, r: DOT }, gens));
  }

  let computed = null; // the same three models for every figure on the page

  function setup(root) {
    if (root.dataset.ready) return;
    root.dataset.ready = "1";
    computed = computed || models();
    const plots = root.querySelectorAll(".cnf-plot");
    const values = root.querySelectorAll(".cnf-value");
    computed.forEach((m, i) => {
      draw(plots[i], m.points);
      values[i].textContent = m.score.toFixed(2);
    });
  }

  function init() {
    document.querySelectorAll("[data-conflation]").forEach(setup);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
