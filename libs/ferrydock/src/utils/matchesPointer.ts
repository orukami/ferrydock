import { computeFingerprint } from 'ferrydock/core';
import { stat } from 'node:fs/promises';
import type { Fingerprint } from 'ferrydock/core';

export type MatchesPointerArgs = {
  path: string;
  expected: Fingerprint;
};

// Whether the file at `path` is the one the pointer describes. The size is compared first, so a different
// file usually costs one stat, not three reads.
export const matchesPointer = async ({ path, expected }: MatchesPointerArgs) => {
  if ((await stat(path)).size !== expected.size) {
    return false;
  }

  return (await computeFingerprint({ path })).fingerprint === expected.fingerprint;
};
