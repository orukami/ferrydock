export type SyncFileResult =
  // `from` is the remote the bytes came from, or `local` for the file in the working copy.
  | { path: string; status: 'synced'; from: string; copiedTo: string[]; alreadyOn: string[] }
  | { path: string; status: 'upToDate'; alreadyOn: string[] }
  | { path: string; status: 'failed'; copiedTo: string[]; error: string };
