import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runAdd } from './runAdd';
import { runDrop } from './runDrop';
import { runInit } from './runInit';
import { runRemoteAdd } from './runRemoteAdd';

test('Should drop a file only while minCopies copies are verified on connected disks', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const unplugged = mkdtempSync(join(tmpdir(), 'ferrydock-unplugged-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'DiskB'));
  writeFileSync(join(rootDir, 'clip.mov'), randomBytes(4096));
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') }, primary: true });
  await runAdd({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] });
  renameSync(join(volumeRoot, 'DiskB'), join(unplugged, 'DiskB'));

  expect(await runDrop({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] })).toEqual([
    {
      path: 'clip.mov',
      status: 'failed',
      verifiedOn: ['a'],
      error: `only 1 of 2 required copies verified.\n  b: disk not connected (last seen at ${join(volumeRoot, 'DiskB', 'dock')})`,
    },
  ]);

  expect(existsSync(join(rootDir, 'clip.mov'))).toBe(true);

  renameSync(join(unplugged, 'DiskB'), join(volumeRoot, 'DiskB'));

  expect(await runDrop({ rootDir, paths: ['.'], volumeRoots: [volumeRoot] })).toEqual([{ path: 'clip.mov', status: 'dropped', verifiedOn: ['a', 'b'] }]);

  expect(existsSync(join(rootDir, 'clip.mov'))).toBe(false);

  expect(existsSync(join(rootDir, 'clip.mov.ferrydock.pointer.json'))).toBe(true);

  expect(await runDrop({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] })).toEqual([{ path: 'clip.mov', status: 'absent' }]);
});

test('Should keep a file whose remote copy is corrupted or whose local copy changed', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'DiskB'));
  writeFileSync(join(rootDir, 'clip.mov'), randomBytes(4096));
  writeFileSync(join(rootDir, 'edited.mov'), randomBytes(4096));
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') }, primary: true });
  await runAdd({ rootDir, paths: ['clip.mov', 'edited.mov'], volumeRoots: [volumeRoot] });
  writeFileSync(join(volumeRoot, 'DiskB', 'dock', 'film', 'clip.mov'), randomBytes(4096));
  writeFileSync(join(rootDir, 'edited.mov'), randomBytes(4096));

  expect(await runDrop({ rootDir, paths: ['clip.mov', 'edited.mov'], volumeRoots: [volumeRoot] })).toEqual([
    {
      path: 'clip.mov',
      status: 'failed',
      verifiedOn: ['a'],
      error: `only 1 of 2 required copies verified.\n  b: the copy is different (${join(volumeRoot, 'DiskB', 'dock', 'film', 'clip.mov')})`,
    },
    { path: 'edited.mov', status: 'failed', verifiedOn: [], error: 'the local file differs from its pointer; it may hold edits no remote has.' },
  ]);

  expect(existsSync(join(rootDir, 'clip.mov'))).toBe(true);

  expect(existsSync(join(rootDir, 'edited.mov'))).toBe(true);
});
