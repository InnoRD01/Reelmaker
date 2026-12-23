# Step 1: how the footage gets sorted

Goal: one list that describes every clip, so a video can be planned without opening the footage.

## What happens

| # | What | How | Who |
| --- | --- | --- | --- |
| 1 | List every video in the folder | `1-list-drive.py` reads names and sizes from Drive. Copies in two folders are counted once. | Script |
| 2 | Copy and measure | `2-fetch.py` makes a temporary copy, checks it is complete, then reads length, size, shape, sound level and sharpness, and saves six frames | Script |
| 3 | Put frames on boards | `3-boards.py` puts 16 clips on one picture | Script |
| 4 | Look and describe | Claude looks at the boards and writes one line for each clip in `notes.tsv` | Claude |
| 5 | Write down speech | `4-speech.py` runs on the same machine. No sound is sent to an outside service. | Script |
| 6 | Build the list | `5-build-index.py` joins everything, and stops if a clip has no description | Script |
| 7 | Check | A person looks through the list and fills in who may use each clip | You |

The scripts are in `scripts/footage/`. To run it all, ask Claude Code to use the `/index-footage` skill.

## Where the videos live

- **Originals stay where they are** (Drive, hard drive or phone). Nothing there is changed, moved or deleted.
- **A temporary copy is needed** because Drive cannot look inside a video. The copy goes to the machine running Claude Code. In a cloud session that is not your computer, and it is cleared when the session ends.
- **After sorting, the copies can go.** The list keeps a link to each original. For a video, only the chosen clips are copied again.
- **Not tested yet:** reading only a few frames straight from Drive. That would save most of the download, but speech would still need almost the whole file.

## What the list records

| Field | Meaning |
| --- | --- |
| `file`, `folder`, `link` | Which clip, and where the original is |
| `what`, `shot`, `people`, `mood` | What you see |
| `best_part` | The most useful seconds |
| `good_for` | Where it could fit in a video |
| `rating` | 3 = use first, 2 = useful, 1 = only if needed. This is Claude's opinion from still frames. |
| `picked_by_owner` | It was in a "Selected" folder |
| `shape`, `vertical_crop` | Whether an upright video can be cut from it. "Soft" means it has to be enlarged. |
| `speech` | What was said. Written by a machine, so names and other languages are often wrong. Listen before quoting. |
| `ok_to_use`, `brands` | Starts as "to confirm". A person fills this in. |

Files made here: `media-manifest.json` (for Claude) and `footage-list.csv` (for a spreadsheet app).

## Privacy

This repo is public. The footage, the list and its links are blocked by `.gitignore`, so keep a copy of the list somewhere private. Before a clip is published, check that the people in it agreed. For children, check with a parent or guardian.
