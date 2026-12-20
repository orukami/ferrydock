import { computeFingerprint, type Connection, type Fingerprint } from 'ferrydock/core';
import { rename, unlink } from 'node:fs/promises';
import { constants } from '../constants';

export type DownloadVerifiedArgs = {
  connection: Connection;
  path: string;
  localPath: string;
  expected: Fingerprint;
};

// Downloads to `<file>.ferrydock.tmp` next to the target, checks it against the pointer and only then
// gives it the real name, so a bad copy on a remote or a dropped connection never leaves a broken file
// where the editing app expects the clip.
export const downloadVerified = async ({ connection, path, localPath, expected }: DownloadVerifiedArgs) => {
  const temporaryPath = `${localPath}${constants.TEMPORARY_SUFFIX}`;

  try {
    await connection.download({ path, localPath: temporaryPath });

    const actual = await computeFingerprint({ path: temporaryPath });

    if (actual.size !== expected.size || actual.fingerprint !== expected.fingerprint) {
      throw new Error(`the copy at ${connection.location}/${path} does not match the pointer`);
    }

    await rename(temporaryPath, localPath);
  } catch (error) {
    await unlink(temporaryPath).catch(() => undefined);

    throw error;
  }
};
