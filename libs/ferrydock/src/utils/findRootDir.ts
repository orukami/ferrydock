import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { constants } from '../constants';

export type FindRootDirArgs = {
  cwd: string;
};

// The repository root is the nearest directory up from `cwd` with a ferrydock config, so every command
// works from any subdirectory, in git or not.
export const findRootDir = ({ cwd }: FindRootDirArgs) => {
  let dir = cwd;

  while (!existsSync(join(dir, constants.CONFIG_NAME))) {
    const parent = dirname(dir);

    if (parent === dir) {
      throw new Error(`No ${constants.CONFIG_NAME} in ${cwd} or above. Run \`ferrydock init\` in the repository root first.`);
    }

    dir = parent;
  }

  return dir;
};
