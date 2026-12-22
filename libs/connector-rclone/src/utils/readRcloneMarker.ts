import { coreConstants, remoteMarkerSchema } from 'ferrydock/core';
import { constants } from '../constants';
import { joinRclonePath } from './joinRclonePath';
import { runRclone } from './runRclone';
import { statRclonePath } from './statRclonePath';
import { RcloneTarget } from '../types/RcloneTarget';

export type ReadRcloneMarkerArgs = {
  target: RcloneTarget;
};

// The marker of the dock directory, or null when there is none. Asked for its size first: reading a file
// that is not there succeeds with no bytes on S3.
export const readRcloneMarker = async ({ target }: ReadRcloneMarkerArgs) => {
  const fullPath = joinRclonePath({ base: target.base, path: coreConstants.REMOTE_MARKER_NAME });
  const markerStat = await statRclonePath({ target, fullPath, timeout: constants.CONNECT_TIMEOUT });

  if (!markerStat || markerStat.isDirectory) {
    return null;
  }

  const content = (await runRclone({ args: ['cat', ...target.options, fullPath], timeout: constants.CONNECT_TIMEOUT })).toString('utf8');

  try {
    return remoteMarkerSchema.parse(JSON.parse(content));
  } catch {
    throw new Error(`${target.location}/${coreConstants.REMOTE_MARKER_NAME} is not a valid ferrydock marker.`);
  }
};
