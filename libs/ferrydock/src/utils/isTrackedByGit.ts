import { execFileSync } from 'node:child_process';

export type IsTrackedByGitArgs = {
  rootDir: string;
  repoPath: string;
};

// A file git already tracks would stay in history even after it is docked; `add` refuses it so the
// repository does not silently keep 50 GB. False outside a git repository.
export const isTrackedByGit = ({ rootDir, repoPath }: IsTrackedByGitArgs) => {
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', '--', repoPath], { cwd: rootDir, stdio: 'ignore' });

    return true;
  } catch {
    return false;
  }
};
