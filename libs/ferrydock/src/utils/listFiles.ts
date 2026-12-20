import { readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isDockableName } from './isDockableName';

export type ListFilesArgs = {
  rootDir: string;
  paths: string[];
};

// The files `add` docks: each path given that is a file, and every dockable file under each directory,
// sorted so the order of copies and output is stable.
export const listFiles = ({ rootDir, paths }: ListFilesArgs) => {
  const files = new Set<string>();
  const pending = paths.map((path) => resolve(rootDir, path));

  while (pending.length > 0) {
    const path = pending.pop() as string;
    const pathStat = statSync(path);

    if (pathStat.isFile()) {
      files.add(path);

      continue;
    }

    if (pathStat.isDirectory()) {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        if (isDockableName({ name: entry.name }) && (entry.isFile() || entry.isDirectory())) {
          pending.push(join(path, entry.name));
        }
      }
    }
  }

  return [...files].sort();
};
