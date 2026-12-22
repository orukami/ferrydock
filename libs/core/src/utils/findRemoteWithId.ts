import { z } from 'zod';

export type FindRemoteWithIdArgs = {
  // The remotes already in the config, of any type.
  remotes: Record<string, unknown>;
  // The id from the marker in a dock directory.
  id: string;
};

// The name of the remote that already points at the dock directory with this id, or undefined. Compared
// across connector types: one disk added both as a mounted disk and over the network would count as two
// copies, and `drop` would delete the local file with only one real copy left.
export const findRemoteWithId = ({ remotes, id }: FindRemoteWithIdArgs) => {
  return Object.entries(remotes).find(([, remote]) => z.object({ id: z.string() }).safeParse(remote).data?.id === id)?.[0];
};
