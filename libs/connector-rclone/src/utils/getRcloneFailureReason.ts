import { constants } from '../constants';

export type GetRcloneFailureReasonArgs = {
  stderr: string;
  exitCode: number | null;
  // Set when something ended rclone before it finished.
  signal?: NodeJS.Signals | null;
};

// Why a run of rclone failed, in one line. The last line of its output says so, unless rclone was ended
// from outside: then whatever it printed before is not the reason.
export const getRcloneFailureReason = ({ stderr, exitCode, signal }: GetRcloneFailureReasonArgs) => {
  if (signal) {
    return `ended by ${signal} before it finished`;
  }

  const lastLine = stderr
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !constants.NO_CONFIG_NOTICE_PATTERN.test(line))
    .at(-1);

  // Its `2026/12/22 12:08:21 NOTICE: ` is noise here.
  return lastLine?.replace(/^\S+ \S+ \w+\s*: /, '') ?? `failed with exit code ${exitCode ?? 'unknown'}`;
};
