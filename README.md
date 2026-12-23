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

## Known limits

- The drawn stand-in scenes only fit vertical video. Scenes with a `clip` work in any shape.
- A clip always starts at its beginning. Trim it first with ffmpeg.
