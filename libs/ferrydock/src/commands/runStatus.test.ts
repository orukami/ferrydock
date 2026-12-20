import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runAdd } from './runAdd';
import { runInit } from './runInit';
import { runRemoteAdd } from './runRemoteAdd';
import { runStatus } from './runStatus';

test('Should report local state, copies, connected remotes and files short of copies', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const unplugged = mkdtempSync(join(tmpdir(), 'ferrydock-unplugged-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'DiskB'));
  mkdirSync(join(rootDir, 'raw'));
  writeFileSync(join(rootDir, 'raw', 'both.braw'), randomBytes(2048));
  writeFileSync(join(rootDir, 'raw', 'one.braw'), randomBytes(1024));
  writeFileSync(join(rootDir, 'raw', 'edited.braw'), randomBytes(1024));
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') }, primary: true });
  await runAdd({ rootDir, paths: ['raw/both.braw', 'raw/edited.braw'], volumeRoots: [volumeRoot] });
  renameSync(join(volumeRoot, 'DiskB'), join(unplugged, 'DiskB'));
  await runAdd({ rootDir, paths: ['raw/one.braw'], volumeRoots: [volumeRoot] });
  unlinkSync(join(rootDir, 'raw', 'both.braw'));
  writeFileSync(join(rootDir, 'raw', 'edited.braw'), randomBytes(1024));

  const status = await runStatus({ rootDir, paths: [], volumeRoots: [volumeRoot] });

  expect(status.remotes).toEqual([
    { name: 'a', type: 'local', primary: true, status: 'available', location: join(volumeRoot, 'DiskA', 'dock') },
    { name: 'b', type: 'local', primary: true, status: 'unavailable', reason: `disk not connected (last seen at ${join(volumeRoot, 'DiskB', 'dock')})` },
  ]);

  expect(status.files).toEqual([
    { path: 'raw/both.braw', size: 2048, local: 'missing', locations: ['a', 'b'], availableLocations: ['a'], underReplicated: false },
    { path: 'raw/edited.braw', size: 1024, local: 'modified', locations: ['a', 'b'], availableLocations: ['a'], underReplicated: false },
    { path: 'raw/one.braw', size: 1024, local: 'present', locations: ['a'], availableLocations: ['a'], underReplicated: true },
  ]);

  expect((await runStatus({ rootDir, paths: ['raw/one.braw'], volumeRoots: [volumeRoot] })).files.map((file) => file.path)).toEqual(['raw/one.braw']);
});

test('Should list files matching track that have no pointer yet', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(rootDir, 'footage'));
  writeFileSync(join(rootDir, 'footage', 'docked.mov'), randomBytes(1024));
  writeFileSync(join(rootDir, 'footage', 'new.mov'), randomBytes(2048));
  writeFileSync(join(rootDir, 'footage', 'notes.txt'), 'scene 1');
  runInit({ rootDir, project: 'film' });
  writeFileSync(join(rootDir, 'ferrydock.config.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), track: ['footage/*.mov'] }));
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runAdd({ rootDir, paths: ['footage/docked.mov'], volumeRoots: [volumeRoot], preview: false });

  const status = await runStatus({ rootDir, paths: [], volumeRoots: [volumeRoot] });

  expect(status.files.map((file) => file.path)).toEqual(['footage/docked.mov']);

  expect(status.undocked).toEqual([{ path: 'footage/new.mov', size: 2048 }]);

  expect((await runStatus({ rootDir, paths: ['footage/docked.mov'], volumeRoots: [volumeRoot] })).undocked).toEqual([]);
});

test('Should find pointers and tracked files inside hidden folders', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(rootDir, '.claude', 'raw'), { recursive: true });
  writeFileSync(join(rootDir, '.claude', 'raw', 'docked.mov'), randomBytes(1024));
  writeFileSync(join(rootDir, '.claude', 'raw', 'new.mov'), randomBytes(1024));
  writeFileSync(join(rootDir, '.claude', 'raw', '.DS_Store'), 'junk');
  runInit({ rootDir, project: 'film' });
  writeFileSync(join(rootDir, 'ferrydock.config.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), track: ['.claude/**/*.mov'] }));
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runAdd({ rootDir, paths: ['.claude/raw/docked.mov'], volumeRoots: [volumeRoot], preview: false });

  const status = await runStatus({ rootDir, paths: [], volumeRoots: [volumeRoot] });

  expect(status.files.map((file) => file.path)).toEqual(['.claude/raw/docked.mov']);

  expect(status.undocked.map((file) => file.path)).toEqual(['.claude/raw/new.mov']);
});

test('Should list files matching track that git tracks apart from the ones add can take', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  mkdirSync(join(rootDir, 'footage'));
  writeFileSync(join(rootDir, 'footage', 'in-lfs.mov'), randomBytes(1024));
  writeFileSync(join(rootDir, 'footage', 'new.mov'), randomBytes(2048));
  execFileSync('git', ['init', '-q'], { cwd: rootDir });
  execFileSync('git', ['add', 'footage/in-lfs.mov'], { cwd: rootDir });
  runInit({ rootDir, project: 'film' });
  writeFileSync(join(rootDir, 'ferrydock.config.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), track: ['footage/*.mov'] }));

  const status = await runStatus({ rootDir, paths: [], volumeRoots: [] });

  expect(status.undocked).toEqual([{ path: 'footage/new.mov', size: 2048 }]);

  expect(status.trackedByGit).toEqual([{ path: 'footage/in-lfs.mov', size: 1024 }]);
});

test('Should leave out files matching a ! glob in track', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  mkdirSync(join(rootDir, 'footage', 'awaitio-demo'), { recursive: true });
  writeFileSync(join(rootDir, 'footage', 'new.mov'), randomBytes(1024));
  writeFileSync(join(rootDir, 'footage', 'awaitio-demo', 'old.mov'), randomBytes(1024));
  runInit({ rootDir, project: 'film' });
  writeFileSync(
    join(rootDir, 'ferrydock.config.json'),
    JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), track: ['footage/**/*.mov', '!footage/awaitio-demo/**'] }),
  );

  expect((await runStatus({ rootDir, paths: [], volumeRoots: [] })).undocked.map((file) => file.path)).toEqual(['footage/new.mov']);
});
