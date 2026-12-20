import { open } from 'node:fs/promises';
import type { ByteRange } from '../types/ByteRange';

export type ReadFileRangesArgs = {
  path: string;
  ranges: ByteRange[];
};

// Reads byte ranges of a local file without reading the rest of it.
export const readFileRanges = async ({ path, ranges }: ReadFileRangesArgs) => {
  const handle = await open(path, 'r');

  try {
    const samples: Buffer[] = [];

    for (const range of ranges) {
      const buffer = Buffer.alloc(range.length);
      const { bytesRead } = await handle.read({ buffer, position: range.offset, length: range.length });

      samples.push(buffer.subarray(0, bytesRead));
    }

    return samples;
  } finally {
    await handle.close();
  }
};
