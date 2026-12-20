export const constants = {
  // Written into the dock directory, so the disk is recognised even when it mounts under another name
  // (`/Volumes/WD_4TB 1`) or on another machine.
  REMOTE_MARKER_NAME: '.ferrydock-remote.json',
  REMOTE_MARKER_VERSION: 1 as const,
};
