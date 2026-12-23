---
name: index-footage
description: Step 1 of the video process. Sort a folder of footage and describe every clip in one list. Use when someone shares a folder or Drive link of videos to sort, index or document, or adds new footage.
---

# Index footage

Read `01-media-vault/README.md` first. It explains the steps, the fields and the privacy rules.

Use a work folder outside the repo (`$WORK`). Everything can be run again: finished clips are skipped.

1. `python3 scripts/footage/1-list-drive.py <folder id> $WORK/list.json`. Tell the user how many videos and how many GB, and check that the disk has room.
   For footage on a hard drive, write the same list by hand (`id`, `title`, `path`, `bytes`, `selected`) and put the files in the clips folder. `2-fetch.py` then only measures them. Names must be different from each other.
2. `python3 scripts/footage/2-fetch.py $WORK/list.json 01-media-vault/clips $WORK` in the background. Look for `FAILED` lines when it ends.
3. `python3 scripts/footage/3-boards.py $WORK 01-media-vault/notes.tsv`, then look at every `$WORK/board-*.jpg`.
4. Add one line for each clip to `01-media-vault/notes.tsv`, separated by tabs:
   `file, shot, people, what, mood, best_part, good_for, rating`.
   - Describe only what is visible. Do not name people or guess who they are.
   - Look at clips over 30 seconds more closely (one frame every few seconds).
   - Rate 1 for clips that are blurred, blocked, sideways or under 2 seconds. Never delete anything.
5. `python3 scripts/footage/4-speech.py 01-media-vault/clips $WORK` (needs `faster-whisper`).
6. `python3 scripts/footage/5-build-index.py $WORK 01-media-vault "<source name>"`. It stops if a description is missing.
7. Send the user `footage-list.csv`. Say how many clips there are, what they show, the best ones, what is missing for a good video, and that permission is still to confirm.

Never commit footage, `notes.tsv`, the list or Drive links while the repo is public.
