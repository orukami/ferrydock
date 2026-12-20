import { existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runInit } from './runInit';
import { runRemoteAdd } from './runRemoteAdd';

test('Should add a local remote with a marker and reject the same disk under a second name', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'WD_4TB'));
  runInit({ rootDir, project: 'film' });

  const entry = await runRemoteAdd({ rootDir, name: 'wd', remote: { type: 'local', path: join(volumeRoot, 'WD_4TB', 'ferrydock') } });
  const marker = JSON.parse(readFileSync(join(volumeRoot, 'WD_4TB', 'ferrydock', '.ferrydock-remote.json'), 'utf8'));

  expect(entry).toEqual({ type: 'local', id: marker.id, path: join(volumeRoot, 'WD_4TB', 'ferrydock'), primary: true });

  expect(JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')).remotes).toEqual({ wd: entry });

  await expect(runRemoteAdd({ rootDir, name: 'wd2', remote: { type: 'local', path: join(volumeRoot, 'WD_4TB', 'ferrydock') } })).rejects.toThrow('already the remote "wd"');

  await expect(runRemoteAdd({ rootDir, name: 'wd', remote: { type: 'local', path: join(volumeRoot, 'WD_4TB', 'other') } })).rejects.toThrow('already exists');
});

test('Should not create a dock directory on a disk that is not connected', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  runInit({ rootDir, project: 'film' });

  await expect(runRemoteAdd({ rootDir, name: 'wd', remote: { type: 'local', path: join(volumeRoot, 'WD_4TB', 'ferrydock') }, volumeRoots: [volumeRoot] })).rejects.toThrow(
    `${join(volumeRoot, 'WD_4TB')} does not exist. Is the disk connected?`,
  );

  expect(existsSync(join(volumeRoot, 'WD_4TB'))).toBe(false);
});

test('Should create the dock directory at any depth on a mounted disk and note a path ending in the project name', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const messages: string[] = [];

  mkdirSync(join(volumeRoot, 'ADATA 1TB'));
  runInit({ rootDir, project: 'film' });

  await runRemoteAdd({
    rootDir,
    name: 'adata',
    remote: { type: 'local', path: join(volumeRoot, 'ADATA 1TB', 'ferrydock', 'film') },
    volumeRoots: [volumeRoot],
    log: (message) => messages.push(message),
  });

  expect(existsSync(join(volumeRoot, 'ADATA 1TB', 'ferrydock', 'film', '.ferrydock-remote.json'))).toBe(true);

  expect(messages).toEqual([
    `Note: files will go to ${join(volumeRoot, 'ADATA 1TB', 'ferrydock', 'film')}/film/…; a remote holds every project, each in its own folder, so it usually points at the folder above.`,
  ]);
});
