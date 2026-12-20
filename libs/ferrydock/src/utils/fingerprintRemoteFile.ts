import { getFingerprintRanges, hashFingerprint, type Connection } from 'ferrydock/core';

export type FingerprintRemoteFileArgs = {
  connection: Connection;
  path: string;
};

// The fingerprint of a file on a remote, from the samples the connector reads there, so verifying a copy
// on a NAS moves 12 MB, not the file. Null when the file is not there.
export const fingerprintRemoteFile = async ({ connection, path }: FingerprintRemoteFileArgs) => {
  const fileStat = await connection.stat({ path });

  if (!fileStat) {
    return null;
  }

  return hashFingerprint({ size: fileStat.size, samples: await connection.readRanges({ path, ranges: getFingerprintRanges({ size: fileStat.size }) }) });
};
