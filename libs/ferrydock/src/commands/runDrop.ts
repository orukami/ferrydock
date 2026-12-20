import { getErrorMessage } from 'ferrydock/core';
import { existsSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { DropFileResult } from '../types/DropFileResult';
import { Log } from '../types/Log';
import { ResolvedRemote } from '../types/ResolvedRemote';
import { checkRemotePath } from '../utils/checkRemotePath';
import { getDataPath } from '../utils/getDataPath';
import { listPointers } from '../utils/listPointers';
import { loadConfig } from '../utils/loadConfig';
import { matchesPointer } from '../utils/matchesPointer';
import { matchesRemoteFile } from '../utils/matchesRemoteFile';
import { readPointer } from '../utils/readPointer';
import { resolveRemote } from '../utils/resolveRemote';
import { toRepoPath } from '../utils/toRepoPath';

export type RunDropArgs = {
  rootDir: string;
  // Files or directories; empty means the whole repository.
  paths: string[];
  volumeRoots: string[];
  log?: Log;
};

// Removes docked files from the working copy, keeping their pointers. A file goes only when at least
// `minCopies` copies are verified right now on connected remotes (present, same size and fingerprint);
// what the pointer merely records is not enough, because a disk may have died since.
export const runDrop = async ({ rootDir, paths, volumeRoots, log = () => undefined }: RunDropArgs) => {
  const loaded = await loadConfig({ rootDir });
  const { config } = loaded;
  const resolvedRemotes = new Map<string, ResolvedRemote>();
  const results: DropFileResult[] = [];

  for (const pointerPath of listPointers({ rootDir, paths })) {
    const dataPath = getDataPath({ pointerPath });
    const repoPath = toRepoPath({ rootDir, path: dataPath });
    const verifiedOn: string[] = [];

    try {
      const pointer = readPointer({ pointerPath });

      if (!existsSync(dataPath)) {
        results.push({ path: repoPath, status: 'absent' });

        continue;
      }

      if (!(await matchesPointer({ path: dataPath, expected: pointer }))) {
        throw new Error('the local file differs from its pointer; it may hold edits no remote has.');
      }

      const problems: string[] = [];

      for (const name of Object.keys(pointer.locations).sort()) {
        const remote = resolvedRemotes.get(name) ?? (await resolveRemote({ loaded, name, context: { rootDir, volumeRoots } }));

        resolvedRemotes.set(name, remote);

        if (remote.status === 'unavailable') {
          problems.push(`${name}: ${remote.reason}`);

          continue;
        }

        const locationPath = checkRemotePath({ path: pointer.locations[name].path });
        const onRemote = await matchesRemoteFile({ connection: remote.connection, path: locationPath, expected: pointer });

        if (onRemote === 'same') {
          verifiedOn.push(name);
        } else {
          problems.push(`${name}: the copy is ${onRemote} (${remote.connection.location}/${locationPath})`);
        }
      }

      if (verifiedOn.length < config.minCopies) {
        throw new Error(`only ${verifiedOn.length} of ${config.minCopies} required copies verified.${problems.length > 0 ? `\n  ${problems.join('\n  ')}` : ''}`);
      }

      log(`${repoPath} dropped (on ${verifiedOn.join(', ')})`);
      await unlink(dataPath);
      results.push({ path: repoPath, status: 'dropped', verifiedOn });
    } catch (error) {
      results.push({ path: repoPath, status: 'failed', verifiedOn, error: getErrorMessage({ error }) });
    }
  }

  return results;
};
