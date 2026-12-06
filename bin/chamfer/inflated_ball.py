#!/usr/bin/env python3
"""Load the inflated-ball picture (the image-distortion experiment) into the site.

The figure drawn by _includes/chamfer/inflated-ball.liquid is the paper's
fig:ball-insensitivity as the tweet 4 video (Chamfer/tweets/04-distortion,
anim-zoomfirst.html) shows it: x's image and its distorted version at the last
noise level, zoomed in, with their Precision and Recall; then real samples on a
data manifold, the KNN ball around one of them (x), and that distorted version
off the manifold but still inside the ball. All levels are exported, since the
geometry is built from them; the figure uses the last.

The geometry is the construction of the video beat
Videos/image-distortion/beat02_ball.py (itself Illustrations/KNN/ball_insensitivity.py,
scaled 3x), with the same seeds, so the page, the video and the paper show the
same picture. Re-run this script if that beat's geometry or the distorted images
change; never edit the outputs by hand.

    python3 bin/chamfer/inflated_ball.py ~/Desktop/Chamfer

Reads:
  Chamfer-Overleaf/figures/distortion_laion/<id>/clean.png          the reference image
  Videos/image-distortion/assets/distortions/<id>/sigma_<s>.png     its distortions

Writes:
  assets/img/chamfer/distortion/<id>/{clean,sigma_<s>}.webp
  _data/chamfer/inflated_ball.json

Coordinates are in the video's units with y pointing down, as SVG has it. The
words the figure shows live in _data/chamfer/inflated_ball_text.yml, which this
script does not touch.

Needs numpy and Pillow.
"""

import argparse
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent.parent
QUALITY = 90  # the images are about visible degradation; keep compression from adding its own
IMG_ID = "00519"  # the pair the video shows
SIGMAS = [0.10, 0.125, 0.15, 0.175, 0.20, 0.225]  # the paper's tab:noise-dino rows
RAMP = ["#F5A03F", "#DD6410", "#8F2F07"]  # the paper's distortion ramp, mildest first

# ---- geometry: Videos/image-distortion/beat02_ball.py ------------------------
SCALE = 3.0
AMP, LAM = 0.25 * SCALE, 1.50 * SCALE
STEP = (0.24 * SCALE, 0.32 * SCALE)
THICK = 0.022 * SCALE
U_MAX = 1.8 * SCALE * 1.35
REAL_SEED, BG_SEED = 21, 26
N_BG = 720
KNN = 3
RAMP_DEG = 75.0
LV = (0.25, 0.76)  # distorted sample's distance from x, as a fraction of r, at the first and last sigma
ZOOM = {"c": [0.43, 0.47], "z": 2.0}  # the video's zoom on IMG_ID: its centre, as fractions of the image, and its factor
# Precision and Recall at the last sigma: tab:noise-dino gives 0.996 and 0.996; the video shows them as 1.00.
SCORES = {"precision": "1.00", "recall": "1.00"}

# What the figure shows: the manifold out to HALF_W either side of x, fading out
# over FADE_W at both ends, and the ball with a margin above and below.
HALF_W = 4.3
FADE_W = 1.3
MARGIN_Y = 0.3


def arclen(p):
    return np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]


def geometry():
    U = np.linspace(-U_MAX, U_MAX, 40001)
    mf = np.stack([U, -AMP * np.sin(2 * np.pi * U / LAM)], 1)
    S = arclen(mf)

    def at(s):
        return np.stack([np.interp(s, S, mf[:, 0]), np.interp(s, S, mf[:, 1])], 1)

    # Real samples: an arc-length walk out from the middle of the S, both ways.
    rng = np.random.default_rng(REAL_SEED)
    s0, out = float(np.interp(0.0, U, S)), []
    for d in (+1, -1):
        s = s0
        while 0 <= s <= S[-1]:
            out.append(s)
            s += d * rng.uniform(*STEP)
    s_real = np.unique(np.array(out))
    real = at(s_real)
    f = int(np.argmin(np.abs(np.interp(s_real, S, U))))
    x = real[f]

    D = np.linalg.norm(real[:, None] - real[None], axis=-1)
    np.fill_diagonal(D, np.inf)
    nn = np.argsort(D[f])[:KNN]
    r = float(D[f, nn[-1]])

    bg = at(np.random.default_rng(BG_SEED).uniform(0, S[-1], N_BG))
    bg += np.random.default_rng(BG_SEED + 1).normal(0, THICK, bg.shape)

    ramp = np.array([np.cos(np.radians(RAMP_DEG)), np.sin(np.radians(RAMP_DEG))])
    lv = LV[0] + (LV[1] - LV[0]) * (np.array(SIGMAS) - SIGMAS[0]) / (SIGMAS[-1] - SIGMAS[0])
    stars = x + lv[:, None] * r * ramp

    # The picture has to make the point; hold it to that, as the video does.
    d_nn = np.linalg.norm(real[nn] - x, axis=1)
    assert d_nn[2] - d_nn[1] > 0.3, "3rd neighbour too close to the 2nd to read as the k-th"
    off = np.linalg.norm(stars[:, None] - mf[None, ::20], axis=-1).min(1)
    assert off.min() > 3 * THICK, "the mildest distortion sits on the manifold"
    assert np.linalg.norm(stars[-1] - x) < r - 0.3, "the last distorted sample (and its tick) touches the ball's edge"
    return dict(real=real, x=x, f=f, nn=nn, r=r, bg=bg, stars=stars, lv=lv)


def fade(px, x0, x1):
    return float(np.clip((px - x0) / FADE_W, 0, 1) * np.clip((x1 - px) / FADE_W, 0, 1))


def colors(n):
    """n colours spread evenly along RAMP, mildest first (as the video's distortion_colors)."""
    rgb = [np.array([int(c[i : i + 2], 16) for i in (1, 3, 5)], float) for c in RAMP]
    out = []
    for t in np.linspace(0, 1, n):
        seg = min(int(t * (len(rgb) - 1)), len(rgb) - 2)
        u = t * (len(rgb) - 1) - seg
        c = rgb[seg] + (rgb[seg + 1] - rgb[seg]) * u
        out.append("#" + "".join(f"{int(round(v)):02X}" for v in c))
    return out


def sigma_str(s):
    """sigma as the paper's table prints it: 0.10, 0.125, ..., 0.20, 0.225."""
    t = f"{s:.3f}"
    return t[:-1] if t.endswith("0") else t


def dumps(data):
    """JSON laid out as the repo's Prettier check wants it: one key per line, a
    list of points one point per line, anything else on its key's line if it fits."""

    def one(v):
        if isinstance(v, dict):  # Prettier pads an inline object's braces
            return "{ " + ", ".join(f"{json.dumps(k)}: {one(w)}" for k, w in v.items()) + " }"
        return json.dumps(v, separators=(", ", ": "), ensure_ascii=False)

    lines, items = ["{"], list(data.items())
    for i, (k, v) in enumerate(items):
        comma = "," if i < len(items) - 1 else ""
        head = f"  {json.dumps(k)}: "
        if isinstance(v, list) and (v and isinstance(v[0], list) or len(head + one(v)) > 150):
            lines.append(head + "[")
            lines += [f"    {one(row)}" + ("," if j < len(v) - 1 else "") for j, row in enumerate(v)]
            lines.append("  ]" + comma)
        else:
            lines.append(head + one(v) + comma)
    return "\n".join(lines + ["}"]) + "\n"


def to_webp(src, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        im.convert("RGB").save(dest, "WEBP", quality=QUALITY, method=6)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("chamfer", type=Path, help="the Chamfer folder (holding Chamfer-Overleaf and Videos)")
    args = parser.parse_args()
    src = args.chamfer.expanduser().resolve()

    g = geometry()
    x = g["x"]
    x0, x1 = x[0] - HALF_W, x[0] + HALF_W
    y0, y1 = x[1] - g["r"] - MARGIN_Y, x[1] + g["r"] + MARGIN_Y

    def pt(p):
        """Relative to x, y down, rounded."""
        return [round(float(p[0] - x[0]), 3), round(float(x[1] - p[1]), 3)]

    dots = []
    for p in sorted(g["bg"], key=lambda q: q[0]):
        a = fade(p[0], x0, x1)
        if a > 0.02 and y0 <= p[1] <= y1:
            dots.append(pt(p) + [round(a, 2)])
    # Real samples at full strength only, so none looks half-there.
    keep = [i for i, p in enumerate(g["real"]) if fade(p[0], x0, x1) > 0.999]
    assert g["f"] in keep and all(j in keep for j in g["nn"])
    index = {i: k for k, i in enumerate(keep)}

    out_img = ROOT / "assets" / "img" / "chamfer" / "distortion"
    shutil.rmtree(out_img, ignore_errors=True)
    to_webp(src / "Chamfer-Overleaf" / "figures" / "distortion_laion" / IMG_ID / "clean.png", out_img / IMG_ID / "clean.webp")
    distorted = []
    for s in SIGMAS:
        name = f"sigma_{sigma_str(s)}"
        to_webp(src / "Videos" / "image-distortion" / "assets" / "distortions" / IMG_ID / f"{name}.png", out_img / IMG_ID / f"{name}.webp")
        distorted.append(f"{IMG_ID}/{name}.webp")

    data = {
        "view": [round(-HALF_W, 3), round(-(g["r"] + MARGIN_Y), 3), round(2 * HALF_W, 3), round(2 * (g["r"] + MARGIN_Y), 3)],
        "r": round(g["r"], 3),
        "dots": dots,
        "real": [pt(g["real"][i]) for i in keep],
        "x": index[g["f"]],
        "nn": [index[int(j)] for j in g["nn"]],
        "sigmas": [sigma_str(s) for s in SIGMAS],
        "colors": colors(len(SIGMAS)),
        "levels": [round(float(v), 3) for v in g["lv"]],
        "ramp": [round(float(np.cos(np.radians(RAMP_DEG))), 4), round(float(-np.sin(np.radians(RAMP_DEG))), 4)],
        "reference": f"{IMG_ID}/clean.webp",
        "distorted": distorted,
        "zoom": ZOOM,
        "scores": SCORES,
        "source": (
            "Videos/image-distortion/beat02_ball.py geometry (the paper's fig:ball-insensitivity, scaled 3x) "
            f"and LAION image {IMG_ID} with its SD-VAE latent-noise distortions; loaded by bin/chamfer/inflated_ball.py"
        ),
    }
    path = ROOT / "_data" / "chamfer" / "inflated_ball.json"
    path.write_text(dumps(data))
    files = list(out_img.rglob("*.webp"))
    print(f"r = {g['r']:.3f}; {len(dots)} manifold dots, {len(keep)} real samples")
    print(f"{out_img.relative_to(ROOT)}: {len(files)} images, {sum(f.stat().st_size for f in files) / 1e3:.0f} KB")
    print(f"{path.relative_to(ROOT)}: {path.stat().st_size / 1e3:.1f} KB")


if __name__ == "__main__":
    main()
