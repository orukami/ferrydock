import { execFileSync } from 'node:child_process';

export type ListIndexedFilesArgs = {
  rootDir: string;
  // Every file in the index instead of only the ones staged as new.
  all: boolean;
};

// The paths (relative to `rootDir`) a commit would newly add to git: the files staged as new. A file git
// already has is its owner's business, and `status` lists it. With `all`, every file in the index.
export const listIndexedFiles = ({ rootDir, all }: ListIndexedFilesArgs) => {
  const output = execFileSync('git', all ? ['ls-files', '-z'] : ['diff', '--cached', '--relative', '--name-only', '--diff-filter=A', '-z'], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });

  return output.split('\0').filter(Boolean);
};
