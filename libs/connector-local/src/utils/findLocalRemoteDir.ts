import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { readRemoteMarker } from './readRemoteMarker';
import { LocalRemote } from '../types/LocalRemote';

export type FindLocalRemoteDirArgs = {
  remote: Pick<LocalRemote, 'id' | 'path'>;
  // Directories disks are mounted in: `/Volumes` on macOS, `/media/<user>` and `/mnt` on Linux.
  volumeRoots: string[];
};

// Finds the dock directory of a local disk by its marker id: first where it was last seen, then at the same
// path under every other mounted volume, because macOS mounts a second disk with the same name as
// `/Volumes/WD_4TB 1` and a renamed disk keeps its folders. Null when the disk is not connected.
export const findLocalRemoteDir = ({ remote, volumeRoots }: FindLocalRemoteDirArgs) => {
  if (readRemoteMarker({ dir: remote.path })?.id === remote.id) {
    return remote.path;
  }

  for (const volumeRoot of volumeRoots) {
    const pathInRoot = relative(volumeRoot, remote.path);

    if (!pathInRoot || pathInRoot.startsWith('..')) {
      continue;
    }

    const pathInVolume = pathInRoot.split(sep).slice(1).join(sep);
    let volumes: string[];

    try {
      volumes = readdirSync(volumeRoot);
    } catch {
      continue;
    }

    for (const volume of volumes) {
      const candidate = join(volumeRoot, volume, pathInVolume);

      try {
        if (readRemoteMarker({ dir: candidate })?.id === remote.id) {
          return candidate;
        }
      } catch {
        // An unreadable marker on some other disk is not this remote.
      }
    }
  }

  return null;
};
