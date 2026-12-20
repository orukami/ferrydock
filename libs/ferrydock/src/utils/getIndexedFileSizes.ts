import { execFileSync } from 'node:child_process';

export type GetIndexedFileSizesArgs = {
  rootDir: string;
  // Paths relative to `rootDir`.
  paths: string[];
};

// The size in bytes of each path's staged content (the blob in the index, which for a Git LFS file is its
// small pointer), in two git calls however many paths there are.
export const getIndexedFileSizes = ({ rootDir, paths }: GetIndexedFileSizesArgs) => {
  const wanted = new Set(paths);
  const entries = execFileSync('git', ['ls-files', '--stage', '-z'], { cwd: rootDir, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
    .split('\0')
    .flatMap((entry) => {
      const [info, path] = entry.split('\t');
      const [mode, objectId] = info.split(' ');

      // 160000 is a submodule: a commit of another repository, not a file.
      return path !== undefined && wanted.has(path) && mode !== '160000' ? [{ path, objectId }] : [];
    });
  const sizes = new Map<string, number>();

  if (entries.length === 0) {
    return sizes;
  }

  const lines = execFileSync('git', ['cat-file', '--batch-check=%(objectsize)'], {
    cwd: rootDir,
    encoding: 'utf8',
    input: `${entries.map((entry) => entry.objectId).join('\n')}\n`,
    maxBuffer: 256 * 1024 * 1024,
  })
    .trim()
    .split('\n');

  entries.forEach((entry, index) => sizes.set(entry.path, Number(lines[index]) || 0));

  return sizes;
};
