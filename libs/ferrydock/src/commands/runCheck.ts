import { readJsonFile } from 'ferrydock/core';
import { basename, join } from 'node:path';
import { constants } from '../constants';
import { configSchema } from '../schemas/configSchema';
import { CheckViolation } from '../types/CheckViolation';
import { createTrackMatcher } from '../utils/createTrackMatcher';
import { getIndexedFileSizes } from '../utils/getIndexedFileSizes';
import { isDockableName } from '../utils/isDockableName';
import { listIndexedFiles } from '../utils/listIndexedFiles';

export type RunCheckArgs = {
  rootDir: string;
  // Check every file in the index (CI) instead of the files staged as new (the pre-commit hook).
  all?: boolean;
};

// The files a commit would add to git that should go through ferrydock: new ones matching `track`, and
// ones over `maxGitFileSizeMb`. Only the config file is read: no connector is loaded, so the hook stays
// fast and works with every disk unplugged.
export const runCheck = ({ rootDir, all = false }: RunCheckArgs) => {
  const config = readJsonFile({ path: join(rootDir, constants.CONFIG_NAME), schema: configSchema });

  if (config.track.length === 0 && config.maxGitFileSizeMb === undefined) {
    return [];
  }

  const isTracked = createTrackMatcher({ track: config.track });
  const paths = listIndexedFiles({ rootDir, all }).filter((path) => isDockableName({ name: basename(path) }));
  const sizes = getIndexedFileSizes({ rootDir, paths });
  const limitBytes = config.maxGitFileSizeMb === undefined ? Infinity : config.maxGitFileSizeMb * constants.BYTES_PER_MEGABYTE;

  return paths.sort().flatMap((path): CheckViolation[] => {
    const size = sizes.get(path) ?? 0;

    if (isTracked(path)) {
      return [{ path, reason: 'track', size }];
    }

    return size > limitBytes ? [{ path, reason: 'size', size }] : [];
  });
};
