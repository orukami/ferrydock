import { constants } from '../constants';
import { RcloneRemote } from '../types/RcloneRemote';

export type GetRclonePathProblemArgs = Pick<RcloneRemote, 'path' | 'ssh'>;

// Why `path` cannot be a dock directory, or null when it can.
export const getRclonePathProblem = ({ path, ssh }: GetRclonePathProblemArgs): string | null => {
  if (ssh) {
    return path.startsWith('/') ? null : 'With ssh, give an absolute path on that host, e.g. path=/mnt/wd/ferrydock.';
  }

  return constants.REMOTE_PATH_PATTERN.test(path)
    ? null
    : 'Give <remote>:<dir> with a remote from `rclone config`, e.g. path=b2:raw/ferrydock. Connection strings with options are not accepted: this file is committed.';
};
