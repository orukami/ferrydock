import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { constants } from '../constants';
import { createTrackMatcher } from './createTrackMatcher';
import { isLfsPointer } from './isLfsPointer';
import { listFiles } from './listFiles';
import { toRepoPath } from './toRepoPath';
import { UndockedFile } from '../types/UndockedFile';

export type ListUndockedFilesArgs = {
  rootDir: string;
  // The `track` globs from the config.
  track: string[];
  // Files or directories to look in; empty means the whole repository. Paths that do not exist (a docked
  // file that was dropped) are skipped.
  paths: string[];
};

// The files `track` asks for that have no pointer yet, sorted by their path in the repository: `undocked`
// for `add` to take, and `lfsPointers` for Git LFS pointers whose file was never pulled.
export const listUndockedFiles = ({ rootDir, track, paths }: ListUndockedFilesArgs) => {
  if (track.length === 0) {
    return { undocked: [], lfsPointers: [] };
  }

  const isTracked = createTrackMatcher({ track });
  const matching = listFiles({ rootDir, paths: paths.length > 0 ? paths.filter((path) => existsSync(resolve(rootDir, path))) : ['.'] }).flatMap((filePath): UndockedFile[] => {
    const repoPath = toRepoPath({ rootDir, path: filePath });

    return isTracked(repoPath) && !existsSync(`${filePath}${constants.POINTER_SUFFIX}`) ? [{ path: repoPath, size: statSync(filePath).size }] : [];
  });

  return {
    undocked: matching.filter((file) => !isLfsPointer({ path: resolve(rootDir, file.path) })),
    lfsPointers: matching.filter((file) => isLfsPointer({ path: resolve(rootDir, file.path) })),
  };
};
