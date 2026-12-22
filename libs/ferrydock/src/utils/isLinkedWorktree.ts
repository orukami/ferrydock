import { execFileSync } from 'node:child_process';

export type IsLinkedWorktreeArgs = {
  rootDir: string;
};

// A worktree added with `git worktree add` (its `.git` is a file pointing into the main checkout's).
// False for the main checkout and outside a git repository.
export const isLinkedWorktree = ({ rootDir }: IsLinkedWorktreeArgs) => {
  try {
    const [gitDir, commonDir] = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-dir', '--git-common-dir'], { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .trim()
      .split('\n');

    return gitDir !== commonDir;
  } catch {
    return false;
  }
};
