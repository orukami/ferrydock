import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { constants } from '../constants';
import { createTrackMatcher } from './createTrackMatcher';
import { isLfsPointer } from './isLfsPointer';
import { listFiles } from './listFiles';
import { listGitTrackedFiles } from './listGitTrackedFiles';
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
// for `add` to take, `trackedByGit` for the ones `add` refuses until they leave git (Git LFS included), and
// `lfsPointers` for Git LFS pointers whose file was never pulled.
export const listUndockedFiles = ({ rootDir, track, paths }: ListUndockedFilesArgs) => {
  const isTracked = createTrackMatcher({ track });
  const gitFiles = track.length > 0 ? listGitTrackedFiles({ rootDir }) : new Set<string>();
  const matching =
    track.length > 0
      ? listFiles({ rootDir, paths: paths.length > 0 ? paths.filter((path) => existsSync(resolve(rootDir, path))) : ['.'] }).flatMap((filePath): UndockedFile[] => {
          const repoPath = toRepoPath({ rootDir, path: filePath });

          return isTracked(repoPath) && !existsSync(`${filePath}${constants.POINTER_SUFFIX}`) ? [{ path: repoPath, size: statSync(filePath).size }] : [];
        })
      : [];
  const notInGit = matching.filter((file) => !gitFiles.has(file.path));

  return {
    undocked: notInGit.filter((file) => !isLfsPointer({ path: resolve(rootDir, file.path) })),
    trackedByGit: matching.filter((file) => gitFiles.has(file.path)),
    lfsPointers: notInGit.filter((file) => isLfsPointer({ path: resolve(rootDir, file.path) })),
  };
};
