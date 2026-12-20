import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runAdd } from './runAdd';
import { runInit } from './runInit';
import { runRemoteAdd } from './runRemoteAdd';
import { runSync } from './runSync';
import { readPointer } from '../utils/readPointer';

test('Should copy a dropped file from one disk to another that missed it and record it in the pointer', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const unplugged = mkdtempSync(join(tmpdir(), 'ferrydock-unplugged-'));
  const clip = randomBytes(4096);

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'DiskB'));
  writeFileSync(join(rootDir, 'clip.mov'), clip);
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') }, primary: true });
  renameSync(join(volumeRoot, 'DiskB'), join(unplugged, 'DiskB'));
  await runAdd({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot], preview: false });
  unlinkSync(join(rootDir, 'clip.mov'));
  renameSync(join(unplugged, 'DiskB'), join(volumeRoot, 'DiskB'));

  expect(await runSync({ rootDir, volumeRoots: [volumeRoot] })).toEqual([{ path: 'clip.mov', status: 'synced', from: 'a', copiedTo: ['b'], alreadyOn: ['a'] }]);

  expect(readFileSync(join(volumeRoot, 'DiskB', 'dock', 'film', 'clip.mov')).equals(clip)).toBe(true);

  expect(Object.keys(readPointer({ pointerPath: join(rootDir, 'clip.mov.ferrydock.pointer.json') }).locations)).toEqual(['a', 'b']);

  expect(existsSync(join(rootDir, 'clip.mov'))).toBe(false);

  expect(await runSync({ rootDir, volumeRoots: [volumeRoot] })).toEqual([{ path: 'clip.mov', status: 'upToDate', alreadyOn: ['a', 'b'] }]);
});

test('Should copy from the local file to a remote that is not primary', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'Nas'));
  writeFileSync(join(rootDir, 'clip.mov'), randomBytes(4096));
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir, name: 'nas', remote: { type: 'local', path: join(volumeRoot, 'Nas', 'dock') } });
  await runAdd({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot], preview: false });

  expect(existsSync(join(volumeRoot, 'Nas', 'dock', 'film', 'clip.mov'))).toBe(false);

  expect(await runSync({ rootDir, volumeRoots: [volumeRoot] })).toEqual([{ path: 'clip.mov', status: 'synced', from: 'local', copiedTo: ['nas'], alreadyOn: ['a'] }]);

  expect(readFileSync(join(volumeRoot, 'Nas', 'dock', 'film', 'clip.mov')).equals(readFileSync(join(rootDir, 'clip.mov')))).toBe(true);
});

test('Should take the next good copy and never overwrite a different file on a remote', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const clip = randomBytes(4096);
  const other = randomBytes(4096);

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'DiskB'));
  mkdirSync(join(volumeRoot, 'DiskC'));
  writeFileSync(join(rootDir, 'clip.mov'), clip);
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') }, primary: true });
  await runRemoteAdd({ rootDir, name: 'c', remote: { type: 'local', path: join(volumeRoot, 'DiskC', 'dock') } });
  await runAdd({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot], preview: false });
  unlinkSync(join(rootDir, 'clip.mov'));
  writeFileSync(join(volumeRoot, 'DiskA', 'dock', 'film', 'clip.mov'), other);

  expect(await runSync({ rootDir, volumeRoots: [volumeRoot] })).toEqual([
    { path: 'clip.mov', status: 'failed', copiedTo: ['c'], error: `a: ${join(volumeRoot, 'DiskA', 'dock')}/film/clip.mov holds other content; not overwriting it.` },
  ]);

  expect(readFileSync(join(volumeRoot, 'DiskA', 'dock', 'film', 'clip.mov')).equals(other)).toBe(true);

  expect(readFileSync(join(volumeRoot, 'DiskC', 'dock', 'film', 'clip.mov')).equals(clip)).toBe(true);
});

test('Should say so when the file is not here and no connected remote holds it', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const unplugged = mkdtempSync(join(tmpdir(), 'ferrydock-unplugged-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'DiskB'));
  writeFileSync(join(rootDir, 'clip.mov'), randomBytes(4096));
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') } });
  await runAdd({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot], preview: false });
  unlinkSync(join(rootDir, 'clip.mov'));
  renameSync(join(volumeRoot, 'DiskA'), join(unplugged, 'DiskA'));

  expect(await runSync({ rootDir, volumeRoots: [volumeRoot] })).toEqual([
    { path: 'clip.mov', status: 'failed', copiedTo: [], error: 'no verified copy to copy from: the file is not here and no connected remote holds a good one.' },
  ]);
});
