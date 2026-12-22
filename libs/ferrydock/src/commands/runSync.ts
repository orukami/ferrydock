import { getErrorMessage } from 'ferrydock/core';
import { DateTime } from 'luxon';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { constants } from '../constants';
import { Log } from '../types/Log';
import { SyncFileResult } from '../types/SyncFileResult';
import { checkRemotePath } from '../utils/checkRemotePath';
import { downloadVerified } from '../utils/downloadVerified';
import { getDataPath } from '../utils/getDataPath';
import { listPointers } from '../utils/listPointers';
import { loadConfig } from '../utils/loadConfig';
import { matchesPointer } from '../utils/matchesPointer';
import { matchesRemoteFile } from '../utils/matchesRemoteFile';
import { NoRemoteConnectedError } from '../utils/NoRemoteConnectedError';
import { readPointer } from '../utils/readPointer';
import { resolveRemote } from '../utils/resolveRemote';
import { toRepoPath } from '../utils/toRepoPath';
import { uploadVerified } from '../utils/uploadVerified';
import { writePointer } from '../utils/writePointer';

export type RunSyncArgs = {
  rootDir: string;
  volumeRoots: string[];
  log?: Log;
};

// Copies every docked file of the repository to every connected remote, primary or not, that lacks it, so a disk that was unplugged during `add`
// or a remote that is not primary catches up without the file being on this machine. The bytes come from the
// local file when it matches its pointer, otherwise from a connected remote with a verified copy, staged in
// a temporary directory one file at a time. Each copy is verified and recorded in the pointer right after it
// lands, like in `add`; a different file already on a remote is never overwritten.
export const runSync = async ({ rootDir, volumeRoots, log = () => undefined }: RunSyncArgs) => {
  const loaded = await loadConfig({ rootDir });
  const { config } = loaded;
  const remotes = await Promise.all(
    Object.keys(config.remotes)
      .sort()
      .map((name) => resolveRemote({ loaded, name, context: { rootDir, volumeRoots } })),
  );
  const available = remotes.flatMap((remote) => (remote.status === 'available' ? [remote] : []));
  const unavailable = remotes.flatMap((remote) => (remote.status === 'unavailable' ? [`${remote.name}: ${remote.reason}`] : []));

  if (available.length === 0) {
    throw new NoRemoteConnectedError({ reasons: unavailable });
  }

  if (unavailable.length > 0) {
    log(`Not connected, skipped: ${unavailable.join('; ')}`);
  }

  const results: SyncFileResult[] = [];

  for (const pointerPath of listPointers({ rootDir, paths: [] })) {
    const dataPath = getDataPath({ pointerPath });
    const repoPath = toRepoPath({ rootDir, path: dataPath });
    const copiedTo: string[] = [];
    let stagingDir: string | null = null;

    try {
      const pointer = readPointer({ pointerPath });
      const alreadyOn: string[] = [];
      const missingOn: Array<{ remote: (typeof available)[number]; locationPath: string }> = [];
      const problems: string[] = [];

      for (const remote of available) {
        const locationPath = checkRemotePath({ path: pointer.locations[remote.name]?.path ?? `${config.project}/${repoPath}` });
        const onRemote = await matchesRemoteFile({ connection: remote.connection, path: locationPath, expected: pointer });

        if (onRemote === 'same') {
          alreadyOn.push(remote.name);
          pointer.locations[remote.name] ??= { path: locationPath, copiedAt: DateTime.now().toISO() };

          continue;
        }

        if (onRemote === 'different') {
          problems.push(`${remote.name}: ${remote.connection.location}/${locationPath} holds other content; not overwriting it.`);

          continue;
        }

        missingOn.push({ remote, locationPath });
      }

      if (missingOn.length === 0) {
        writePointer({ pointerPath, pointer });

        if (problems.length > 0) {
          throw new Error(problems.join('\n  '));
        }

        results.push({ path: repoPath, status: 'upToDate', alreadyOn });

        continue;
      }

      let sourceName = existsSync(dataPath) && (await matchesPointer({ path: dataPath, expected: pointer })) ? 'local' : null;
      let sourcePath = dataPath;

      // A copy whose samples match can still be damaged in between; the full download is verified again and
      // the next remote is tried when it fails, like in `get`.
      for (const source of sourceName ? [] : available.filter((remote) => alreadyOn.includes(remote.name))) {
        stagingDir ??= await mkdtemp(join(tmpdir(), constants.SYNC_STAGING_PREFIX));
        sourcePath = join(stagingDir, basename(dataPath));

        try {
          log(`${repoPath} ← ${source.name}`);
          await downloadVerified({ connection: source.connection, path: checkRemotePath({ path: pointer.locations[source.name].path }), localPath: sourcePath, expected: pointer });
          sourceName = source.name;

          break;
        } catch (error) {
          problems.push(`${source.name}: ${getErrorMessage({ error })}`);
        }
      }

      if (!sourceName) {
        throw new Error(
          `no verified copy to copy from: the file is not here and no connected remote holds a good one.${problems.length > 0 ? `\n  ${problems.join('\n  ')}` : ''}`,
        );
      }

      for (const { remote, locationPath } of missingOn) {
        log(`${repoPath} → ${remote.name}`);
        await uploadVerified({ connection: remote.connection, localPath: sourcePath, path: locationPath, expected: pointer });
        pointer.locations[remote.name] = { path: locationPath, copiedAt: DateTime.now().toISO() };
        writePointer({ pointerPath, pointer });
        copiedTo.push(remote.name);
      }

      if (problems.length > 0) {
        throw new Error(problems.join('\n  '));
      }

      results.push({ path: repoPath, status: 'synced', from: sourceName, copiedTo, alreadyOn });
    } catch (error) {
      results.push({ path: repoPath, status: 'failed', copiedTo, error: getErrorMessage({ error }) });
    } finally {
      if (stagingDir) {
        await rm(stagingDir, { recursive: true, force: true });
      }
    }
  }

  return results;
};
