import { resolveInsideDir } from 'ferrydock/core';

export type CheckRemotePathArgs = {
  path: string;
};

// A path inside a remote's dock directory comes from a pointer in git and may have been edited by hand.
// One that climbs out (`../../Users/...`) is refused here, before any connector sees it, so a custom
// connector that forgets to check cannot be made to read or write outside its directory.
export const checkRemotePath = ({ path }: CheckRemotePathArgs) => {
  resolveInsideDir({ dir: '/dock', relativePath: path });

  return path;
};
