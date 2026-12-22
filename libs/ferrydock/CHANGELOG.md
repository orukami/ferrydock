# ferrydock

## 0.7.0

### Minor Changes

- d150173: Add `ferrydock global sync`: runs `sync` in every repository on this machine that a ferrydock command ran in, from any directory, so connected disks catch up on each other for all projects at once.
- 8314c60: Add the built-in `rclone` connector: dock files on another machine over ssh (`remote add nuc --type rclone ssh=nuc path=/mnt/wd/ferrydock`) or on any rclone remote such as S3, B2 or Google Drive (`path=b2:raw/ferrydock`). The same dock directory can no longer be added under two connector types.

## 0.6.0

### Minor Changes

- 68c2257: `init` and `add` no longer write to `.gitignore`. `ferrydock check` now also refuses a docked file that `track` does not cover, so the pre-commit hook (`ferrydock hook install`) keeps docked files out of commits. An existing ferrydock block in `.gitignore` is left as it is and can be deleted.

## 0.5.0

### Minor Changes

- c3f4dd9: Add `ferrydock sync`: copies every docked file to every connected remote that lacks it, from the local file or another connected remote, so the file does not have to be on this machine.
