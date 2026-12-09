"""
Regenerates src/data/dc8-photos.json from a checkout of github.com/efdevcon/dc8-photos.

  git clone https://github.com/efdevcon/dc8-photos /tmp/dc8-photos
  python3 -I scripts/dc8-photos-manifest.py /tmp/dc8-photos src/data/dc8-photos.json

Output: [[path, width, height, [category, ...]], ...], path relative to the repo root.
Dimensions let the gallery reserve each tile's aspect ratio up front (no layout shift
while images lazy-load).

Categories mirror the folders of the Devcon 8 photo Drive. A photo in a subfolder named
after a category id (day-1 ... day-4, creative, closing) gets that category. Photos in
the repo root keep the categories the current manifest gives them (the repo started
flat), so re-running never loses them.

Exact duplicates (same bytes) are listed once: a copy in the same category is
dropped, a copy in another category adds that category to the first one.
"""
import hashlib, json, os, re, sys
from PIL import Image

CATEGORIES = ['day-1', 'day-2', 'day-3', 'day-4', 'creative', 'closing']

src, dest = sys.argv[1], sys.argv[2]

previous = {}
if os.path.exists(dest):
    with open(dest) as fh:
        previous = {row[0]: row[3] for row in json.load(fh) if len(row) > 3}


def natural(path):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r'(\d+)', path)]


paths = []
for root, dirs, files in os.walk(src):
    dirs[:] = [d for d in dirs if not d.startswith('.')]
    for f in files:
        if f.lower().endswith('.jpg'):
            paths.append(os.path.relpath(os.path.join(root, f), src))
paths.sort(key=natural)

rows, by_hash = [], {}
for path in paths:
    folder = path.split(os.sep)[0] if os.sep in path else None
    cats = [folder] if folder in CATEGORIES else previous.get(path, [])
    with open(os.path.join(src, path), 'rb') as fh:
        digest = hashlib.sha1(fh.read()).hexdigest()
    if digest in by_hash:
        row = by_hash[digest]
        row[3] += [c for c in cats if c not in row[3]]
        continue
    with Image.open(os.path.join(src, path)) as im:
        row = [path.replace(os.sep, '/'), im.width, im.height, list(cats)]
    by_hash[digest] = row
    rows.append(row)

rank = lambda c: CATEGORIES.index(c) if c in CATEGORIES else len(CATEGORIES)
for row in rows:
    row[3].sort(key=rank)
# Chronological: by first category (Day 1 first), then natural filename order.
rows.sort(key=lambda r: rank(r[3][0]) if r[3] else len(CATEGORIES))

with open(dest, 'w') as fh:
    json.dump(rows, fh, separators=(',', ':'))
print(f'{len(rows)} photos ({len(paths) - len(rows)} duplicates skipped)')
