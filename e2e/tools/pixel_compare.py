"""Compare a built capture with its Figma reference (QUALITY_BAR_PIXEL).

Usage: python3 -I pixel_compare.py REF.png CAP.png [--mask x0,y0,x1,y1 ...] [--json]

Both images are taken at 1x and the same size (the capture is cropped/padded to
the reference). Reports:
  mean   mean absolute RGB difference over the unmasked area (0-255); pass <= 2.0
  region the worst 64x64 tile's mean difference and where it is
  offset the shift (dx, dy in -3..3) that best aligns each 128x128 tile with
         content; any tile whose best shift is beyond +-1px is listed
Masks cover owner-approved differences (noted in SCREENS.md) and are drawn grey
on both images before comparing. Exit code 0 = pass, 1 = fail.
"""
import json, sys
from PIL import Image, ImageChops, ImageDraw, ImageStat

THRESH, TILE, BOX = 2.0, 64, 128

def load(p, size=None):
    im = Image.open(p).convert("RGB")
    if size and im.size != size:
        c = Image.new("RGB", size, (255, 255, 255)); c.paste(im.crop((0, 0, *size)), (0, 0)); im = c
    return im

def mean(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3

def main(argv):
    ref_p, cap_p = argv[0], argv[1]
    masks = [tuple(int(v) for v in argv[i + 1].split(",")) for i, a in enumerate(argv) if a == "--mask"]
    ref = load(ref_p); cap = load(cap_p, ref.size)
    for im in (ref, cap):
        d = ImageDraw.Draw(im)
        for m in masks: d.rectangle(m, fill=(128, 128, 128))
    W, H = ref.size
    m = mean(ref, cap)
    worst = (0.0, 0, 0)
    for y in range(0, H, TILE):
        for x in range(0, W, TILE):
            box = (x, y, min(x + TILE, W), min(y + TILE, H))
            v = mean(ref.crop(box), cap.crop(box))
            if v > worst[0]: worst = (v, x, y)
    offsets = []
    for y in range(0, H - BOX, BOX):
        for x in range(0, W - BOX, BOX):
            r = ref.crop((x, y, x + BOX, y + BOX))
            if ImageStat.Stat(r.convert("L")).stddev[0] < 8: continue  # flat: nothing to align
            best = min(((mean(r, cap.crop((x + dx, y + dy, x + dx + BOX, y + dy + BOX))), dx, dy)
                        for dx in range(-3, 4) for dy in range(-3, 4) if 0 <= x + dx and 0 <= y + dy and x + dx + BOX <= W and y + dy + BOX <= H))
            if (abs(best[1]) > 1 or abs(best[2]) > 1) and best[0] < mean(r, cap.crop((x, y, x + BOX, y + BOX))) - 1:
                offsets.append({"x": x, "y": y, "dx": best[1], "dy": best[2]})
    ok = m <= THRESH and not offsets
    out = {"mean": round(m, 2), "worst_tile": {"mean": round(worst[0], 1), "x": worst[1], "y": worst[2]}, "offsets": offsets[:12], "pass": ok}
    if "--json" in argv: print(json.dumps(out))
    else: print(f"{'PASS' if ok else 'FAIL'} mean {out['mean']} worst {out['worst_tile']} offsets {len(offsets)} {offsets[:4]}")
    return 0 if ok else 1

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
