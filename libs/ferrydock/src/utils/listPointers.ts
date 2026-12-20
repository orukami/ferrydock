import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { constants } from '../constants';

export type ListPointersArgs = {
  rootDir: string;
  // Files, their pointers or directories; empty means the whole repository.
  paths: string[];
};

// The pointer files the commands work on. A path may name the docked file even when it is not on disk
// (`get raw/A001.braw`), its pointer, or a directory searched recursively.
export const listPointers = ({ rootDir, paths }: ListPointersArgs) => {
  const pointers = new Set<string>();
  const pending = (paths.length > 0 ? paths : ['.']).map((path) => resolve(rootDir, path));

  while (pending.length > 0) {
    const path = pending.pop() as string;

    if (path.endsWith(constants.POINTER_SUFFIX) && existsSync(path)) {
      pointers.add(path);

      continue;
    }

    if (existsSync(`${path}${constants.POINTER_SUFFIX}`)) {
      pointers.add(`${path}${constants.POINTER_SUFFIX}`);

      continue;
    }

    if (!existsSync(path)) {
      throw new Error(`${path} is neither a docked file nor a directory.`);
    }

    if (statSync(path).isDirectory()) {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        if (entry.isDirectory() && !entry.name.startsWith('.') && !constants.IGNORED_NAMES.has(entry.name)) {
          pending.push(join(path, entry.name));
        }

        if (entry.isFile() && entry.name.endsWith(constants.POINTER_SUFFIX)) {
          pointers.add(join(path, entry.name));
        }
      }
    }
  }

  return [...pointers].sort();
};
