---
'ferrydock': minor
---

Add the built-in `rclone` connector: dock files on another machine over ssh (`remote add nuc --type rclone ssh=nuc path=/mnt/wd/ferrydock`) or on any rclone remote such as S3, B2 or Google Drive (`path=b2:raw/ferrydock`). The same dock directory can no longer be added under two connector types.
