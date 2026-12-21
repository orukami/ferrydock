import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runCheck } from './runCheck';
import { runInit } from './runInit';

test('Should flag only new staged files that match track, leaving pointers, previews, exclusions and other files alone', () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  mkdirSync(join(rootDir, 'footage', 'keep'), { recursive: true });
  execFileSync('git', ['init', '-q'], { cwd: rootDir });
  runInit({ rootDir, project: 'film' });
  writeFileSync(join(rootDir, 'ferrydock.config.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), track: ['footage/**', '!footage/keep/**'] }));
  writeFileSync(join(rootDir, 'footage', 'a.mov'), randomBytes(2048));
  writeFileSync(join(rootDir, 'footage', 'a.mov.ferrydock.pointer.json'), '{}');
  writeFileSync(join(rootDir, 'footage', 'a.mov.ferrydock.preview.jpg'), randomBytes(64));
  writeFileSync(join(rootDir, 'footage', 'keep', 'b.mov'), randomBytes(2048));
  writeFileSync(join(rootDir, 'notes.txt'), 'scene 1');
  execFileSync('git', ['add', '-A'], { cwd: rootDir });

  expect(runCheck({ rootDir })).toEqual([{ path: 'footage/a.mov', reason: 'track', size: 2048 }]);
});

test('Should leave a file git already has alone, and flag it only with all', () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  mkdirSync(join(rootDir, 'footage'));
  execFileSync('git', ['init', '-q'], { cwd: rootDir });
  runInit({ rootDir, project: 'film' });
  writeFileSync(join(rootDir, 'ferrydock.config.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), track: ['footage/*.mov'] }));
  writeFileSync(join(rootDir, 'footage', 'old.mov'), randomBytes(1024));
  execFileSync('git', ['add', '-A'], { cwd: rootDir });
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'old'], { cwd: rootDir });
  writeFileSync(join(rootDir, 'footage', 'old.mov'), randomBytes(1024));
  execFileSync('git', ['add', '-A'], { cwd: rootDir });

  expect(runCheck({ rootDir })).toEqual([]);

  expect(runCheck({ rootDir, all: true })).toEqual([{ path: 'footage/old.mov', reason: 'track', size: 1024 }]);
});

test('Should flag a new file over maxGitFileSizeMb even when track does not cover it', () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  execFileSync('git', ['init', '-q'], { cwd: rootDir });
  runInit({ rootDir, project: 'film' });
  writeFileSync(join(rootDir, 'ferrydock.config.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(rootDir, 'ferrydock.config.json'), 'utf8')), maxGitFileSizeMb: 1 }));
  writeFileSync(join(rootDir, 'big.bin'), randomBytes(2 * 1024 * 1024));
  writeFileSync(join(rootDir, 'small.bin'), randomBytes(1024));
  execFileSync('git', ['add', '-A'], { cwd: rootDir });

  expect(runCheck({ rootDir })).toEqual([{ path: 'big.bin', reason: 'size', size: 2 * 1024 * 1024 }]);
});

test('Should flag a docked file that neither track nor the size limit covers', () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  execFileSync('git', ['init', '-q'], { cwd: rootDir });
  runInit({ rootDir, project: 'film' });
  writeFileSync(join(rootDir, 'clip.mov'), randomBytes(1024));
  writeFileSync(join(rootDir, 'clip.mov.ferrydock.pointer.json'), '{}');
  writeFileSync(join(rootDir, 'notes.txt'), 'scene 1');
  execFileSync('git', ['add', '-A'], { cwd: rootDir });

  expect(runCheck({ rootDir })).toEqual([{ path: 'clip.mov', reason: 'docked', size: 1024 }]);
});

test('Should flag nothing when the config has neither track nor a size limit', () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  execFileSync('git', ['init', '-q'], { cwd: rootDir });
  runInit({ rootDir, project: 'film' });
  writeFileSync(join(rootDir, 'big.bin'), randomBytes(2 * 1024 * 1024));
  execFileSync('git', ['add', '-A'], { cwd: rootDir });

  expect(runCheck({ rootDir })).toEqual([]);
});
