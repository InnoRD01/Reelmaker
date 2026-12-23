#!/usr/bin/env python3
"""Join measurements, descriptions and speech into the footage list:
5-build-index.py <work folder> <vault folder> <source name>
Writes media-manifest.json (for the agent) and footage-list.csv (opens in any spreadsheet app)."""
import csv, json, os, sys
work, vault, source = sys.argv[1:4]
notes = {r['file']: r for r in csv.DictReader(open(f'{vault}/notes.tsv'), delimiter='\t')}
items = {x['title']: x for x in json.load(open(f'{work}/list.json'))}
out = []
for f in sorted(os.listdir(work + '/meta')):
    m = json.load(open(f'{work}/meta/{f}')); n = m['file']
    if n not in notes: sys.exit(f'No description yet: {n}')
    d = notes[n]; sp = f'{work}/speech/{f}'; w, h = m['width'], m['height']
    segs = json.load(open(sp))['segs'] if os.path.exists(sp) else []
    # Can a full-height upright piece be cut out and still be at least 1080 wide?
    shape = 'vertical' if h > w else 'square' if h == w else 'horizontal'
    crop = 'already vertical' if h > w else 'sharp' if h * 9 / 16 >= 1080 else 'soft'
    out.append(dict(
        file=n, source=source, folder=m['folder'], link=f"https://drive.google.com/file/d/{m['id']}/view", drive_id=m['id'],
        picked_by_owner=items[n].get('selected', False), rating=int(d['rating']),
        what=d['what'], shot=d['shot'], people=d['people'], mood=d['mood'], best_part=d['best_part'], good_for=d['good_for'],
        seconds=m['seconds'], shape=shape, width=w, height=h, fps=m['fps'], vertical_crop=crop, mb=m['mb'], filmed=m['filmed'],
        speech=' '.join(s[2] for s in segs), speech_checked=False,
        ok_to_use='to confirm', brands='to confirm'))
out.sort(key=lambda x: (-x['rating'], not x['picked_by_owner'], x['file']))
json.dump(out, open(f'{vault}/media-manifest.json', 'w'), indent=1, ensure_ascii=False)
with open(f'{vault}/footage-list.csv', 'w', newline='', encoding='utf-8-sig') as fh:
    c = csv.DictWriter(fh, out[0].keys()); c.writeheader(); c.writerows(out)
missing = set(items) - {x['file'] for x in out}
print(len(out), 'clips listed.', f'Missing: {sorted(missing)}' if missing else 'None missing.')
