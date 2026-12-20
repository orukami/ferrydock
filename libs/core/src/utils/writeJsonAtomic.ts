import { randomUUID } from 'node:crypto';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export type WriteJsonAtomicArgs = {
  path: string;
  value: unknown;
};

// Pointers and the config are written next to the target and renamed over it, so an interrupted run
// leaves the old file or the new one, never half a JSON. Two-space indent keeps git diffs line by line.
export const writeJsonAtomic = ({ path, value }: WriteJsonAtomicArgs) => {
  mkdirSync(dirname(path), { recursive: true });

  const temporaryPath = `${path}.${randomUUID()}.tmp`;

  writeFileSync(temporaryPath, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(temporaryPath, path);
};
