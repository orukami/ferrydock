import { createHash } from 'node:crypto';
import { constants } from '../constants';

export type HashFingerprintArgs = {
  size: number;
  // The bytes of `getFingerprintRanges({ size })`, in order.
  samples: Buffer[];
};

// A quick identity of a large file: SHA-256 of its size and the samples. It tells clips apart and catches a
// truncated or swapped copy without reading 100 GB; it is not a checksum of every byte. The same function
// runs on a local file and on samples a connector read from a remote, so both give the same string.
export const hashFingerprint = ({ size, samples }: HashFingerprintArgs) => {
  const hash = createHash('sha256');
  const sizeBuffer = Buffer.alloc(8);

  sizeBuffer.writeBigUInt64BE(BigInt(size));
  hash.update(sizeBuffer);

  for (const sample of samples) {
    hash.update(sample);
  }

  return { size, fingerprint: `${constants.FINGERPRINT_PREFIX}:${hash.digest('hex')}` };
};
