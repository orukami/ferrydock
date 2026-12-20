import { readJsonFile } from 'ferrydock/core';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { constants } from '../constants';
import { remoteMarkerSchema } from '../schemas/remoteMarkerSchema';

export type ReadRemoteMarkerArgs = {
  dir: string;
};

// The marker of a dock directory, or null when there is none (the disk is not mounted, or it is another
// directory). A marker that exists but is broken still fails loudly.
export const readRemoteMarker = ({ dir }: ReadRemoteMarkerArgs) => {
  const markerPath = join(dir, constants.REMOTE_MARKER_NAME);

  if (!existsSync(markerPath)) {
    return null;
  }

  return readJsonFile({ path: markerPath, schema: remoteMarkerSchema });
};
