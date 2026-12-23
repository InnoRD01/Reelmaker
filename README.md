# Reelmaker

A process for turning footage and ideas into finished videos. See `brief.txt` for the whole journey.

## Sort footage (step 1)

Ask Claude Code to use `/index-footage` with a Drive link. How it works: [`01-media-vault/README.md`](01-media-vault/README.md).

## Make a video

1. Add a brand: copy `00-brands/placeholder/` and edit `brand.json`.
2. Write a storyboard: `04-storyboards/<brand>/<video>/storyboard.json`. Each scene has the spoken `line`, a `layout`, and optionally a `clip` (path to a video file), which fills the screen for that line.
3. Make the voice and word timings, then the video:

```bash
(cd template && npm install)
```

```bash
node scripts/voice.mjs 04-storyboards/placeholder/test-01
```

```bash
node scripts/render.mjs 04-storyboards/placeholder/test-01 v1
```

Finished videos go to `05-renders/` (not saved in Git). On your own computer, set `ELEVENLABS_API_KEY` before making a voice. You need Node 20+ and ffmpeg.

## Make a video from real clips

Use this when the clips and the people in them carry the video.

1. Write the spoken lines in `narration.json` (`{"1": "First line.", "2": "..."}`), then make the voice:

```bash
python3 scripts/footage-voice.py 04-storyboards/<brand>/<video>
```

2. Write `storyboard.json`:
   - `shots`: when each shot starts (`at`), which `clip`, where in the clip to begin (`in`), and which part to keep when cropping to vertical (`x`, 0 is left, 1 is right).
   - `sound`: when each voice starts. It is either a spoken line (`voice`) or a moment recorded in a clip (`clip`, `in`, `out`, and its `words` with times).
   - `end`: when the closing card starts and what it says.
3. Check the first and last frame of every shot before rendering. This catches bad crops early:

```bash
python3 scripts/footage-reel.py 04-storyboards/<brand>/<video> --check
```

4. Make the video:

```bash
python3 scripts/footage-reel.py 04-storyboards/<brand>/<video> v1
```

Lessons so far: use people's real voices, not only narration. Check who is really speaking before showing a face. Check the recorded words in a longer piece of the clip, because very short pieces are easy to mishear.

Real brands and their storyboards are not saved in this repo while it is public.

## Known limits

- The drawn stand-in scenes only fit vertical video. Scenes with a `clip` work in any shape.
- With `render.mjs`, a clip always starts at its beginning. `footage-reel.py` can start anywhere.
