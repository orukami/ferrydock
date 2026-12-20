import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runAdd } from './runAdd';
import { runInit } from './runInit';
import { runRemoteAdd } from './runRemoteAdd';

test('Should copy files to readable paths on every remote and write pointers and .gitignore', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const clip = randomBytes(64 * 1024);

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'DiskB'));
  mkdirSync(join(rootDir, 'raw', 'den1'), { recursive: true });
  writeFileSync(join(rootDir, 'raw', 'den1', 'A001.braw'), clip);
  writeFileSync(join(rootDir, 'raw', '.DS_Store'), 'junk');
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') }, primary: true });

  expect(await runAdd({ rootDir, paths: ['raw'], volumeRoots: [volumeRoot] })).toEqual([
    { path: 'raw/den1/A001.braw', copiedTo: ['a', 'b'], alreadyOn: [], preview: { status: 'skipped', reason: 'not a video ffmpeg can read' } },
  ]);

  expect(readFileSync(join(volumeRoot, 'DiskA', 'dock', 'film', 'raw', 'den1', 'A001.braw')).equals(clip)).toBe(true);

  expect(readFileSync(join(volumeRoot, 'DiskB', 'dock', 'film', 'raw', 'den1', 'A001.braw')).equals(clip)).toBe(true);

  expect(readdirSync(join(volumeRoot, 'DiskA', 'dock', 'film', 'raw', 'den1'))).toEqual(['A001.braw']);

  expect(JSON.parse(readFileSync(join(rootDir, 'raw', 'den1', 'A001.braw.ferrydock.pointer.json'), 'utf8'))).toEqual({
    version: 1,
    size: 64 * 1024,
    fingerprint: expect.stringMatching(/^fp1:/),
    addedAt: expect.any(String),
    locations: {
      a: { path: 'film/raw/den1/A001.braw', copiedAt: expect.any(String) },
      b: { path: 'film/raw/den1/A001.braw', copiedAt: expect.any(String) },
    },
  });

  expect(readFileSync(join(rootDir, '.gitignore'), 'utf8')).toContain('\n/raw/den1/A001.braw\n');

  expect(readFileSync(join(rootDir, 'raw', 'den1', 'A001.braw')).equals(clip)).toBe(true);
});

test('Should copy only to primary remotes, skip an unplugged one and top it up on the next run', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const unplugged = mkdtempSync(join(tmpdir(), 'ferrydock-unplugged-'));
  const messages: string[] = [];

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(volumeRoot, 'DiskB'));
  mkdirSync(join(volumeRoot, 'Office'));
  writeFileSync(join(rootDir, 'clip.bin'), randomBytes(1024));
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runRemoteAdd({ rootDir, name: 'b', remote: { type: 'local', path: join(volumeRoot, 'DiskB', 'dock') }, primary: true });
  await runRemoteAdd({ rootDir, name: 'office', remote: { type: 'local', path: join(volumeRoot, 'Office', 'dock') } });
  renameSync(join(volumeRoot, 'DiskB'), join(unplugged, 'DiskB'));

  expect((await runAdd({ rootDir, paths: ['clip.bin'], volumeRoots: [volumeRoot], log: (message) => messages.push(message) }))[0].copiedTo).toEqual(['a']);

  expect(messages[0]).toContain('Not connected, skipped: b: disk not connected');

  expect(readdirSync(join(volumeRoot, 'Office', 'dock'))).toEqual(['.ferrydock-remote.json']);

  renameSync(join(unplugged, 'DiskB'), join(volumeRoot, 'DiskB'));

  expect(await runAdd({ rootDir, paths: ['clip.bin'], volumeRoots: [volumeRoot] })).toMatchObject([{ path: 'clip.bin', copiedTo: ['b'], alreadyOn: ['a'] }]);

  expect(Object.keys(JSON.parse(readFileSync(join(rootDir, 'clip.bin.ferrydock.pointer.json'), 'utf8')).locations)).toEqual(['a', 'b']);

  renameSync(join(volumeRoot, 'DiskA'), join(unplugged, 'DiskA'));
  renameSync(join(volumeRoot, 'DiskB'), join(unplugged, 'DiskB'));

  await expect(runAdd({ rootDir, paths: ['clip.bin'], volumeRoots: [volumeRoot] })).rejects.toThrow('No primary remote is connected');
});

test('Should ask for a primary remote when none is marked', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  writeFileSync(join(rootDir, 'clip.bin'), randomBytes(1024));
  runInit({ rootDir, project: 'film' });

  await expect(runAdd({ rootDir, paths: ['clip.bin'], volumeRoots: [volumeRoot] })).rejects.toThrow('No remotes yet');

  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') }, primary: false });

  await expect(runAdd({ rootDir, paths: ['clip.bin'], volumeRoots: [volumeRoot] })).rejects.toThrow('No primary remote; set "primary": true');
});

test('Should refuse a file that changed since it was docked and never overwrite another file on a remote', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'DiskA', 'dock', 'film'), { recursive: true });
  writeFileSync(join(rootDir, 'clip.mov'), randomBytes(1024));
  writeFileSync(join(rootDir, 'other.mov'), randomBytes(1024));
  writeFileSync(join(volumeRoot, 'DiskA', 'dock', 'film', 'other.mov'), 'someone else');
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runAdd({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] });
  writeFileSync(join(rootDir, 'clip.mov'), randomBytes(1024));

  expect(await runAdd({ rootDir, paths: ['clip.mov', 'other.mov'], volumeRoots: [volumeRoot] })).toEqual([
    { path: 'clip.mov', copiedTo: [], alreadyOn: [], error: expect.stringContaining('changed since it was docked') },
    { path: 'other.mov', copiedTo: [], alreadyOn: [], error: expect.stringContaining('with other content; not overwriting') },
  ]);

  expect(readFileSync(join(volumeRoot, 'DiskA', 'dock', 'film', 'other.mov'), 'utf8')).toBe('someone else');
});

test('Should refuse a file git already tracks', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  writeFileSync(join(rootDir, 'clip.mov'), randomBytes(1024));
  execFileSync('git', ['init', '-q'], { cwd: rootDir });
  execFileSync('git', ['add', 'clip.mov'], { cwd: rootDir });
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });

  expect(await runAdd({ rootDir, paths: ['clip.mov'], volumeRoots: [volumeRoot] })).toEqual([{ path: 'clip.mov', copiedTo: [], alreadyOn: [], error: expect.stringContaining('git rm --cached') }]);
});

test('Should dock every file matching track that has no pointer yet when no paths are given', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(rootDir, 'footage', 'den1'), { recursive: true });
  mkdirSync(join(rootDir, 'docs'));
  writeFileSync(join(rootDir, 'footage', 'den1', 'A001.mov'), randomBytes(1024));
  writeFileSync(join(rootDir, 'footage', 'den1', 'A002.braw'), randomBytes(1024));
  writeFileSync(join(rootDir, 'footage', 'den1', 'notes.txt'), 'scene 1');
  writeFileSync(join(rootDir, 'docs', 'still.png'), randomBytes(1024));
  runInit({ rootDir, project: 'film' });
  writeFileSync(join(rootDir, 'ferrydock.config.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), track: ['footage/**/*.{mov,braw}'] }));
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });

  expect((await runAdd({ rootDir, paths: [], volumeRoots: [volumeRoot], preview: false })).map((result) => [result.path, result.copiedTo])).toEqual([
    ['footage/den1/A001.mov', ['a']],
    ['footage/den1/A002.braw', ['a']],
  ]);

  writeFileSync(join(rootDir, 'footage', 'den1', 'A003.mov'), randomBytes(1024));

  expect((await runAdd({ rootDir, paths: [], volumeRoots: [volumeRoot], preview: false })).map((result) => result.path)).toEqual(['footage/den1/A003.mov']);

  expect(await runAdd({ rootDir, paths: [], volumeRoots: [volumeRoot], preview: false })).toEqual([]);
});

test('Should ask for paths when none are given and the config has no track', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  runInit({ rootDir, project: 'film' });

  await expect(runAdd({ rootDir, paths: [], volumeRoots: [] })).rejects.toThrow('Name the files or directories to add, or list globs in "track"');
});

test('Should skip files git tracks with one line when docking by track', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const messages: string[] = [];

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(rootDir, 'footage'));
  writeFileSync(join(rootDir, 'footage', 'in-lfs.mov'), randomBytes(1024));
  writeFileSync(join(rootDir, 'footage', 'new.mov'), randomBytes(1024));
  execFileSync('git', ['init', '-q'], { cwd: rootDir });
  execFileSync('git', ['add', 'footage/in-lfs.mov'], { cwd: rootDir });
  runInit({ rootDir, project: 'film' });
  writeFileSync(join(rootDir, 'ferrydock.config.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), track: ['footage/*.mov'] }));
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });

  expect((await runAdd({ rootDir, paths: [], volumeRoots: [volumeRoot], preview: false, log: (message) => messages.push(message) })).map((result) => [result.path, result.error])).toEqual([
    ['footage/new.mov', undefined],
  ]);

  expect(messages[0]).toBe(
    'Skipped 1 files matching "track" that git tracks (ferrydock status lists them). To hand one over: git rm --cached -- <file>, and drop its pattern from .gitattributes if Git LFS stores it.',
  );
});

test('Should never dock a Git LFS pointer in place of its file', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));
  const messages: string[] = [];

  mkdirSync(join(volumeRoot, 'DiskA'));
  mkdirSync(join(rootDir, 'footage'));
  writeFileSync(join(rootDir, 'footage', 'unpulled.mov'), `version https://git-lfs.github.com/spec/v1\noid sha256:${'a'.repeat(64)}\nsize 3500000000\n`);
  writeFileSync(join(rootDir, 'footage', 'real.mov'), randomBytes(1024));
  runInit({ rootDir, project: 'film' });
  writeFileSync(join(rootDir, 'ferrydock.config.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), track: ['footage/*.mov'] }));
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });

  expect((await runAdd({ rootDir, paths: [], volumeRoots: [volumeRoot], preview: false, log: (message) => messages.push(message) })).map((result) => result.path)).toEqual(['footage/real.mov']);

  expect(messages[0]).toBe('Skipped 1 Git LFS pointers that stand in for files never pulled (ferrydock status lists them); run git lfs pull first.');

  expect((await runAdd({ rootDir, paths: ['footage/unpulled.mov'], volumeRoots: [volumeRoot], preview: false }))[0].error).toBe('it is a Git LFS pointer, not the file; run `git lfs pull` first.');

  expect(readdirSync(join(volumeRoot, 'DiskA', 'dock', 'film', 'footage'))).toEqual(['real.mov']);
});
