"""
Regenerates src/data/dc8-photos.json from a checkout of github.com/efdevcon/dc8-photos.

  git clone https://github.com/efdevcon/dc8-photos /tmp/dc8-photos
  python3 -I scripts/dc8-photos-manifest.py /tmp/dc8-photos src/data/dc8-photos.json

Output: [[filename, width, height], ...] in natural filename order. Dimensions let the
gallery reserve each tile's aspect ratio up front (no layout shift while images lazy-load).
"""
import json, os, re, sys
from PIL import Image

src, dest = sys.argv[1], sys.argv[2]
files = [f for f in os.listdir(src) if f.lower().endswith('.jpg')]
files.sort(key=lambda f: [int(t) if t.isdigit() else t.lower() for t in re.split(r'(\d+)', f)])
out = []
for f in files:
    with Image.open(os.path.join(src, f)) as im:
        out.append([f, im.width, im.height])
with open(dest, 'w') as fh:
    json.dump(out, fh, separators=(',', ':'))
print(f'{len(out)} photos')
