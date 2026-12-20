import { getErrorMessage } from 'ferrydock/core';
import { existsSync } from 'node:fs';
import { GetFileResult } from '../types/GetFileResult';
import { Log } from '../types/Log';
import { ResolvedRemote } from '../types/ResolvedRemote';
import { checkRemotePath } from '../utils/checkRemotePath';
import { downloadVerified } from '../utils/downloadVerified';
import { getDataPath } from '../utils/getDataPath';
import { listPointers } from '../utils/listPointers';
import { loadConfig } from '../utils/loadConfig';
import { matchesPointer } from '../utils/matchesPointer';
import { readPointer } from '../utils/readPointer';
import { resolveRemote } from '../utils/resolveRemote';
import { toRepoPath } from '../utils/toRepoPath';

export type RunGetArgs = {
  rootDir: string;
  // Files or directories; empty means the whole repository.
  paths: string[];
  // Take copies only from this remote.
  from?: string;
  volumeRoots: string[];
  log?: Log;
};

// Brings docked files back into the working copy from the first connected remote that has a good copy,
// verified against the pointer before it gets its real name. A file already there is left alone; one that
// differs from its pointer is never overwritten.
export const runGet = async ({ rootDir, paths, from, volumeRoots, log = () => undefined }: RunGetArgs) => {
  const loaded = await loadConfig({ rootDir });
  const resolvedRemotes = new Map<string, ResolvedRemote>();
  const results: GetFileResult[] = [];

  for (const pointerPath of listPointers({ rootDir, paths })) {
    const dataPath = getDataPath({ pointerPath });
    const repoPath = toRepoPath({ rootDir, path: dataPath });

    try {
      const pointer = readPointer({ pointerPath });

      if (existsSync(dataPath)) {
        if (!(await matchesPointer({ path: dataPath, expected: pointer }))) {
          throw new Error('the local file differs from its pointer; not overwriting it.');
        }

        results.push({ path: repoPath, status: 'present' });

        continue;
      }

      const names = Object.keys(pointer.locations)
        .sort()
        .filter((name) => !from || name === from);
      const problems: string[] = [];
      let restoredFrom: string | null = null;

      for (const name of names) {
        const remote = resolvedRemotes.get(name) ?? (await resolveRemote({ loaded, name, context: { rootDir, volumeRoots } }));

        resolvedRemotes.set(name, remote);

        if (remote.status === 'unavailable') {
          problems.push(`${name}: ${remote.reason}`);

          continue;
        }

        const locationPath = checkRemotePath({ path: pointer.locations[name].path });
        const copyStat = await remote.connection.stat({ path: locationPath });

        if (copyStat?.size !== pointer.size) {
          problems.push(`${name}: ${copyStat ? 'the copy has a different size' : 'the copy is missing'} (${remote.connection.location}/${locationPath})`);

          continue;
        }

        try {
          log(`${repoPath} ← ${name}`);
          await downloadVerified({ connection: remote.connection, path: locationPath, localPath: dataPath, expected: pointer });
          restoredFrom = name;

          break;
        } catch (error) {
          problems.push(`${name}: ${getErrorMessage({ error })}`);
        }
      }

      if (!restoredFrom) {
        throw new Error(`no usable copy${from ? ` on ${from}` : ''}.${problems.length > 0 ? `\n  ${problems.join('\n  ')}` : ''}`);
      }

      results.push({ path: repoPath, status: 'restored', from: restoredFrom });
    } catch (error) {
      results.push({ path: repoPath, status: 'failed', error: getErrorMessage({ error }) });
    }
  }

  return results;
};
