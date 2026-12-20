import { existsSync } from 'node:fs';
import { matchesPointer } from './matchesPointer';
import { LocalState } from '../types/LocalState';
import type { Fingerprint } from 'ferrydock/core';

export type GetLocalStateArgs = {
  dataPath: string;
  pointer: Fingerprint;
};

// Annotated: the inferred return type would widen the states to `string`.
export const getLocalState = async ({ dataPath, pointer }: GetLocalStateArgs): Promise<LocalState> => {
  if (!existsSync(dataPath)) {
    return 'missing';
  }

  return (await matchesPointer({ path: dataPath, expected: pointer })) ? 'present' : 'modified';
};
