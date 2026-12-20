import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runHookInstall } from './runHookInstall';

test('Should write an executable pre-commit hook that runs ferrydock check, and rewrite it in place', () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  execFileSync('git', ['init', '-q'], { cwd: rootDir });

  const { hookPath, updated } = runHookInstall({ rootDir });

  // The temporary directory is a symlink on macOS (/var → /private/var); git reports the real path.
  expect(realpathSync(hookPath)).toBe(join(realpathSync(execFileSync('git', ['rev-parse', '--absolute-git-dir'], { cwd: rootDir, encoding: 'utf8' }).trim()), 'hooks', 'pre-commit'));

  expect(updated).toBe(false);

  expect(readFileSync(hookPath, 'utf8')).toContain('ferrydock check || exit 1');

  expect(statSync(hookPath).mode & 0o111).not.toBe(0);

  expect(runHookInstall({ rootDir }).updated).toBe(true);
});

test('Should never overwrite a hook ferrydock did not write', () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  execFileSync('git', ['init', '-q'], { cwd: rootDir });
  mkdirSync(join(rootDir, '.git', 'hooks'), { recursive: true });
  writeFileSync(join(rootDir, '.git', 'hooks', 'pre-commit'), '#!/bin/sh\nnpx lint-staged\n');

  expect(() => runHookInstall({ rootDir })).toThrow('did not write it; add the line `ferrydock check`');

  expect(readFileSync(join(rootDir, '.git', 'hooks', 'pre-commit'), 'utf8')).toBe('#!/bin/sh\nnpx lint-staged\n');
});

test('Should install into the hooks directory a worktree shares with its repository', () => {
  const baseDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  mkdirSync(join(baseDir, 'main'));
  execFileSync('git', ['init', '-q'], { cwd: join(baseDir, 'main') });
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '--allow-empty', '-m', 'init'], { cwd: join(baseDir, 'main') });
  execFileSync('git', ['worktree', 'add', '-q', join(baseDir, 'feature')], { cwd: join(baseDir, 'main') });

  runHookInstall({ rootDir: join(baseDir, 'feature') });

  expect(existsSync(join(baseDir, 'main', '.git', 'hooks', 'pre-commit'))).toBe(true);
});
