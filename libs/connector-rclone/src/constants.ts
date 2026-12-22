import { Duration } from 'luxon';

export const constants = {
  // `<remote>:<dir>` with a remote from `rclone config`. Connection strings (`:s3,access_key_id=…:` or
  // `nas,pass=…:`) are refused: the config is committed, and they are where keys would end up.
  REMOTE_PATH_PATTERN: /^[\p{L}\p{N}_.+@][\p{L}\p{N}_.+@ -]*:/u,
  // A host or alias from ~/.ssh/config, optionally `user@host`. It becomes an argument of ssh, so it must
  // not start with a dash or hold a space.
  SSH_HOST_PATTERN: /^[A-Za-z0-9_][A-Za-z0-9_.@-]*$/,
  // The system ssh, so aliases, keys and known hosts of ~/.ssh/config work; rclone's own client does not
  // read that file. BatchMode: fail instead of waiting for a password nobody can type.
  // ServerAliveInterval: a connection that died is given up after about 45 s, not waited for forever.
  SSH_COMMAND: 'ssh -o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=15',
  // Every rclone run starts its own ssh. These let them share one connection, which closes itself a minute
  // after the last use. The socket is in ~/.ssh because the path has to be short (104 bytes on macOS, less
  // than its temp folder leaves) and private.
  SSH_SHARING_OPTIONS: '-o ControlMaster=auto -o ControlPath=~/.ssh/ferrydock-%C -o ControlPersist=60',
  // Printed on every run without `rclone config`, which ssh remotes do not need: never why a run failed.
  NO_CONFIG_NOTICE_PATTERN: /Config file ".*" not found - using defaults$/,
  // rclone's exit codes for a directory and a file that do not exist.
  NOT_FOUND_EXIT_CODES: [3, 4],
  // How long asking whether a remote is reachable may take; copies have no limit.
  CONNECT_TIMEOUT: Duration.fromObject({ seconds: 30 }),
  MAX_OUTPUT_BYTES: 64 * 1024 * 1024,
};
