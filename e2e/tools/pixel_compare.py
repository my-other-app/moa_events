"""Compare a built capture with its Figma reference (QUALITY_BAR_PIXEL).

Usage: python3 -I pixel_compare.py REF.png CAP.png [--mask x0,y0,x1,y1 ...] [--cut y0,y1 ...] [--json]

Both images are taken at 1x and the same size (the capture is cropped/padded to
the reference). Reports:
  mean   mean absolute RGB difference over the unmasked area (0-255); pass <= 2.0
  region the worst 64x64 tile's mean difference and where it is
  offset the shift (dx, dy in -3..3) that best aligns each 128x128 tile with
         content; any tile whose best shift is beyond +-1px is listed
  edges  (--edges) ref box edges -- straight runs of >= 48px across which the
         colour steps -- that have no capture edge within +-1px; text rarely
         makes such runs, so this checks boxes and ignores text-width drift
         (QUALITY_BAR_PIXEL section 5: pass = mean <= 2.0 and no unmatched edge)
Masks cover owner-approved differences (noted in SCREENS.md) and are drawn grey
on both images before comparing. Exit code 0 = pass, 1 = fail.
"""
import json, os, sys
from PIL import Image, ImageChops, ImageDraw, ImageStat

THRESH, TILE, BOX = 2.0, 64, 128

def load(p, size=None):
    im = Image.open(p).convert("RGB")
    if size and im.size != size:
        c = Image.new("RGB", size, (255, 255, 255)); c.paste(im.crop((0, 0, *size)), (0, 0)); im = c
    return im

def mean(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3

RUN, STEP = 48, 14

def edge_runs(im, run=RUN):
    """Horizontal and vertical edge segments: (axis, pos, a, b) where the colour steps along a straight run."""
    import numpy as np
    a = np.asarray(im.convert("L"), dtype=np.int16)
    out = []
    for axis, d in (("h", np.abs(a[1:, :] - a[:-1, :])), ("v", np.abs(a[:, 1:] - a[:, :-1]).T)):
        on = d > STEP
        for pos in range(on.shape[0]):
            row = on[pos]
            if row.sum() < run: continue
            x = 0; n = row.shape[0]
            while x < n:
                if row[x]:
                    y = x
                    while y < n and row[y]: y += 1
                    if y - x >= run: out.append((axis, pos + 1, x, y))
                    x = y
                else: x += 1
    return out

def unmatched_edges(ref, cap):
    cr = {}
    # A ref run needs a capture edge over 60% of it, so capture runs count from 60% of RUN: Chrome antialiases a
    # 16px corner a pixel or two further along than Figma, which leaves a 75-tall tile's side at 43 rows (Figma 49).
    for ax, pos, a, b in edge_runs(cap, int(RUN * 0.6)): cr.setdefault((ax, pos), []).append((a, b))
    miss = []
    for ax, pos, a, b in edge_runs(ref):
        ok = False
        for p in (pos - 1, pos, pos + 1):
            for c0, c1 in cr.get((ax, p), []):
                if min(b, c1) - max(a, c0) >= 0.6 * (b - a): ok = True; break
            if ok: break
        if not ok: miss.append({"axis": ax, "at": pos, "from": a, "to": b})
    return miss

def main(argv):
    ref_p, cap_p = argv[0], argv[1]
    masks = [tuple(int(v) for v in argv[i + 1].split(",")) for i, a in enumerate(argv) if a == "--mask"]
    # --cut y0,y1: rows of the capture taken out before comparing: a section the site has and no frame draws (each one
    # listed with its reason in pixel_masks.txt as "cut:y0,y1"). Applied bottom-up so the numbers are the capture's own.
    cuts = sorted((tuple(int(v) for v in argv[i + 1].split(",")) for i, a in enumerate(argv) if a == "--cut"), reverse=True)
    # --pad y,n: n copies of capture row y put in at y: an owner-approved Figma slip (masked) that draws its section taller
    # than the site's own (pixel_masks.txt "pad:y,n", with its reason), so what follows it lines up. Applied with the cuts.
    pads = [tuple(int(v) for v in argv[i + 1].split(",")) for i, a in enumerate(argv) if a == "--pad"]
    ops = sorted([("cut", c) for c in cuts] + [("pad", p) for p in pads], key=lambda o: o[1][0], reverse=True)
    # --keep y0,y1: capture rows that stay where they are through the cuts: something fixed to the window (the phone's
    # register bar), which a cut above it must not move.
    keeps = [tuple(int(v) for v in argv[i + 1].split(",")) for i, a in enumerate(argv) if a == "--keep"]
    if ops:
        im = Image.open(cap_p).convert("RGB")
        # keep:y0,y1,y2: rows y1..y2 are the fixed thing's shadow: laid over the moved rows with the darkening the shadow
        # gives the page's margin (column 2) in the uncut capture.
        fixed = [(k[0], im.crop((0, k[0], im.width, k[1]))) for k in keeps]
        shades = []
        for k in keeps:
            if len(k) > 2:
                bg = im.getpixel((2, k[2] + 4))
                shades.append((k[1], [tuple(min(1.0, (im.getpixel((2, y))[c] + 0.5) / (bg[c] + 0.5)) for c in range(3)) for y in range(k[1], k[2])]))
        # capture.mjs's second shot without the fixed bar: the rows under it are cut from that one.
        bare = cap_p[:-4] + ".nofixed.png"
        if keeps and os.path.exists(bare): im = Image.open(bare).convert("RGB")
        for kind, (y0, y1) in ops:
            if kind == "pad":
                n = y1
                grown = Image.new("RGB", (im.width, im.height + n))
                grown.paste(im.crop((0, 0, im.width, y0)), (0, 0))
                row = im.crop((0, y0, im.width, y0 + 1))
                for i in range(n): grown.paste(row, (0, y0 + i))
                grown.paste(im.crop((0, y0, im.width, im.height)), (0, y0 + n))
                im = grown
                continue
            keep = Image.new("RGB", (im.width, im.height - (y1 - y0)))
            keep.paste(im.crop((0, 0, im.width, y0)), (0, 0)); keep.paste(im.crop((0, y1, im.width, im.height)), (0, y0))
            im = keep
        for y0, band in fixed: im.paste(band, (0, y0))
        for y0, rows in shades:
            px = im.load()
            for i, f in enumerate(rows):
                for x in range(im.width):
                    r, g, b = px[x, y0 + i]
                    px[x, y0 + i] = (round(r * f[0]), round(g * f[1]), round(b * f[2]))
        import tempfile
        fd, cap_p = tempfile.mkstemp(suffix=".png"); os.close(fd); im.save(cap_p)
        # PX_SAVE=path keeps the capture as compared (after the cuts), to look at.
        if os.environ.get("PX_SAVE"): im.save(os.environ["PX_SAVE"])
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
    if "--edges" in argv:
        miss = unmatched_edges(ref, cap)
        ok = m <= THRESH and not miss
        out = {"mean": round(m, 2), "edges_unmatched": len(miss), "edges": miss[:6], "offsets": offsets[:6], "pass": ok}
        if "--json" in argv: print(json.dumps(out))
        else: print(f"{'PASS' if ok else 'FAIL'} mean {out['mean']} edges-off {len(miss)} {miss if os.environ.get('PX_ALL') else miss[:4]}")
        return 0 if ok else 1
    ok = m <= THRESH and not offsets
    out = {"mean": round(m, 2), "worst_tile": {"mean": round(worst[0], 1), "x": worst[1], "y": worst[2]}, "offsets": offsets[:12], "pass": ok}
    if "--json" in argv: print(json.dumps(out))
    else: print(f"{'PASS' if ok else 'FAIL'} mean {out['mean']} worst {out['worst_tile']} offsets {len(offsets)} {offsets[:4]}")
    return 0 if ok else 1

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
