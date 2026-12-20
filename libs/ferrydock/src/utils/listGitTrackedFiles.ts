import { execFileSync } from 'node:child_process';

export type ListGitTrackedFilesArgs = {
  rootDir: string;
};

// Every file git tracks under the repository root, as paths relative to it, in one `git ls-files` call
// instead of one per file. Empty outside a git repository.
export const listGitTrackedFiles = ({ rootDir }: ListGitTrackedFilesArgs) => {
  try {
    return new Set(
      execFileSync('git', ['ls-files', '-z'], { cwd: rootDir, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] })
        .split('\0')
        .filter(Boolean),
    );
  } catch {
    return new Set<string>();
  }
};
