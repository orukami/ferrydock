import { joinRclonePath } from './joinRclonePath';
import { runRclone } from './runRclone';
import { statRclonePath } from './statRclonePath';
import { RcloneTarget } from '../types/RcloneTarget';
import type { Connection } from 'ferrydock/core';

export type CreateRcloneConnectionArgs = {
  target: RcloneTarget;
};

// The connection to a dock directory rclone reaches: one rclone run per call. `--ignore-times` copies even
// when a file of the same size and time is there, left by an interrupted run. `--inplace` writes straight
// to the temporary name ferrydock gave, so an interrupted copy leaves nothing under a third name.
// Annotated, so each method is checked against what ferrydock calls.
export const createRcloneConnection = ({ target }: CreateRcloneConnectionArgs): Connection => {
  const { base, options, location } = target;

  return {
    location,
    stat: async ({ path }) => {
      const fileStat = await statRclonePath({ target, fullPath: joinRclonePath({ base, path }) });

      return fileStat && !fileStat.isDirectory ? { size: fileStat.size } : null;
    },
    readRanges: async ({ path, ranges }) => {
      return Promise.all(
        ranges.map(({ offset, length }) =>
          length === 0 ? Buffer.alloc(0) : runRclone({ args: ['cat', '--offset', String(offset), '--count', String(length), ...options, joinRclonePath({ base, path })] }),
        ),
      );
    },
    upload: async ({ localPath, path }) => {
      await runRclone({ args: ['copyto', '--ignore-times', '--inplace', ...options, localPath, joinRclonePath({ base, path })] });
    },
    download: async ({ path, localPath }) => {
      await runRclone({ args: ['copyto', '--ignore-times', '--inplace', ...options, joinRclonePath({ base, path }), localPath] });
    },
    rename: async ({ from, to }) => {
      if (await statRclonePath({ target, fullPath: joinRclonePath({ base, path: to }) }).then((targetStat) => targetStat && !targetStat.isDirectory)) {
        throw new Error(`${joinRclonePath({ base: location, path: to })} already exists; not overwriting it.`);
      }

      await runRclone({ args: ['moveto', ...options, joinRclonePath({ base, path: from }), joinRclonePath({ base, path: to })] });
    },
    remove: async ({ path }) => {
      await runRclone({ args: ['deletefile', ...options, joinRclonePath({ base, path })] });
    },
  };
};
