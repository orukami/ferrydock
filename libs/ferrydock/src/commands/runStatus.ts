import { StatusFile } from '../types/StatusFile';
import { StatusRemote } from '../types/StatusRemote';
import { getDataPath } from '../utils/getDataPath';
import { getLocalState } from '../utils/getLocalState';
import { listPointers } from '../utils/listPointers';
import { listUndockedFiles } from '../utils/listUndockedFiles';
import { loadConfig } from '../utils/loadConfig';
import { readPointer } from '../utils/readPointer';
import { resolveRemote } from '../utils/resolveRemote';
import { toRepoPath } from '../utils/toRepoPath';

export type RunStatusArgs = {
  rootDir: string;
  // Files or directories; empty means the whole repository.
  paths: string[];
  volumeRoots: string[];
};

// What every pointer says against what is on this machine now: whether the file is in the working copy,
// where its copies are, which of those disks are connected and which files have fewer than `minCopies`.
// Copies are counted from the pointers; reading them back from the disks is `verify`. Files matching `track`
// without a pointer are listed as not docked yet, apart from the ones git tracks, which `add` refuses.
export const runStatus = async ({ rootDir, paths, volumeRoots }: RunStatusArgs) => {
  const loaded = await loadConfig({ rootDir });
  const { config } = loaded;
  const remotes = await Promise.all(
    Object.keys(config.remotes)
      .sort()
      .map(async (name): Promise<StatusRemote> => {
        const remote = await resolveRemote({ loaded, name, context: { rootDir, volumeRoots } });
        const type = config.remotes[name].type;

        return remote.status === 'available'
          ? { name, type, primary: remote.primary, status: 'available', location: remote.connection.location }
          : { name, type, primary: remote.primary, status: 'unavailable', reason: remote.reason };
      }),
  );
  const files: StatusFile[] = [];

  for (const pointerPath of listPointers({ rootDir, paths })) {
    const pointer = readPointer({ pointerPath });
    const dataPath = getDataPath({ pointerPath });
    const locations = Object.keys(pointer.locations).sort();

    files.push({
      path: toRepoPath({ rootDir, path: dataPath }),
      size: pointer.size,
      durationSeconds: pointer.media?.durationSeconds,
      local: await getLocalState({ dataPath, pointer }),
      locations,
      availableLocations: locations.filter((name) => remotes.some((remote) => remote.name === name && remote.status === 'available')),
      underReplicated: locations.length < config.minCopies,
    });
  }

  return { minCopies: config.minCopies, remotes, files, ...listUndockedFiles({ rootDir, track: config.track, paths }) };
};
