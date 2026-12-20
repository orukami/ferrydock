import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, open, stat, utimes } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pipeline } from 'node:stream/promises';

export type CopyLocalFileArgs = {
  sourcePath: string;
  targetPath: string;
};

// Streams a file of any size with constant memory, flushes it to the device and keeps the source's
// modification time, because editing apps use it to relink media.
export const copyLocalFile = async ({ sourcePath, targetPath }: CopyLocalFileArgs) => {
  await mkdir(dirname(targetPath), { recursive: true });
  await pipeline(createReadStream(sourcePath), createWriteStream(targetPath));

  const handle = await open(targetPath, 'r+');

  try {
    await handle.sync();
  } finally {
    await handle.close();
  }

  const sourceStat = await stat(sourcePath);

  await utimes(targetPath, sourceStat.atime, sourceStat.mtime);
};
