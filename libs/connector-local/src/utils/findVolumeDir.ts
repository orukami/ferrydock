import { join, relative, sep } from 'node:path';

export type FindVolumeDirArgs = {
  dir: string;
  volumeRoots: string[];
};

// The mount point a path on an external disk lives under (`/Volumes/ADATA 1TB` for
// `/Volumes/ADATA 1TB/ferrydock/film`), or null when the path is not under any volume root.
export const findVolumeDir = ({ dir, volumeRoots }: FindVolumeDirArgs) => {
  for (const volumeRoot of volumeRoots) {
    const [volumeName] = relative(volumeRoot, dir).split(sep);

    if (volumeName && volumeName !== '..') {
      return join(volumeRoot, volumeName);
    }
  }

  return null;
};
