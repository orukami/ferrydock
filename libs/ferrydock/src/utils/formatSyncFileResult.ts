import { match } from 'ts-pattern';
import { SyncFileResult } from '../types/SyncFileResult';

export type FormatSyncFileResultArgs = {
  result: SyncFileResult;
};

// One line per file, the same in `sync` and `global sync`.
export const formatSyncFileResult = ({ result }: FormatSyncFileResultArgs) => {
  return match(result)
    .with({ status: 'synced' }, (synced) => `✓ ${synced.path}  copied to ${synced.copiedTo.join(', ')} from ${synced.from}${synced.alreadyOn.length > 0 ? `  already on ${synced.alreadyOn.join(', ')}` : ''}`)
    .with({ status: 'upToDate' }, (upToDate) => `· ${upToDate.path}  already on ${upToDate.alreadyOn.join(', ')}`)
    .with({ status: 'failed' }, (failed) => `✗ ${failed.path}: ${failed.copiedTo.length > 0 ? `copied to ${failed.copiedTo.join(', ')}, then ` : ''}${failed.error}`)
    .exhaustive();
};
