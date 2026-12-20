import { isAbsolute, relative, resolve, sep } from 'node:path';

export type ResolveInsideDirArgs = {
  dir: string;
  relativePath: string;
};

// Paths in pointers come from git and may have been edited by hand; one that climbs out of the dock
// directory (`../../Users/...`) would make `get` read or `add` write anywhere on the disk.
export const resolveInsideDir = ({ dir, relativePath }: ResolveInsideDirArgs) => {
  const targetPath = resolve(dir, relativePath);
  const insidePath = relative(dir, targetPath);

  if (isAbsolute(relativePath) || !insidePath || insidePath === '..' || insidePath.startsWith(`..${sep}`)) {
    throw new Error(`The path must stay inside ${dir}: ${relativePath}`);
  }

  return targetPath;
};
