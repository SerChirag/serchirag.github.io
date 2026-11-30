#!/usr/bin/env python3
"""Load the paper's BigGAN vs IMM random samples into the site.

The figure drawn by _includes/chamfer/imm-biggan.liquid shows, for one
ImageNet class at a time, random samples from BigGAN and from IMM (1 step):
the paper's fig:dist-confusion (three classes) and fig:dist-confusion-extra
(five more). This script copies the grids those figures were made from, cut
from 3 x 10 to 3 x COLS (the first COLS samples of each row; the samples are
random, so these are a random draw too). Re-run it whenever they change; never
edit the outputs by hand.

    python3 bin/chamfer/imm_biggan.py ~/Desktop/Chamfer/Chamfer-Overleaf/figures

Reads:
  grids_3x10/<prefix>_<class>.jpg    3 x 10 grids of random samples per model and class (1300 x 391)

Writes:
  assets/img/chamfer/imm-biggan/<model id>/<class>.webp
  _data/chamfer/imm_biggan.json

The image folder is emptied first. Model ids are those in
_data/chamfer/models.json, where the figure reads each model's name and FID.

Needs Pillow.
"""

import argparse
import json
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent.parent
QUALITY = 80
# The paper's grids are 3 rows of 10 samples, 130 px apart, with a 1 px dark line
# between samples and round the edge. The site shows the first COLS of each row,
# cropped just after the line that follows the last one kept, so both sides keep
# their edge line.
PAPER_COLS, COLS, PITCH = 10, 8, 130
# Site model id, and the prefix of its grids in the paper's figures folder.
MODELS = [("biggan", "biggan"), ("imm-1-step", "imm")]
# The paper's order: fig:dist-confusion's three classes, then one of fig:dist-confusion-extra's
# five (its tench, macaw, king penguin and sports car are left out).
CLASSES = [
    (607, "jack-o'-lantern"),
    (980, "volcano"),
    (985, "daisy"),
    (945, "bell pepper"),
]


def dumps(v, indent=0):
    """JSON laid out as the repo's Prettier check wants it: objects one key per
    line, lists of plain values on one line."""
    pad = "  " * (indent + 1)
    if isinstance(v, dict):
        body = ",\n".join(f"{pad}{json.dumps(k)}: {dumps(x, indent + 1)}" for k, x in v.items())
        return "{\n" + body + "\n" + "  " * indent + "}"
    if isinstance(v, list) and any(isinstance(x, (dict, list)) for x in v):
        return "[\n" + ",\n".join(pad + dumps(x, indent + 1) for x in v) + "\n" + "  " * indent + "]"
    return json.dumps(v, ensure_ascii=False, separators=(", ", ": "))


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("figures", type=Path, help="the paper's figures folder")
    args = parser.parse_args()
    src = args.figures.expanduser().resolve() / "grids_3x10"

    models = {m["id"] for m in json.loads((ROOT / "_data" / "chamfer" / "models.json").read_text())["models"]}
    for mid, _ in MODELS:
        assert mid in models, f"{mid} is not in _data/chamfer/models.json"

    out = ROOT / "assets" / "img" / "chamfer" / "imm-biggan"
    shutil.rmtree(out, ignore_errors=True)
    size = None
    for mid, prefix in MODELS:
        for cid, _ in CLASSES:
            dest = out / mid / f"{cid}.webp"
            dest.parent.mkdir(parents=True, exist_ok=True)
            with Image.open(src / f"{prefix}_{cid}.jpg") as im:
                assert im.size[0] == PAPER_COLS * PITCH, f"{prefix}_{cid}.jpg is {im.size[0]} px wide, not {PAPER_COLS} x {PITCH}"
                part = im.convert("RGB").crop((0, 0, COLS * PITCH, im.size[1]))
                assert size in (None, part.size), f"{prefix}_{cid}.jpg gives {part.size}, not {size}"
                size = part.size
                part.save(dest, "WEBP", quality=QUALITY, method=6)

    data = {
        "models": [mid for mid, _ in MODELS],
        "classes": [{"id": cid, "name": name} for cid, name in CLASSES],
        "size": list(size),
        "source": "the paper's fig:dist-confusion and fig:dist-confusion-extra (Chamfer-Overleaf/figures/grids_3x10); loaded by bin/chamfer/imm_biggan.py",
    }
    path = ROOT / "_data" / "chamfer" / "imm_biggan.json"
    path.write_text(dumps(data) + "\n")
    files = list(out.rglob("*.webp"))
    print(f"{out.relative_to(ROOT)}: {len(files)} images of {size[0]} x {size[1]}, {sum(f.stat().st_size for f in files) / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
