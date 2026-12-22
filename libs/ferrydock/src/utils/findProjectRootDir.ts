import { findRootDir } from './findRootDir';
import { isLinkedWorktree } from './isLinkedWorktree';
import { registerProject } from './registerProject';

export type FindProjectRootDirArgs = {
  cwd: string;
  projectsPath: string;
};

// Finds the repository root and registers it for `global sync`, so every repository a command ever ran in
// is on the list without a separate step. A linked worktree is left out: it comes and goes with its branch,
// and syncing the main checkout covers the same files. A projects file that cannot be written never stops
// the command.
export const findProjectRootDir = ({ cwd, projectsPath }: FindProjectRootDirArgs) => {
  const rootDir = findRootDir({ cwd });

  if (isLinkedWorktree({ rootDir })) {
    return rootDir;
  }

  try {
    registerProject({ projectsPath, rootDir });
  } catch {
    // The command itself does not need the list; `global sync` reports a broken file when it reads it.
  }

  return rootDir;
};
