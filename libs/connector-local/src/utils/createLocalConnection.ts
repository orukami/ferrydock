import { readFileRanges, resolveInsideDir, type Connection } from 'ferrydock/core';
import { existsSync } from 'node:fs';
import { rename, stat, unlink } from 'node:fs/promises';
import { copyLocalFile } from './copyLocalFile';

export type CreateLocalConnectionArgs = {
  dir: string;
};

// The connection to a dock directory on a mounted disk: plain file system calls, every path resolved
// inside `dir`. Annotated, so each method is checked against what ferrydock calls.
export const createLocalConnection = ({ dir }: CreateLocalConnectionArgs): Connection => {
  return {
    location: dir,
    stat: async ({ path }) => {
      const fullPath = resolveInsideDir({ dir, relativePath: path });

      return existsSync(fullPath) ? { size: (await stat(fullPath)).size } : null;
    },
    readRanges: async ({ path, ranges }) => {
      return readFileRanges({ path: resolveInsideDir({ dir, relativePath: path }), ranges });
    },
    upload: async ({ localPath, path }) => {
      await copyLocalFile({ sourcePath: localPath, targetPath: resolveInsideDir({ dir, relativePath: path }) });
    },
    download: async ({ path, localPath }) => {
      await copyLocalFile({ sourcePath: resolveInsideDir({ dir, relativePath: path }), targetPath: localPath });
    },
    rename: async ({ from, to }) => {
      const targetPath = resolveInsideDir({ dir, relativePath: to });

      // A check rather than a hard link with `link()`: exFAT, the usual format of a disk shared by a Mac
      // and a Linux box, has no hard links.
      if (existsSync(targetPath)) {
        throw new Error(`${targetPath} already exists; not overwriting it.`);
      }

      await rename(resolveInsideDir({ dir, relativePath: from }), targetPath);
    },
    remove: async ({ path }) => {
      await unlink(resolveInsideDir({ dir, relativePath: path }));
    },
  };
};
