import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runAdd } from '../commands/runAdd';
import { runDrop } from '../commands/runDrop';
import { runGet } from '../commands/runGet';
import { runInit } from '../commands/runInit';
import { runRemoteAdd } from '../commands/runRemoteAdd';
import { runStatus } from '../commands/runStatus';

test('Should dock, drop and get a file through a connector the project defines itself', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const storeDir = mkdtempSync(join(tmpdir(), 'ferrydock-store-'));
  const clip = randomBytes(4096);

  mkdirSync(join(rootDir, 'connectors'));
  // A connector as a user writes it in their repository: a TypeScript file loaded by jiti, with its own zod.
  writeFileSync(
    join(rootDir, 'connectors', 'folderConnector.ts'),
    `import { copyFileSync, existsSync, mkdirSync, openSync, readSync, closeSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from ${JSON.stringify(require.resolve('zod'))};

export const folderConnector = {
  schema: z.object({ type: z.literal('folder'), dir: z.string() }),
  connect: async ({ params }: { params: { dir: string } }) => {
    if (!existsSync(params.dir)) {
      return { status: 'unavailable', reason: 'folder missing' };
    }

    const full = (path: string) => join(params.dir, path);

    return {
      status: 'available',
      connection: {
        location: params.dir,
        stat: async ({ path }: { path: string }) => (existsSync(full(path)) ? { size: statSync(full(path)).size } : null),
        readRanges: async ({ path, ranges }: { path: string; ranges: { offset: number; length: number }[] }) => {
          const handle = openSync(full(path), 'r');
          const samples = ranges.map((range) => {
            const buffer = Buffer.alloc(range.length);
            return buffer.subarray(0, readSync(handle, buffer, 0, range.length, range.offset));
          });
          closeSync(handle);
          return samples;
        },
        upload: async ({ localPath, path }: { localPath: string; path: string }) => {
          mkdirSync(dirname(full(path)), { recursive: true });
          copyFileSync(localPath, full(path));
        },
        download: async ({ path, localPath }: { path: string; localPath: string }) => copyFileSync(full(path), localPath),
        rename: async ({ from, to }: { from: string; to: string }) => renameSync(full(from), full(to)),
        remove: async ({ path }: { path: string }) => unlinkSync(full(path)),
      },
    };
  },
};
`,
  );
  writeFileSync(join(rootDir, 'clip.bin'), clip);
  runInit({ rootDir, project: 'film', minCopies: 1 });
  writeFileSync(
    join(rootDir, 'ferrydock.config.json'),
    JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), connectors: ['./connectors/folderConnector.ts'] }),
  );

  expect(await runRemoteAdd({ rootDir, name: 'store', remote: { type: 'folder', dir: storeDir } })).toEqual({ type: 'folder', dir: storeDir, primary: true });

  expect(await runAdd({ rootDir, paths: ['clip.bin'], volumeRoots: [] })).toMatchObject([{ path: 'clip.bin', copiedTo: ['store'] }]);

  expect(readFileSync(join(storeDir, 'film', 'clip.bin')).equals(clip)).toBe(true);

  expect(await runDrop({ rootDir, paths: ['clip.bin'], volumeRoots: [] })).toEqual([{ path: 'clip.bin', status: 'dropped', verifiedOn: ['store'] }]);

  expect(existsSync(join(rootDir, 'clip.bin'))).toBe(false);

  expect(await runGet({ rootDir, paths: ['clip.bin'], volumeRoots: [] })).toEqual([{ path: 'clip.bin', status: 'restored', from: 'store' }]);

  expect(readFileSync(join(rootDir, 'clip.bin')).equals(clip)).toBe(true);

  expect((await runStatus({ rootDir, paths: [], volumeRoots: [] })).remotes).toEqual([{ name: 'store', type: 'folder', primary: true, status: 'available', location: storeDir }]);
});

test('Should name the remote and the known types when a remote has a type no connector defines', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  runInit({ rootDir, project: 'film' });
  writeFileSync(
    join(rootDir, 'ferrydock.config.json'),
    JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), remotes: { cloud: { type: 's3', bucket: 'raw' } } }),
  );

  await expect(runStatus({ rootDir, paths: [], volumeRoots: [] })).rejects.toThrow('remote "cloud" has the unknown type "s3". Known: local, rclone.');
});
