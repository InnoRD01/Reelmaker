#!/usr/bin/env python3
"""Write down speech in every clip, on this computer: 4-speech.py <clips folder> <work folder>
Needs: pip install faster-whisper. Nothing is sent to an outside service."""
import json, os, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
clips, work = sys.argv[1:3]
model = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=4)
os.makedirs(work + '/speech', exist_ok=True)
for f in sorted(os.listdir(work + '/meta')):
    n = f[:-5]; out = f'{work}/speech/{f}'
    if os.path.exists(out) or not json.load(open(f'{work}/meta/{f}'))['audio']: continue
    try:
        pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{clips}/{n}', '-vn', '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
        segs, info = model.transcribe(np.frombuffer(pcm, np.int16).astype(np.float32) / 32768, vad_filter=True)
        json.dump(dict(lang=info.language, p=round(info.language_probability, 2), segs=[(round(s.start, 1), round(s.end, 1), s.text.strip(), round(s.no_speech_prob, 2), round(s.avg_logprob, 2)) for s in segs]), open(out, 'w'), ensure_ascii=False)
    except Exception as e: print('FAILED', n, repr(e)[:200], flush=True)
print('done', flush=True)
