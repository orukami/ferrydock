import { fingerprintRemoteFile } from './fingerprintRemoteFile';
import type { Connection, Fingerprint } from 'ferrydock/core';

export type MatchesRemoteFileArgs = {
  connection: Connection;
  path: string;
  expected: Fingerprint;
};

// `missing`, `different` or `same`: what a remote holds at `path` compared with the pointer. The size is
// compared first, so a different file usually costs one stat.
export const matchesRemoteFile = async ({ connection, path, expected }: MatchesRemoteFileArgs) => {
  const fileStat = await connection.stat({ path });

  if (!fileStat) {
    return 'missing' as const;
  }

  if (fileStat.size !== expected.size) {
    return 'different' as const;
  }

  return (await fingerprintRemoteFile({ connection, path }))?.fingerprint === expected.fingerprint ? ('same' as const) : ('different' as const);
};
