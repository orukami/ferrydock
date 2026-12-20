import { defineConnector, writeJsonAtomic } from 'ferrydock/core';
import { DateTime } from 'luxon';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { constants } from './constants';
import { localRemoteSchema } from './schemas/localRemoteSchema';
import { localSetupInputSchema } from './schemas/localSetupInputSchema';
import { RemoteMarker } from './types/RemoteMarker';
import { createLocalConnection } from './utils/createLocalConnection';
import { findLocalRemoteDir } from './utils/findLocalRemoteDir';
import { findVolumeDir } from './utils/findVolumeDir';
import { readRemoteMarker } from './utils/readRemoteMarker';

// A dock directory on a disk mounted on this machine (USB, Thunderbolt, an internal drive). The disk is
// recognised by the id in its marker file, wherever and under whatever name it is mounted.
export const localConnector = defineConnector({
  schema: localRemoteSchema,
  connect: async ({ params, context }) => {
    const dir = findLocalRemoteDir({ remote: params, volumeRoots: context.volumeRoots });

    if (!dir) {
      return { status: 'unavailable', reason: `disk not connected (last seen at ${params.path})` };
    }

    return { status: 'available', connection: createLocalConnection({ dir }) };
  },
  setup: async ({ name, input, context, remotes }) => {
    const dir = resolve(context.rootDir, localSetupInputSchema.parse(input).path);
    const insideRepository = relative(context.rootDir, dir);

    if (insideRepository === '' || !(insideRepository === '..' || insideRepository.startsWith(`..${sep}`))) {
      throw new Error(`A dock directory cannot be inside the repository: ${dir}`);
    }

    if (!existsSync(dir)) {
      const volumeDir = findVolumeDir({ dir, volumeRoots: context.volumeRoots });

      // Never create the disk's own folder: under /Volumes that would put a folder on the system disk while
      // the external one is unplugged, and every copy would land there. Inside a mounted disk any depth is
      // fine; elsewhere only the last folder is created.
      if (volumeDir ? !existsSync(volumeDir) : !existsSync(dirname(dir))) {
        throw new Error(`${volumeDir ?? dirname(dir)} does not exist. Is the disk connected?`);
      }

      mkdirSync(dir, { recursive: true });
    }

    // A disk another repository already docks on keeps its marker, so it is one remote for all of them.
    const existingMarker = readRemoteMarker({ dir });
    const marker: RemoteMarker = existingMarker ?? { version: constants.REMOTE_MARKER_VERSION, id: randomUUID(), name, createdAt: DateTime.now().toISO() };

    if (!existingMarker) {
      writeJsonAtomic({ path: join(dir, constants.REMOTE_MARKER_NAME), value: marker });
    }

    const duplicate = Object.entries(remotes).find(([, other]) => localRemoteSchema.safeParse(other).data?.id === marker.id);

    if (duplicate) {
      throw new Error(`${dir} is already the remote "${duplicate[0]}".`);
    }

    return { type: 'local' as const, id: marker.id, path: dir };
  },
});
