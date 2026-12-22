import { SyncFileResult } from './SyncFileResult';

export type GlobalSyncProjectResult =
  // `project` is the folder name from the repository's config.
  | { rootDir: string; status: 'synced'; project: string; files: SyncFileResult[] }
  // None of the repository's remotes is connected; nothing to do until one is.
  | { rootDir: string; status: 'skipped'; project: string; reason: string }
  // The repository was moved or deleted, or its config removed.
  | { rootDir: string; status: 'missing' }
  | { rootDir: string; status: 'failed'; error: string };
