#!/usr/bin/env python3
"""Download clips and measure each one: fetch-footage.py <list.json> <clips folder> <work folder>
The list holds id, title, path and bytes for each file. Safe to run again: finished files are skipped."""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

items, clips, work = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
os.makedirs(work + '/sheets', exist_ok=True); os.makedirs(work + '/meta', exist_ok=True); os.makedirs(clips, exist_ok=True)
run = lambda *a, t=600: subprocess.run(a, capture_output=True, text=True, timeout=t)

def one(x):
    try:
        out = f"{clips}/{x['title']}"; meta = f"{work}/meta/{x['title']}.json"
        if os.path.exists(meta): return
        if not (os.path.exists(out) and os.path.getsize(out) == x['bytes']):
            run('curl', '-sL', '--fail', '--retry', '4', '-C', '-', '-o', out, f"https://drive.usercontent.google.com/download?id={x['id']}&export=download&confirm=t", t=900)
        if os.path.getsize(out) != x['bytes']: raise Exception('incomplete download')
        p = json.loads(run('ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', out).stdout)
        v = next(s for s in p['streams'] if s['codec_type'] == 'video'); audio = any(s['codec_type'] == 'audio' for s in p['streams'])
        rot = next((int(d['rotation']) for d in v.get('side_data_list', []) if 'rotation' in d), 0)
        w, h = (v['height'], v['width']) if rot % 180 else (v['width'], v['height']); dur = float(p['format']['duration'])
        a, b = v['avg_frame_rate'].split('/')
        m = dict(file=x['title'], id=x['id'], folder=x['path'], mb=round(x['bytes'] / 1e6), seconds=round(dur, 1), width=w, height=h, fps=round(int(a) / int(b), 2), codec=v['codec_name'], color=v.get('color_transfer'), filmed=p['format'].get('tags', {}).get('com.apple.quicktime.creationdate') or p['format'].get('tags', {}).get('creation_time'), audio=audio)
        # Six evenly spaced frames in one picture, plus how sharp each one is.
        frames = []
        for i in range(6):
            f = f"{work}/sheets/{x['title']}.{i}.jpg"; t = dur * (i + .5) / 6
            r = run('ffmpeg', '-v', 'info', '-y', '-threads', '1', '-ss', f'{t:.2f}', '-i', out, '-frames:v', '1', '-vf', 'scale=w=640:h=640:force_original_aspect_ratio=decrease,blurdetect,metadata=print', f)
            k = re.search(r'blur=([\d.]+)', r.stderr); frames.append(dict(t=round(t, 1), blur=float(k[1]) if k else None))
        m['frames'] = frames
        run('ffmpeg', '-v', 'error', '-y', '-i', f"{work}/sheets/{x['title']}.%d.jpg", '-vf', 'scale=-2:300,tile=6x1', '-frames:v', '1', f"{work}/sheets/{x['title']}.jpg")
        for i in range(6): os.path.exists(q := f"{work}/sheets/{x['title']}.{i}.jpg") and os.remove(q)
        if audio:
            r = run('ffmpeg', '-hide_banner', '-i', out, '-vn', '-af', 'volumedetect', '-f', 'null', '-').stderr
            m['mean_db'] = float(re.search(r'mean_volume: (\S+)', r)[1])
        json.dump(m, open(meta, 'w'), indent=1); print('ok', x['title'], flush=True)
    except Exception as e: print('FAILED', x['title'], repr(e)[:300], flush=True)

with ThreadPoolExecutor(4) as pool: list(pool.map(one, items))
print('done', flush=True)
