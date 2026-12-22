import { constants } from '../constants';
import { RcloneRemote } from '../types/RcloneRemote';
import { RcloneTarget } from '../types/RcloneTarget';

export type GetRcloneTargetArgs = {
  remote: Pick<RcloneRemote, 'path' | 'ssh'>;
  platform: NodeJS.Platform;
};

// Annotated, so both ways to reach a dock directory give the same shape.
export const getRcloneTarget = ({ remote, platform }: GetRcloneTargetArgs): RcloneTarget => {
  if (!remote.ssh) {
    return { base: remote.path, options: [], location: remote.path };
  }

  // OpenSSH on Windows cannot share a connection and fails when asked to.
  const sshCommand = platform === 'win32' ? constants.SSH_COMMAND : `${constants.SSH_COMMAND} ${constants.SSH_SHARING_OPTIONS}`;

  return {
    base: `:sftp:${remote.path}`,
    // `none` only silences rclone's notice that it does not check host keys: ssh itself does.
    options: ['--sftp-ssh', `${sshCommand} ${remote.ssh}`, '--sftp-known-hosts-file', 'none'],
    location: `${remote.ssh}:${remote.path}`,
  };
};
