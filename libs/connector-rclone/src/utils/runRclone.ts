import { execFile } from 'node:child_process';
import { constants } from '../constants';
import { getRcloneFailureReason } from './getRcloneFailureReason';
import { RcloneError } from './RcloneError';
import type { Duration } from 'luxon';

export type RunRcloneArgs = {
  args: string[];
  // Written to stdin, for `rcat`.
  input?: string;
  timeout?: Duration;
};

// Runs rclone with an argument array (never through a shell, file names can hold anything) and returns
// stdout as bytes. It never asks for the password of an encrypted rclone config, because nobody may be
// there to type it; RCLONE_CONFIG_PASS works.
export const runRclone = ({ args, input = '', timeout }: RunRcloneArgs) => {
  return new Promise<Buffer>((resolvePromise, rejectPromise) => {
    const child = execFile(
      'rclone',
      [...args, '--ask-password=false'],
      { encoding: 'buffer', maxBuffer: constants.MAX_OUTPUT_BYTES, timeout: timeout?.as('milliseconds') },
      (error, stdout, stderr) => {
        if (!error) {
          resolvePromise(stdout);

          return;
        }

        if (error.code === 'ENOENT') {
          rejectPromise(new Error('rclone not found; install it (brew install rclone, or https://rclone.org/install/).'));

          return;
        }

        if (timeout && error.killed) {
          rejectPromise(new Error(`no answer within ${timeout.as('seconds')} s`));

          return;
        }

        const exitCode = typeof error.code === 'number' ? error.code : null;

        rejectPromise(new RcloneError({ message: `rclone: ${getRcloneFailureReason({ stderr: stderr.toString('utf8'), exitCode, signal: error.signal })}`, exitCode }));
      },
    );

    // rclone may exit before it reads its input; that failure is reported by the callback above.
    child.stdin?.on('error', () => undefined);
    child.stdin?.end(input);
  });
};
