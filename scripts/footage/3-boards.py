#!/usr/bin/env python3
"""Put many clips on one picture, six frames each, so they can be looked at quickly:
3-boards.py <work folder> <notes.tsv>   Only clips that have no line in the notes yet are shown."""
import csv, json, os, subprocess, sys
work, notes = sys.argv[1:3]
done = {r['file'] for r in csv.DictReader(open(notes), delimiter='\t')} if os.path.exists(notes) else set()
names = sorted(f[:-5] for f in os.listdir(work + '/meta')); names = [n for n in names if n not in done]
for f in os.listdir(work):
    if f.startswith('board-'): os.remove(f'{work}/{f}')
for k in range(0, len(names), 16):
    part = names[k:k + 16]; a = []; fl = ''
    for i, n in enumerate(part):
        m = json.load(open(f'{work}/meta/{n}.json')); a += ['-i', f'{work}/sheets/{n}.jpg']
        fl += f"[{i}]scale=990:150:force_original_aspect_ratio=decrease,pad=995:172:0:22:black,setsar=1,drawtext=text='{n} {m['seconds']}s {m['width']}x{m['height']}':fontcolor=yellow:fontsize=18:x=4:y=2[v{i}];"
    n = len(part)
    if n % 2: fl += f'color=black:s=995x172:d=1,setsar=1[v{n}];'; n += 1
    fl += ''.join(f'[v{i}]' for i in range(n)) + f'xstack=inputs={n}:layout=' + '|'.join(f'{995 * (i % 2)}_{172 * (i // 2)}' for i in range(n))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *a, '-filter_complex', fl, '-frames:v', '1', f'{work}/board-{k // 16:02d}.jpg'], check=True)
print(len(names), 'clips still need a description')
