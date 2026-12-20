import type { ByteRange } from './ByteRange';

// A reachable remote. Every `path` is relative to the remote's dock directory and already checked by
// ferrydock not to climb out of it; a connector resolves it against its own root. ferrydock does the
// safety around these calls itself (temporary names, verification, never overwriting), so a connector only
// has to move bytes.
export type Connection = {
  // Where the dock directory is, for messages: `/Volumes/WD_4TB/ferrydock`, `nas:/volume1/ferrydock`.
  location: string;
  // The file's size, or null when there is no file at `path`.
  stat(args: { path: string }): Promise<{ size: number } | null>;
  // The bytes of each range, in order; a range past the end returns what is there.
  readRanges(args: { path: string; ranges: ByteRange[] }): Promise<Buffer[]>;
  // Writes the local file to `path` (a temporary name), creating directories, flushed to the device,
  // keeping the local modification time where the remote can.
  upload(args: { localPath: string; path: string }): Promise<void>;
  // Writes the file at `path` to `localPath` (a temporary name), keeping the modification time.
  download(args: { path: string; localPath: string }): Promise<void>;
  // Renames `from` to `to`, failing when `to` exists. ferrydock never overwrites a file on a remote.
  rename(args: { from: string; to: string }): Promise<void>;
  // Removes a file. ferrydock calls it only for its own temporary files after a failed copy.
  remove(args: { path: string }): Promise<void>;
};
