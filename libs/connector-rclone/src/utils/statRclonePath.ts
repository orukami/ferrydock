import { constants } from '../constants';
import { RcloneError } from './RcloneError';
import { runRclone } from './runRclone';
import { rcloneStatSchema } from '../schemas/rcloneStatSchema';
import { RcloneTarget } from '../types/RcloneTarget';
import type { Duration } from 'luxon';

export type StatRclonePathArgs = {
  target: Pick<RcloneTarget, 'options'>;
  // The full rclone path, `b2:raw/film/a.mov`.
  fullPath: string;
  timeout?: Duration;
};

// The size of a file and whether it is a directory, or null when nothing is there. Storage without real
// directories (S3) answers "a directory" for any name it does not know.
export const statRclonePath = async ({ target, fullPath, timeout }: StatRclonePathArgs) => {
  try {
    const stdout = await runRclone({ args: ['lsjson', '--stat', '--no-modtime', '--no-mimetype', ...target.options, fullPath], timeout });
    const { Size, IsDir } = rcloneStatSchema.parse(JSON.parse(stdout.toString('utf8')));

    return { size: Size, isDirectory: IsDir };
  } catch (error) {
    if (error instanceof RcloneError && error.exitCode !== null && constants.NOT_FOUND_EXIT_CODES.includes(error.exitCode)) {
      return null;
    }

    throw error;
  }
};
