import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { rcloneConnector } from './rcloneConnector';

// rclone is a program the user installs; without it these are skipped and only the pure functions run.
const hasRclone = (() => {
  try {
    execFileSync('rclone', ['version'], { stdio: 'ignore' });

    return true;
  } catch {
    return false;
  }
})();

test.skipIf(!hasRclone)('Should copy, read back, rename without overwriting and remove files on an rclone remote', async () => {
  const storageDir = mkdtempSync(join(tmpdir(), 'ferrydock-rclone-'));
  const localDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const context = { rootDir: localDir, volumeRoots: [] };
  const clip = randomBytes(4096);

  vi.stubEnv('RCLONE_CONFIG_DOCKTEST_TYPE', 'alias');
  vi.stubEnv('RCLONE_CONFIG_DOCKTEST_REMOTE', storageDir);
  writeFileSync(join(localDir, 'clip.mov'), clip);
  utimesSync(join(localDir, 'clip.mov'), 1_700_000_000, 1_700_000_000);

  const params = rcloneConnector.schema.parse(await rcloneConnector.setup?.({ name: 'cloud', input: { path: 'docktest:dock' }, context, remotes: {} }));
  const result = await rcloneConnector.connect({ name: 'cloud', params, context });

  if (result.status !== 'available') {
    throw new Error(result.reason);
  }

  const { connection } = result;

  expect(await connection.stat({ path: 'film/day 1/clip.mov' })).toBe(null);

  await connection.upload({ localPath: join(localDir, 'clip.mov'), path: 'film/day 1/clip.mov.tmp' });

  expect(await connection.stat({ path: 'film/day 1/clip.mov.tmp' })).toEqual({ size: 4096 });

  expect(
    await connection.readRanges({
      path: 'film/day 1/clip.mov.tmp',
      ranges: [
        { offset: 0, length: 10 },
        { offset: 4000, length: 500 },
        { offset: 0, length: 0 },
      ],
    }),
  ).toEqual([clip.subarray(0, 10), clip.subarray(4000), Buffer.alloc(0)]);

  await connection.rename({ from: 'film/day 1/clip.mov.tmp', to: 'film/day 1/clip.mov' });

  expect(readFileSync(join(storageDir, 'dock', 'film', 'day 1', 'clip.mov')).equals(clip)).toBe(true);

  await connection.upload({ localPath: join(localDir, 'clip.mov'), path: 'film/other.tmp' });

  await expect(connection.rename({ from: 'film/other.tmp', to: 'film/day 1/clip.mov' })).rejects.toThrow('docktest:dock/film/day 1/clip.mov already exists; not overwriting it.');

  await connection.remove({ path: 'film/other.tmp' });

  expect(existsSync(join(storageDir, 'dock', 'film', 'other.tmp'))).toBe(false);

  await connection.download({ path: 'film/day 1/clip.mov', localPath: join(localDir, 'back.mov') });

  expect(readFileSync(join(localDir, 'back.mov')).equals(clip)).toBe(true);

  expect(statSync(join(localDir, 'back.mov')).mtimeMs).toBe(1_700_000_000_000);
});

test.skipIf(!hasRclone)('Should replace a leftover temporary file that has the same size and time', async () => {
  const storageDir = mkdtempSync(join(tmpdir(), 'ferrydock-rclone-'));
  const localDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const context = { rootDir: localDir, volumeRoots: [] };

  vi.stubEnv('RCLONE_CONFIG_DOCKTEST_TYPE', 'alias');
  vi.stubEnv('RCLONE_CONFIG_DOCKTEST_REMOTE', storageDir);
  writeFileSync(join(localDir, 'clip.mov'), 'good');
  mkdirSync(join(storageDir, 'dock'));
  writeFileSync(join(storageDir, 'dock', 'clip.mov.tmp'), 'evil');
  utimesSync(join(localDir, 'clip.mov'), 1_700_000_000, 1_700_000_000);
  utimesSync(join(storageDir, 'dock', 'clip.mov.tmp'), 1_700_000_000, 1_700_000_000);

  const params = rcloneConnector.schema.parse(await rcloneConnector.setup?.({ name: 'cloud', input: { path: 'docktest:dock' }, context, remotes: {} }));
  const result = await rcloneConnector.connect({ name: 'cloud', params, context });

  if (result.status !== 'available') {
    throw new Error(result.reason);
  }

  await result.connection.upload({ localPath: join(localDir, 'clip.mov'), path: 'clip.mov.tmp' });

  expect(readFileSync(join(storageDir, 'dock', 'clip.mov.tmp'), 'utf8')).toBe('good');
});

test.skipIf(!hasRclone)('Should be unavailable while the dock directory is gone and refuse the same one twice', async () => {
  const storageDir = mkdtempSync(join(tmpdir(), 'ferrydock-rclone-'));
  const context = { rootDir: storageDir, volumeRoots: [] };

  vi.stubEnv('RCLONE_CONFIG_DOCKTEST_TYPE', 'alias');
  vi.stubEnv('RCLONE_CONFIG_DOCKTEST_REMOTE', storageDir);
  mkdirSync(join(storageDir, 'disk'));

  const params = rcloneConnector.schema.parse(await rcloneConnector.setup?.({ name: 'nuc', input: { path: 'docktest:disk/dock' }, context, remotes: {} }));

  // The same disk, added earlier as a mounted one: a second name for it would count as a second copy.
  await expect(rcloneConnector.setup?.({ name: 'again', input: { path: 'docktest:disk/dock' }, context, remotes: { wd: { type: 'local', id: params.id, path: '/Volumes/WD/dock' } } })).rejects.toThrow(
    'docktest:disk/dock is already the remote "wd".',
  );

  renameSync(join(storageDir, 'disk'), join(storageDir, 'unplugged'));
  mkdirSync(join(storageDir, 'disk'));

  expect(await rcloneConnector.connect({ name: 'nuc', params, context })).toEqual({
    status: 'unavailable',
    reason: 'no dock directory at docktest:disk/dock now (is its disk mounted there?)',
  });

  await expect(rcloneConnector.setup?.({ name: 'typo', input: { path: 'docktest:nodisk/dock' }, context, remotes: {} })).rejects.toThrow('The folder above docktest:nodisk/dock does not exist.');
});

test('Should say how to install rclone when it is missing', async () => {
  vi.stubEnv('PATH', mkdtempSync(join(tmpdir(), 'ferrydock-empty-')));

  expect(await rcloneConnector.connect({ name: 'cloud', params: { type: 'rclone', id: 'x', path: 'b2:raw' }, context: { rootDir: '/', volumeRoots: [] } })).toEqual({
    status: 'unavailable',
    reason: 'rclone not found; install it (brew install rclone, or https://rclone.org/install/).',
  });
});
