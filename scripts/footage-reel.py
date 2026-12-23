#!/usr/bin/env python3
"""Builds a video from real clips: python3 scripts/footage-reel.py <storyboard folder> [version] [--check]

The storyboard says which moment of which clip plays when, and which voice is heard.
Real voices from the clips and the ElevenLabs lines share one track. --check stops after
cutting and makes one picture of every shot (start and end), so bad shots are caught early."""
import json, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

root = Path(__file__).resolve().parent.parent
args = [a for a in sys.argv[1:] if not a.startswith('--')]
d = Path(args[0]).resolve(); version = args[1] if len(args) > 1 else 'v1'
sb = json.loads((d / 'storyboard.json').read_text())
W, H, FPS, END = sb['width'], sb['height'], sb['fps'], sb['duration']
clips = root / '01-media-vault/clips'
work = root / '05-renders' / sb['brand'] / d.name / 'work'; work.mkdir(parents=True, exist_ok=True)
lines = json.loads((d / 'voice/timings.json').read_text())
ff = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, a)], check=True)

def cut(job):
    i, s = job
    until = sb['shots'][i + 1]['at'] if i + 1 < len(sb['shots']) else END
    s['file'], s['until'] = f'shot-{i:02d}.mp4', until
    key = work / f'shot-{i:02d}.json'; want = json.dumps([s, W, H, FPS])
    if key.exists() and key.read_text() == want and (work / s['file']).exists(): return
    n = round(until * FPS) - round(s['at'] * FPS)
    ff('-ss', s['in'], '-i', clips / s['clip'], '-an', '-vf',
       f"fps={FPS},crop='min(iw,ih*{W}/{H})':'min(ih,iw*{H}/{W})':'(iw-ow)*{s.get('x', .5)}':'(ih-oh)/2',scale={W}:{H}:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=1,{s.get('grade', 'eq=contrast=1.04:saturation=1.05:gamma=1.06')}",
       '-frames:v', n, '-c:v', 'libx264', '-crf', 16, '-preset', 'veryfast', '-pix_fmt', 'yuv420p', work / s['file'])
    key.write_text(want)

def sound(job):
    i, s = job
    f = work / f'sound-{i:02d}.wav'
    if 'voice' in s: src, chain = ['-i', d / f"voice/{s['voice']}.mp3"], ''
    else: # clean up room noise in the real recordings
        src = ['-ss', s['in'], '-t', s['out'] - s['in'], '-i', clips / s['clip']]
        chain = 'highpass=f=110,' + ('afftdn=nr=6:nf=-35,' if s.get('clean', True) else '') + 'acompressor=threshold=-30dB:ratio=3:makeup=2,'
    ff(*src, '-vn', '-af', chain + 'loudnorm=I=-17:TP=-2:LRA=7,aresample=48000,afade=t=in:d=0.04,areverse,afade=t=in:d=0.12,areverse', '-ac', 2, f)
    return f

with ThreadPoolExecutor(3) as p:
    list(p.map(cut, enumerate(sb['shots'])))
    voices = list(p.map(sound, enumerate(sb['sound'])))

if '--check' in sys.argv:
    for i, s in enumerate(sb['shots']):
        n = round(s['until'] * FPS) - round(s['at'] * FPS)
        ff('-i', work / s['file'], '-vf', f"select='eq(n,2)+eq(n,{n - 3})',scale=200:-1,tile=2x1", '-frames:v', 1, work / f'check-{i:02d}.jpg')
    ff('-i', work / 'check-%02d.jpg', '-vf', 'tile=7x3:padding=6', '-frames:v', 1, work / 'check.jpg')
    print(work / 'check.jpg'); sys.exit()

# Quiet room sound under everything, so cuts between voices do not drop to silence.
room = sb.get('room', {'clip': 'IMG_3643.MOV', 'in': 0})
inputs = ['-stream_loop', '-1', '-ss', room['in'], '-i', clips / room['clip']]
for f in voices: inputs += ['-i', f]
parts = [f"[0:a]highpass=f=150,lowpass=f=5000,loudnorm=I=-38:TP=-9,aresample=48000,aformat=channel_layouts=stereo,atrim=0:{END},afade=t=in:d=0.3,afade=t=out:st={END - 1.5}:d=1.5[a0]"]
parts += [f"[{i + 1}:a]adelay={round(s['at'] * 1000)}:all=1[a{i + 1}]" for i, s in enumerate(sb['sound'])]
names = ''.join(f'[a{i}]' for i in range(len(voices) + 1))
ff(*inputs, '-filter_complex', ';'.join(parts) + f';{names}amix=inputs={len(voices) + 1}:normalize=0:duration=first,alimiter=limit=0.8:level=0[m]', '-map', '[m]', '-t', END, '-ar', 48000, work / 'mix.wav')

words = []
for s in sb['sound']:
    if 'voice' in s: g = [dict(text=w, start=s['at'] + a, end=s['at'] + b) for w, a, b in lines[s['voice']]['words']]
    else:
        t = [[w, s['at'] + a - s['in']] for w, a in s['words']]
        g = [dict(text=w, start=a, end=t[i + 1][1] if i + 1 < len(t) else s['at'] + s['out'] - s['in']) for i, (w, a) in enumerate(t)]
    words.append(dict(real='clip' in s, words=g))
brand = root / '00-brands' / sb['brand']
for f in (brand / 'assets').iterdir(): shutil.copy(f, work / f.name)
props = work / 'props.json'
props.write_text(json.dumps(dict(storyboard=sb, brand=json.loads((brand / 'brand.json').read_text()), lines=words)))
out = work.parent / f'{version}.mp4'
cmd = ['npx', 'remotion', 'render', 'src/index.ts', 'Footage', str(out), f'--props={props}', f'--public-dir={work}', '--log=error', '--bundle-cache=false', '--crf=18']
if os.environ.get('BROWSER'): cmd += [f"--browser-executable={os.environ['BROWSER']}", '--chrome-mode=chrome-for-testing']
subprocess.run(cmd, cwd=root / 'template', check=True)
print(out)
