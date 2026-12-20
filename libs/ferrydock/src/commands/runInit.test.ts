import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runInit } from './runInit';

test('Should write the config and the managed .gitignore block, and refuse a second init', () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  runInit({ rootDir, project: 'Projekt_X' });

  expect(JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8'))).toEqual({
    version: 1,
    project: 'Projekt_X',
    minCopies: 2,
    preview: { enabled: true, columns: 4, rows: 3, width: 1280, stillWidth: 320, quality: 70 },
    track: [],
    connectors: [],
    remotes: {},
  });

  expect(readFileSync(join(rootDir, '.gitignore'), 'utf8')).toBe('# >>> ferrydock: docked files, managed by ferrydock\n# <<< ferrydock\n');

  expect(() => runInit({ rootDir, project: 'Projekt_X' })).toThrow('already exists');
});

test('Should refuse a project name that is not safe as a folder', () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  expect(() => runInit({ rootDir, project: '../escape' })).toThrow('cannot be a project name');
});

test('Should name the project after the repository, not the worktree folder', () => {
  const baseDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  mkdirSync(join(baseDir, 'homoky'));
  execFileSync('git', ['init', '-q'], { cwd: join(baseDir, 'homoky') });
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '--allow-empty', '-m', 'init'], { cwd: join(baseDir, 'homoky') });
  execFileSync('git', ['worktree', 'add', '-q', join(baseDir, 'video-commit-fast')], { cwd: join(baseDir, 'homoky') });

  expect(runInit({ rootDir: join(baseDir, 'video-commit-fast') }).config.project).toBe('homoky');

  mkdirSync(join(baseDir, 'checkout'));
  execFileSync('git', ['init', '-q'], { cwd: join(baseDir, 'checkout') });
  execFileSync('git', ['remote', 'add', 'origin', 'git@github.com:orukami/film.git'], { cwd: join(baseDir, 'checkout') });

  expect(runInit({ rootDir: join(baseDir, 'checkout') }).config.project).toBe('film');
});
