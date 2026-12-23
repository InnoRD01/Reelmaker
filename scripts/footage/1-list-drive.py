#!/usr/bin/env python3
"""List every video in a Google Drive folder without downloading it: 1-list-drive.py <folder id> <list.json>
The folder must be shared as "anyone with the link". Looks inside subfolders, skips macOS "._" files,
and lists a video only once when the same name and size appears in two folders."""
import html, json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

curl = lambda *a: subprocess.run(['curl', '-sL', '-m', '40', *a], capture_output=True, text=True).stdout

def folder(job):
    fid, path = job; out = []
    for b in curl(f'https://drive.google.com/embeddedfolderview?id={fid}#list').split('id="entry-')[1:]:
        t = re.search(r'flip-entry-title">([^<]*)', b)
        out.append(dict(id=b.split('"')[0], title=html.unescape(t[1]) if t else '?', folder='/folders/' in b, path=path))
    if not out: print('Empty or not shared:', path or '/')
    return out

def size(x):
    r = re.findall(r'(?i)content-range: bytes 0-0/(\d+)', curl('-r', '0-0', '-D', '-', '-o', '/dev/null', f"https://drive.usercontent.google.com/download?id={x['id']}&export=download&confirm=t"))
    x['bytes'] = int(r[-1]) if r else None
    return x

todo, files = [(sys.argv[1], '')], []
with ThreadPoolExecutor(8) as pool:
    while todo:
        found = [x for r in pool.map(folder, todo) for x in r]
        todo = [(x['id'], x['path'] + '/' + x['title']) for x in found if x['folder']]
        files += [x for x in found if not x['folder'] and not x['title'].startswith('._') and x['title'].lower().endswith(('.mp4', '.mov', '.m4v', '.mxf', '.mts'))]
    files = list(pool.map(size, files))
bad = [x['title'] for x in files if x['bytes'] is None]
if bad: print('Size unknown, left out:', bad)
once = {}
for x in sorted((x for x in files if x['bytes'] is not None), key=lambda x: x['path'].lower().startswith('/selected')):
    x['selected'] = x['path'].lower().startswith('/selected')
    k = (x['title'], x['bytes'])
    if k in once: once[k]['selected'] = once[k]['selected'] or x['selected']
    else: once[k] = x
out = sorted(once.values(), key=lambda x: (not x['selected'], x['bytes']))
json.dump(out, open(sys.argv[2], 'w'), indent=1)
print(f"{len(files)} videos found, {len(out)} different ones, {sum(x['bytes'] for x in out) / 1e9:.1f} GB")
