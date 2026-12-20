import { execFileSync } from 'node:child_process';
import { basename, dirname } from 'node:path';

export type GetRepositoryNameArgs = {
  rootDir: string;
};

// The repository's own name, the same in every worktree of it: from the `origin` remote
// (`git@github.com:orukami/film.git` → `film`), else the folder holding the shared `.git`, else the folder
// itself. A worktree's folder is usually named after its branch, which would scatter one project into
// several folders on the disks.
export const getRepositoryName = ({ rootDir }: GetRepositoryNameArgs) => {
  try {
    const url = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

    return basename(
      url
        .replace(/\/+$/, '')
        .replace(/\.git$/, '')
        .replace(/^.*:/, '/'),
    );
  } catch {
    // No origin; try the shared .git below.
  }

  try {
    const commonDir = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

    return basename(commonDir) === '.git' ? basename(dirname(commonDir)) : basename(rootDir);
  } catch {
    return basename(rootDir);
  }
};
