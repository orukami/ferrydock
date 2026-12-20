import { DateTime } from 'luxon';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runAdd } from './runAdd';
import { runGet } from './runGet';
import { runInit } from './runInit';
import { runRemoteAdd } from './runRemoteAdd';

test('Should restore a dropped file from a connected remote and keep its modification time', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const unplugged = mkdtempSync(join(tmpdir(), 'ferrydock-unplugged-'));
  const clip = randomBytes(4096);

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'DiskB'));
  writeFileSync(join(rootDir, 'clip.mov'), clip);
  utimesSync(join(rootDir, 'clip.mov'), DateTime.fromObject({ year: 2026, month: 1, day: 2 }).toSeconds(), DateTime.fromObject({ year: 2026, month: 1, day: 2 }).toSeconds());
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') }, primary: true });
  await runAdd({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] });
  unlinkSync(join(rootDir, 'clip.mov'));
  renameSync(join(volumeRoot, 'DiskA'), join(unplugged, 'DiskA'));

  expect(await runGet({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] })).toEqual([{ path: 'clip.mov', status: 'restored', from: 'b' }]);

  expect(readFileSync(join(rootDir, 'clip.mov')).equals(clip)).toBe(true);

  expect(statSync(join(rootDir, 'clip.mov')).mtimeMs).toBe(DateTime.fromObject({ year: 2026, month: 1, day: 2 }).toMillis());

  expect(await runGet({ rootDir, paths: [], volumeRoots: [volumeRoot] })).toEqual([{ path: 'clip.mov', status: 'present' }]);
});

test('Should skip a corrupted copy, take the next one and never overwrite a changed local file', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const clip = randomBytes(4096);

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'DiskB'));
  writeFileSync(join(rootDir, 'clip.mov'), clip);
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') }, primary: true });
  await runAdd({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] });
  unlinkSync(join(rootDir, 'clip.mov'));
  writeFileSync(join(volumeRoot, 'DiskA', 'dock', 'film', 'clip.mov'), randomBytes(4096));

  expect(await runGet({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] })).toEqual([{ path: 'clip.mov', status: 'restored', from: 'b' }]);

  expect(readFileSync(join(rootDir, 'clip.mov')).equals(clip)).toBe(true);

  writeFileSync(join(rootDir, 'clip.mov'), randomBytes(4096));

  expect(await runGet({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] })).toEqual([
    { path: 'clip.mov', status: 'failed', error: 'the local file differs from its pointer; not overwriting it.' },
  ]);
});

test('Should say where a file lives when no copy is reachable', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const unplugged = mkdtempSync(join(tmpdir(), 'ferrydock-unplugged-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  writeFileSync(join(rootDir, 'clip.mov'), randomBytes(1024));
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runAdd({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] });
  unlinkSync(join(rootDir, 'clip.mov'));
  renameSync(join(volumeRoot, 'DiskA'), join(unplugged, 'DiskA'));

  expect(await runGet({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] })).toEqual([
    { path: 'clip.mov', status: 'failed', error: `no usable copy.\n  a: disk not connected (last seen at ${join(volumeRoot, 'DiskA', 'dock')})` },
  ]);
});
