import { relative, resolve, sep } from 'node:path';

export type ToRepoPathArgs = {
  rootDir: string;
  path: string;
};

// A path relative to the repository root with `/` separators, as it is written into pointers and
// .gitignore. A path outside the repository is an error: ferrydock only docks files the repository owns.
export const toRepoPath = ({ rootDir, path }: ToRepoPathArgs) => {
  const repoPath = relative(rootDir, resolve(rootDir, path));

  if (repoPath === '..' || repoPath.startsWith(`..${sep}`) || resolve(rootDir, repoPath) !== resolve(rootDir, path)) {
    throw new Error(`${path} is outside the repository ${rootDir}.`);
  }

  return repoPath.split(sep).join('/');
};
