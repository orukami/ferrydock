import { stat } from 'node:fs/promises';
import { getFingerprintRanges } from './getFingerprintRanges';
import { hashFingerprint } from './hashFingerprint';
import { readFileRanges } from './readFileRanges';

export type ComputeFingerprintArgs = {
  path: string;
};

// The fingerprint of a local file (see `hashFingerprint`).
export const computeFingerprint = async ({ path }: ComputeFingerprintArgs) => {
  const { size } = await stat(path);

  return hashFingerprint({ size, samples: await readFileRanges({ path, ranges: getFingerprintRanges({ size }) }) });
};
