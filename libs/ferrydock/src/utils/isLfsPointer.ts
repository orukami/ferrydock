import { closeSync, openSync, readSync, statSync } from 'node:fs';
import { constants } from '../constants';

export type IsLfsPointerArgs = {
  path: string;
};

// Whether the file is a Git LFS pointer (left behind by `git rm --cached` without `git lfs pull`) rather
// than the file it stands for. Only its first bytes are read.
export const isLfsPointer = ({ path }: IsLfsPointerArgs) => {
  if (statSync(path).size > constants.LFS_POINTER_MAX_BYTES) {
    return false;
  }

  const buffer = Buffer.alloc(constants.LFS_POINTER_PREFIX.length);
  const fd = openSync(path, 'r');

  try {
    readSync(fd, buffer, 0, buffer.length, 0);
  } finally {
    closeSync(fd);
  }

  return buffer.toString('utf8') === constants.LFS_POINTER_PREFIX;
};
