import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runAdd } from './runAdd';
import { runGlobalSync } from './runGlobalSync';
import { runInit } from './runInit';
import { runRemoteAdd } from './runRemoteAdd';
import { registerProject } from '../utils/registerProject';

test('Should sync every registered repository between the disks that are connected', async () => {
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const projectsPath = join(mkdtempSync(join(tmpdir(), 'ferrydock-config-')), 'ferrydock', 'projects.json');
  const filmDir = mkdtempSync(join(tmpdir(), 'ferrydock-film-'));
  const vlogDir = mkdtempSync(join(tmpdir(), 'ferrydock-vlog-'));
  const clip = randomBytes(4096);
  const take = randomBytes(4096);

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'DiskB'));
  writeFileSync(join(filmDir, 'clip.mov'), clip);
  writeFileSync(join(vlogDir, 'take.mov'), take);
  runInit({ rootDir: filmDir, project: 'film' });
  runInit({ rootDir: vlogDir, project: 'vlog' });
  await runRemoteAdd({ rootDir: filmDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir: filmDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') } });
  await runRemoteAdd({ rootDir: vlogDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') } });
  await runRemoteAdd({ rootDir: vlogDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runAdd({ rootDir: filmDir, paths: ['clip.mov'], volumeRoots: [volumeRoot], preview: false });
  await runAdd({ rootDir: vlogDir, paths: ['take.mov'], volumeRoots: [volumeRoot], preview: false });
  registerProject({ projectsPath, rootDir: filmDir });
  registerProject({ projectsPath, rootDir: vlogDir });

  expect(await runGlobalSync({ projectsPath, volumeRoots: [volumeRoot] })).toEqual(
    expect.arrayContaining([
      { rootDir: filmDir, status: 'synced', project: 'film', files: [{ path: 'clip.mov', status: 'synced', from: 'local', copiedTo: ['b'], alreadyOn: ['a'] }] },
      { rootDir: vlogDir, status: 'synced', project: 'vlog', files: [{ path: 'take.mov', status: 'synced', from: 'local', copiedTo: ['a'], alreadyOn: ['b'] }] },
    ]),
  );

  expect(readFileSync(join(volumeRoot, 'DiskB', 'dock', 'film', 'clip.mov')).equals(clip)).toBe(true);

  expect(readFileSync(join(volumeRoot, 'DiskA', 'dock', 'vlog', 'take.mov')).equals(take)).toBe(true);
});

test('Should skip a repository with no connected remote and one that is gone, and go on with the rest', async () => {
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const unplugged = mkdtempSync(join(tmpdir(), 'ferrydock-unplugged-'));
  const projectsPath = join(mkdtempSync(join(tmpdir(), 'ferrydock-config-')), 'ferrydock', 'projects.json');
  const filmDir = mkdtempSync(join(tmpdir(), 'ferrydock-film-'));
  const goneDir = join(mkdtempSync(join(tmpdir(), 'ferrydock-gone-')), 'repository');

  mkdirSync(join(volumeRoot, 'DiskA'));
  runInit({ rootDir: filmDir, project: 'film' });
  await runRemoteAdd({ rootDir: filmDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  renameSync(join(volumeRoot, 'DiskA'), join(unplugged, 'DiskA'));
  registerProject({ projectsPath, rootDir: filmDir });
  registerProject({ projectsPath, rootDir: goneDir });

  expect(await runGlobalSync({ projectsPath, volumeRoots: [volumeRoot] })).toEqual(
    expect.arrayContaining([
      { rootDir: filmDir, status: 'skipped', project: 'film', reason: expect.stringContaining('No remote is connected') },
      { rootDir: goneDir, status: 'missing' },
    ]),
  );
});

test('Should do nothing when no repository is registered yet', async () => {
  expect(await runGlobalSync({ projectsPath: join(mkdtempSync(join(tmpdir(), 'ferrydock-config-')), 'projects.json'), volumeRoots: [] })).toEqual([]);
});
