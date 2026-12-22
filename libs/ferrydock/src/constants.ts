export const constants = {
  // Lives in the repository root and marks it: every command looks for it from the current directory up.
  CONFIG_NAME: 'ferrydock.config.json',
  CONFIG_VERSION: 1 as const,
  // Every file ferrydock writes next to a docked file is `<file name with its extension>.ferrydock.<type>.<ext>`,
  // so they sort next to it, say who made them and match one glob (`*.ferrydock.*`).
  // The pointer is the part that goes into git in the file's place.
  POINTER_SUFFIX: '.ferrydock.pointer.json',
  POINTER_VERSION: 1 as const,
  // A copy is written under this suffix and renamed only after it is verified, so an unplugged cable
  // never leaves a half-written file under the real name.
  TEMPORARY_SUFFIX: '.ferrydock.tmp',
  DEFAULT_MIN_COPIES: 2,
  // Every repository a ferrydock command ran in, so `global sync` can go through them from anywhere:
  // <config home>/ferrydock/projects.json, on this machine only (paths differ between machines).
  GLOBAL_DIR_NAME: 'ferrydock',
  PROJECTS_FILE_NAME: 'projects.json',
  PROJECTS_VERSION: 1 as const,
  // `sync` stages a file that is not in the working copy in a fresh directory under the system temp dir.
  SYNC_STAGING_PREFIX: 'ferrydock-sync-',
  // A contact sheet committed next to the pointer, so the folder shows what a clip holds while every disk
  // is unplugged.
  PREVIEW_SUFFIX: '.ferrydock.preview.jpg',
  // Height of the bar above the tiles with the file name, duration, resolution and codec, in pixels.
  PREVIEW_HEADER_HEIGHT_PX: 40,
  PREVIEW_BACKGROUND: '#111111',
  // Never docked: system clutter, dependencies and version control.
  IGNORED_NAMES: new Set(['.DS_Store', '.git', 'node_modules', '.Spotlight-V100', '.Trashes', '.fseventsd']),
  // A Git LFS pointer is a small text file in place of the real one; ferrydock never docks it as the file.
  LFS_POINTER_MAX_BYTES: 1024,
  LFS_POINTER_PREFIX: 'version https://git-lfs.github.com/spec/',
  // Paths `status` shows of a list of skipped files before `--verbose` shows them all.
  STATUS_SKIPPED_PREVIEW_COUNT: 3,
  // The pre-commit hook `hook install` writes; everything between the markers is ferrydock's.
  HOOK_NAME: 'pre-commit',
  HOOK_MARKER_START: '# >>> ferrydock pre-commit (managed by `ferrydock hook install`)',
  HOOK_MARKER_END: '# <<< ferrydock',
  // Why `check` refuses a file, as the terminal says it.
  CHECK_REASON_LABELS: { track: 'matches "track"', docked: 'already docked', size: 'over "maxGitFileSizeMb"' },
  BYTES_PER_MEGABYTE: 1024 * 1024,
  // A remote or project name ends up in paths on disks and in rsync arguments.
  NAME_PATTERN: /^[A-Za-z0-9][A-Za-z0-9._-]*$/,
};
