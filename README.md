# ferrydock

Dock large files (RAW video) on your own disks and NAS instead of git-annex or Git LFS. A small pointer `<file>.ferrydock.pointer.json` next to each file goes into git; the file itself goes to readable folders on the drives you name, and leaves your SSD only once enough verified copies exist.

No git filters, no hash-named object folders, no server: one CLI and two kinds of JSON.

```sh
ferrydock init --project Film_2026
ferrydock remote add wd /Volumes/WD_4TB/ferrydock
ferrydock remote add t7 /Volumes/SAMSUNG_T7/ferrydock
ferrydock remote add nuc --type rclone ssh=nuc path=/mnt/wd/ferrydock   # a disk in another machine
ferrydock hook install       # keep the large files out of commits
ferrydock add raw/           # to every connected primary remote
ferrydock add                # every new file matching "track"
ferrydock sync               # every docked file onto every connected remote that lacks it
ferrydock global sync        # the same in every repository on this machine, from any directory
ferrydock drop raw/          # only when 2 copies are verified right now
ferrydock get raw/den1/A001_C004.braw
ferrydock status
```

## Files

### `ferrydock.config.json` (repository root, committed)

```json
{
  "version": 1,
  "project": "Film_2026",
  "minCopies": 2,
  "track": ["raw/**/*.{braw,mov}", "stills/**/*.png"],
  "remotes": {
    "wd": { "type": "local", "id": "7f3a…", "path": "/Volumes/WD_4TB/ferrydock", "primary": true }
  }
}
```

- `project`: the folder on every remote, so a file lands at `<remote path>/<project>/<path in the repository>`, e.g. `/Volumes/WD_4TB/ferrydock/Film_2026/raw/den1/A001_C004.braw`. `init` takes the repository's name (from `origin`, else the folder holding `.git`), so every worktree of one repository shares it.
- A remote's `path` is the root for every project on that disk (`/Volumes/WD_4TB/ferrydock`), not the project's own folder; `remote add` notes a path that ends in the project name. On a mounted disk the folders are created at any depth; a disk that is not mounted is refused.
- Paths on the disks mirror the repository, hidden folders included: a file in `.claude/raw/` lands in `<project>/.claude/raw/`, which Finder hides until you press ⌘⇧. (Cmd+Shift+period).
- `minCopies`: verified copies a file needs before `drop` removes it locally.
- A `local` remote is recognised by the marker `.ferrydock-remote.json` (with its `id`) in its dock directory: first at `path`, then at the same path under every other mounted volume, so `/Volumes/WD_4TB 1` or a renamed disk still works. One disk can serve several repositories.
- `track`: globs from the repository root (picomatch: `**`, `*`, `{mov,braw}`) of the files ferrydock looks after. `ferrydock add` without paths docks every matching file that has no pointer yet, and `status` lists them as not docked. A glob starting with `!` leaves files out (`"!raw/old-project/**"`). Matching files git tracks (Git LFS too) are skipped and only counted, with the first few named (`status --verbose` lists them all); `git rm --cached -- <file>` (and its pattern out of `.gitattributes`) hands one over. A Git LFS pointer whose file was never pulled is never docked in its place: `git lfs pull` first. Other files, like `notes.txt` next to the clips, stay in git.
- `maxGitFileSizeMb` (optional): `ferrydock check` also refuses a new file larger than this many megabytes that `track` does not cover. `git commit --no-verify` skips the hook, so run `ferrydock check --all` in CI too.
- `connectors`: modules with custom connectors, see [Connectors](#connectors).
- `primary` (`remote add --primary`; the first remote gets it automatically): `add` copies new files there. Remotes without it, an office NAS for example, are only filled up by `sync`.

### `<file>.ferrydock.pointer.json` (next to each file, committed)

```json
{
  "version": 1,
  "size": 20000000,
  "fingerprint": "fp1:396896ac…",
  "addedAt": "2026-12-20T14:46:25.177+01:00",
  "locations": {
    "t7": { "path": "Film_2026/raw/den1/A001_C004.braw", "copiedAt": "2026-12-20T14:46:25.279+01:00" },
    "wd": { "path": "Film_2026/raw/den1/A001_C004.braw", "copiedAt": "2026-12-20T14:46:25.237+01:00" }
  }
}
```

- `fingerprint` (`fp1`): SHA-256 of the size plus 4 MiB from the start, the middle and the end. Identifies a clip in milliseconds without reading it whole. The price: a change that keeps the size and misses the samples (a damaged byte, a file rewritten in place) is not noticed.
- `locations[*].path` is relative to the remote's dock directory.

### `<file>.ferrydock.preview.jpg` (next to each video, committed)

A contact sheet, so the folder (Finder, GitHub) shows what a clip holds while every disk is unplugged: `columns × rows` frames (default 4 × 3, 1280 px wide, around 150–300 KB) spread evenly over the clip, each labelled with its timecode, under a line with the name, length, resolution and codec. ffmpeg jumps to each frame through the index (`-ss` before `-i`), so a 30-minute 4K file costs a dozen seeks, not a full read. The labels are drawn with sharp, not ffmpeg's `drawtext`, which Homebrew's ffmpeg lacks.

`add` writes it and puts `media` (`durationSeconds`, `width`, `height`, `codec`) into the pointer. Files ffmpeg cannot read as video are skipped, and a failed preview never fails `add`. A still image ffmpeg can read (PNG, JPEG, TIFF…) gets a single frame `stillWidth` wide (default 320 px). Nothing is ever scaled up. Settings live under `preview` in the config (`enabled`, `columns`, `rows`, `width`, `stillWidth`, `quality`).

ferrydock never touches `.gitignore`. Run `ferrydock hook install` once per clone: the pre-commit hook refuses a commit that would add a docked file or one matching `track`. A docked file that is on your SSD shows as untracked in `git status`, `git add` already copies its content into `.git` before the hook runs, and `git clean -fd` deletes it, so stage pointers by name or add your own `.gitignore` rule. A ferrydock block an older version wrote into `.gitignore` is left as it is and can be deleted.

## Commands

| Command                                      | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `init [--project <name>] [--min-copies <n>]` | Creates the config.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `remote add <name> <path>`                   | Local dock directory; writes the marker. Refuses a path whose disk is not mounted (never creates folders on the system disk under `/Volumes`).                                                                                                                                                                                                                                                                                                                                                                           |
| `remote add <name> --type rclone …`          | Dock directory on another machine (`ssh=<host> path=<dir>`) or on any rclone remote (`path=<remote>:<dir>`), see [rclone](#rclone); writes the marker. |
| `add [<path>…]`                              | Without paths: every file matching `track` that has no pointer yet. Copies to every connected primary remote and names the primary ones that were skipped; running it again with another one connected tops the copies up. Then streams each file to `<target>.ferrydock.tmp`, fsyncs, verifies size and fingerprint, renames, records the copy in the pointer. Adding again copies only to new remotes. Refuses a file git tracks, a file that changed since it was docked, and an existing different file on a remote. |
| `status [<path>…]`                           | Remotes and whether they are connected; per file: local / pointer only / changed, copies vs `minCopies`, which remotes are connected. Files matching `track` without a pointer are listed as not docked yet.                                                                                                                                                                                                                                                                                                             |
| `get [<path>…] [--from <remote>]`            | Restores missing files from the first connected remote with a good copy (a corrupted one is skipped), verified before rename, modification time kept. Never overwrites a changed local file.                                                                                                                                                                                                                                                                                                                             |
| `sync`                                       | Copies every docked file to every connected remote, primary or not, that lacks it: a disk that was unplugged during `add`, a new one or the office NAS. Takes no arguments. The bytes come from the local file when it matches its pointer, otherwise from a connected remote with a good copy, staged in the system temp directory one file at a time (the next remote is tried when a download fails). Each copy is verified, renamed and recorded in the pointer like in `add`; a copy the pointer records but the disk lost is copied again, a different file on a remote is never overwritten. |
| `global sync`                                | Runs `sync` in every repository on this machine that a ferrydock command ever ran in, from any directory: plug in two disks and they catch up on each other for all projects at once. The list is `~/.config/ferrydock/projects.json` (`$XDG_CONFIG_HOME` when set); every command adds its repository root the first time, linked worktrees excepted (the main checkout covers the same files). A repository with no connected remote or one that is gone is skipped; a failure in one never stops the others. Pointers change in each repository it copied for, to be committed there. |
| `drop <path>…`                               | Deletes the local file only when at least `minCopies` copies are verified now on connected remotes; what the pointer merely records is not enough.                                                                                                                                                                                                                                                                                                                                                                       |
| `check [--all]`                              | For the pre-commit hook and CI: fails when a commit would add a file git should not hold, a new file matching `track`, already docked (a pointer next to it) or over `maxGitFileSizeMb`. Needs no disk and no connector. `--all` checks every file in the index.                                                                                                                                                                                                                                                                                 |
| `hook install`                               | Writes `pre-commit` into the repository's hooks directory (shared by worktrees) that runs `ferrydock check`. Never overwrites a hook it did not write: with husky or lefthook add the line `ferrydock check` yourself. A machine without ferrydock warns and lets the commit through.                                                                                                                                                                                                                                    |

Disks are looked for in `/Volumes` (macOS) or `/media/<user>`, `/run/media/<user>`, `/media`, `/mnt` (Linux); `FERRYDOCK_VOLUME_ROOTS` (`:`-separated) overrides it.

## Connectors

A remote's `type` names its connector: `local` (a mounted disk, found by its marker) and `rclone` (another machine over ssh, S3, B2, Google Drive…) are built in. A connector is a zod schema of the remote's settings and a `connect` function, made with `defineConnector()` from `ferrydock/core`; the built-in ones are written the same way, each in its own folder of this repository (`libs/connector-<type>`). A connector only moves bytes: ferrydock itself writes to a temporary name, reads samples of the copy back to verify it, renames without overwriting and refuses paths that leave the dock directory.

### rclone

Needs [rclone](https://rclone.org/install/) on every machine that copies (`brew install rclone`); ferrydock runs it, it is not bundled.

```sh
# A disk in another machine: a host or an alias from ~/.ssh/config, no `rclone config` needed.
ferrydock remote add nuc --type rclone ssh=nuc path=/mnt/wd/ferrydock
# Any storage set up once with `rclone config` (here a remote named "b2" and the bucket "raw").
ferrydock remote add cloud --type rclone path=b2:raw/ferrydock
```

- **Credentials** stay in rclone's own config on each machine, where the remote must have the same name; `ferrydock.config.json` only holds the name and the folder. rclone connection strings (`:s3,access_key_id=…:`) are refused, because the config is committed. Over ssh the login must work without a password (a key or an agent).
- **Marker:** the dock directory gets the same `.ferrydock-remote.json` as a disk. While the disk in the other machine is not mounted the remote is not connected, so nothing lands in the empty mount point. One dock directory cannot be added twice, not even once as a mounted disk and once over the network: it is one copy.
- **Verification** reads the samples back, about 12 MB per file. After an upload rclone also compares a full checksum where the storage has one (over ssh the other machine computes it).
- **One ssh connection** is shared by all steps and closes itself a minute after the last use (its socket is `~/.ssh/ferrydock-…`). OpenSSH on Windows cannot do that, so there every step connects again.
- **An interrupted transfer starts the file again**; finished files are kept.
- The final rename is done by the storage. S3 has no rename, so it copies the object inside the bucket and deletes the first one, without sending the data again.

### Your own connector

```ts
// connectors/s3Connector.ts
import { defineConnector } from 'ferrydock/core';
import { z } from 'zod';

export const s3Connector = defineConnector({
  schema: z.object({ type: z.literal('s3'), bucket: z.string(), prefix: z.string() }),
  connect: async ({ params }) => {
    // Return { status: 'unavailable', reason } when it cannot be reached, otherwise a connection with
    // location, stat, readRanges, upload, download, rename and remove.
  },
});
```

List the module in the config, `"connectors": ["./connectors/s3Connector.ts"]` (a path from the repository root or a package name; TypeScript runs as is), and add a remote with `ferrydock remote add archive --type s3 bucket=raw prefix=film`. A connector with the type of a built-in one replaces it.

## Not yet

- Previews of Blackmagic RAW (`.braw`) and R3D: ffmpeg cannot decode them.
- Continuing an interrupted transfer over the network.
- Moving a docked file inside the repository (`mv` with its pointer works; the copies keep their old path).

## Development

A pnpm workspace: `libs/ferrydock` is the published package (CLI, commands, pointers, previews), `libs/core` is shipped inside it as `ferrydock/core`, and every built-in connector is a private package in `libs/connector-<type>`, bundled into `ferrydock` by tsup. `pnpm install`, `pnpm test`, `pnpm tsc`, `pnpm lint`, `pnpm build`. Node 20+.
