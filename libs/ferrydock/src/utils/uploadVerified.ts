import { constants } from '../constants';
import { fingerprintRemoteFile } from './fingerprintRemoteFile';
import type { Connection, Fingerprint } from 'ferrydock/core';

export type UploadVerifiedArgs = {
  connection: Connection;
  localPath: string;
  // Where the copy goes, relative to the remote's dock directory.
  path: string;
  expected: Fingerprint;
};

// Uploads to `<path>.ferrydock.tmp`, reads the samples of what actually landed there back, and renames it
// to the real name only when they match; the rename refuses to overwrite. Whatever fails, the temporary
// file is removed, so a file under its real name on a remote is always a complete, verified one.
export const uploadVerified = async ({ connection, localPath, path, expected }: UploadVerifiedArgs) => {
  const temporaryPath = `${path}${constants.TEMPORARY_SUFFIX}`;

  try {
    await connection.upload({ localPath, path: temporaryPath });

    const actual = await fingerprintRemoteFile({ connection, path: temporaryPath });

    if (actual?.size !== expected.size || actual.fingerprint !== expected.fingerprint) {
      throw new Error(`The copy at ${connection.location}/${path} does not match the original (size ${actual?.size ?? 'none'}, expected ${expected.size}).`);
    }

    await connection.rename({ from: temporaryPath, to: path });
  } catch (error) {
    await connection.remove({ path: temporaryPath }).catch(() => undefined);

    throw error;
  }
};
