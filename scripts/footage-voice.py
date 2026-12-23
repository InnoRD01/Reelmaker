#!/usr/bin/env python3
"""Turns narration.json into one voice file per line, with word timings.
python3 scripts/footage-voice.py <storyboard folder>
The voice comes from the brand's brand.json. Set ELEVENLABS_API_KEY on your own computer."""
import base64, json, os, sys, urllib.request
from pathlib import Path
root = Path(__file__).resolve().parent.parent; d = Path(sys.argv[1]).resolve()
v = json.loads((root / '00-brands' / d.parent.name / 'brand.json').read_text())['voice']
(d / 'voice').mkdir(exist_ok=True); out = {}
for k, text in json.loads((d / 'narration.json').read_text()).items():
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{v['id']}/with-timestamps",
        json.dumps(dict(text=text, model_id=v['model'], voice_settings=dict(stability=.5, similarity_boost=.75))).encode(),
        {'content-type': 'application/json', 'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy')})
    r = json.loads(urllib.request.urlopen(req).read()); a = r['alignment']
    (d / f'voice/{k}.mp3').write_bytes(base64.b64decode(r['audio_base64']))
    words, i = [], 0
    for x in text.split(' '):
        words.append([x, a['character_start_times_seconds'][i], a['character_end_times_seconds'][i + len(x) - 1]]); i += len(x) + 1
    out[k] = dict(text=text, seconds=words[-1][2], words=words); print(k, words[-1][2], text)
(d / 'voice/timings.json').write_text(json.dumps(out, indent=1))
