import { execFile } from 'node:child_process';
import { MissingToolError } from './MissingToolError';

export type RunToolArgs = {
  command: string;
  args: string[];
};

// Runs ffmpeg or ffprobe with an argument array (never through a shell, file names can hold anything) and
// returns stdout as bytes. A missing binary is reported as such, because the fix is to install it.
export const runTool = ({ command, args }: RunToolArgs) => {
  return new Promise<Buffer>((resolvePromise, rejectPromise) => {
    execFile(command, args, { encoding: 'buffer', maxBuffer: 256 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error && 'code' in error && error.code === 'ENOENT') {
        rejectPromise(new MissingToolError({ command }));

        return;
      }

      if (error) {
        rejectPromise(new Error(`${command} failed: ${stderr.toString('utf8').trim().split('\n').slice(-3).join(' ') || error.message}`));

        return;
      }

      resolvePromise(stdout);
    });
  });
};
