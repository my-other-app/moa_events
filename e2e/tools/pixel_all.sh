#!/bin/bash
# Captures the frames in e2e/tools/frames.txt (or those whose name matches $1) and
# compares each with e2e/figma-refs/<state>-<width>-<theme>.png (pixel_compare.py).
# Needs the dev server (PX_BASE, default http://localhost:3005) started with
#   NODE_OPTIONS=--require e2e/tools/freeze-clock.cjs npx next dev -p 3005
# PX_EDGES=1 adds the ±1px box-edge check (pass rule, WEBSITE_PIXEL §6.1).
# Masks: e2e/tools/pixel_masks.txt ("<state>-<width> <theme|both> x0,y0,x1,y1 ... # reason"); "cut:y0,y1" takes
# those capture rows out first (a section the site has that no frame draws; mask boxes are in the frame's numbers);
# "pad:y,n" puts n copies of capture row y in at y (a masked Figma slip drawn taller than the site's section);
# "keep:y0,y1" leaves those capture rows in place through the cuts (a bar fixed to the window).
set -u
E=$(cd "$(dirname "$0")/.." && pwd); OUT=${PX_OUT:-/tmp/moa-px}; mkdir -p "$OUT"
jobs=$(awk -v m="${1:-.}" '!/^#/ && NF>=3 && $1 ~ m { print $1":"$2":"$3 }' "$E/tools/frames.txt")
[ -n "${PX_SKIP_SHOOT:-}" ] || node "$E/tools/capture.mjs" "$OUT" $jobs >/dev/null
for j in $jobs; do
  IFS=: read -r name preview width <<<"$j"
  for theme in light dark; do
    b="$name-$width-$theme"
    [ -f "$E/figma-refs/$b.png" ] || { printf "%-24s %-5s no ref\n" "$name-$width" "$theme"; continue; }
    masks=$(awk -v n="$name-$width" -v t="$theme" '$1==n && ($2==t || $2=="both") { for (i=3;i<=NF;i++) { if ($i=="#") break; if ($i ~ /^cut:/) printf "--cut %s ", substr($i,5); else if ($i ~ /^pad:/) printf "--pad %s ", substr($i,5); else if ($i ~ /^keep:/) printf "--keep %s ", substr($i,6); else printf "--mask %s ", $i } }' "$E/tools/pixel_masks.txt" 2>/dev/null)
    # The pyenv Python by its full path: the Mac's /Library/Frameworks python3 prints nothing and exits 0 (12 Dec), so a
    # silent run is a failure, never a pass.
    res=$(${PY:-$HOME/.pyenv/versions/3.11.11/bin/python3} -E "$E/tools/pixel_compare.py" "$E/figma-refs/$b.png" "$OUT/$b.png" $masks ${PX_EDGES:+--edges} 2>&1)
    case "$res" in *mean*) ;; *) res="FAIL no measurement (compare printed nothing: check PY) $res" ;; esac
    printf "%-24s %-5s %s\n" "$name-$width" "$theme" "$res" | cut -c1-150
  done
done
