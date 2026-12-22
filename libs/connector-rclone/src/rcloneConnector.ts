import { coreConstants, defineConnector, findRemoteWithId, getErrorMessage, type RemoteMarker } from 'ferrydock/core';
import { DateTime } from 'luxon';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { constants } from './constants';
import { rcloneRemoteSchema } from './schemas/rcloneRemoteSchema';
import { rcloneSetupInputSchema } from './schemas/rcloneSetupInputSchema';
import { createRcloneConnection } from './utils/createRcloneConnection';
import { getRcloneParent } from './utils/getRcloneParent';
import { getRcloneTarget } from './utils/getRcloneTarget';
import { joinRclonePath } from './utils/joinRclonePath';
import { readRcloneMarker } from './utils/readRcloneMarker';
import { runRclone } from './utils/runRclone';
import { statRclonePath } from './utils/statRclonePath';

// A dock directory on another machine over ssh, or on any storage `rclone config` knows. It carries the
// same marker as a mounted disk: when the disk on the other machine is not mounted, the marker is not
// there, and nothing is copied into the empty folder on its system disk.
export const rcloneConnector = defineConnector({
  schema: rcloneRemoteSchema,
  connect: async ({ params }) => {
    const target = getRcloneTarget({ remote: params, platform: process.platform });

    try {
      const marker = await readRcloneMarker({ target });

      if (!marker) {
        return { status: 'unavailable', reason: `no dock directory at ${target.location} now (is its disk mounted there?)` };
      }

      if (marker.id !== params.id) {
        return { status: 'unavailable', reason: `${target.location} is another dock directory ("${marker.name}")` };
      }
    } catch (error) {
      return { status: 'unavailable', reason: `${getErrorMessage({ error })}${params.ssh ? ` (does \`ssh ${params.ssh}\` work without a password?)` : ''}` };
    }

    return { status: 'available', connection: createRcloneConnection({ target }) };
  },
  setup: async ({ name, input, remotes }) => {
    const settings = rcloneSetupInputSchema.safeParse(input);

    if (!settings.success) {
      throw new Error(`Use ssh=<host> path=<dir> or path=<remote>:<dir>.\n${z.prettifyError(settings.error)}`);
    }

    // Checked before anything is written; the id is only known once the marker is read or made.
    const checked = rcloneRemoteSchema.safeParse({ type: 'rclone', id: randomUUID(), ...settings.data });

    if (!checked.success) {
      throw new Error(z.prettifyError(checked.error));
    }

    const target = getRcloneTarget({ remote: checked.data, platform: process.platform });
    const existingMarker = await readRcloneMarker({ target });
    const marker: RemoteMarker = existingMarker ?? { version: coreConstants.REMOTE_MARKER_VERSION, id: checked.data.id, name, createdAt: DateTime.now().toISO() };
    const duplicate = findRemoteWithId({ remotes, id: marker.id });

    if (duplicate) {
      throw new Error(`${target.location} is already the remote "${duplicate}".`);
    }

    if (!existingMarker) {
      const parent = getRcloneParent({ base: target.base });

      // Only the last folder is ever created, so a typo or an unmounted disk does not grow a new tree.
      if (
        !(await statRclonePath({ target, fullPath: target.base, timeout: constants.CONNECT_TIMEOUT })) &&
        !(parent && (await statRclonePath({ target, fullPath: parent, timeout: constants.CONNECT_TIMEOUT })))
      ) {
        throw new Error(`The folder above ${target.location} does not exist. Is the disk mounted there?`);
      }

      await runRclone({
        args: ['rcat', ...target.options, joinRclonePath({ base: target.base, path: coreConstants.REMOTE_MARKER_NAME })],
        input: `${JSON.stringify(marker, null, 2)}\n`,
        timeout: constants.CONNECT_TIMEOUT,
      });
    }

    return { ...checked.data, id: marker.id };
  },
});
