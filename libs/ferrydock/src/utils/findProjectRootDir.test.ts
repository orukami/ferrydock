import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { findProjectRootDir } from './findProjectRootDir';
import { readProjects } from './readProjects';
import { runInit } from '../commands/runInit';

test('Should register the main checkout from a subdirectory but never a linked worktree', () => {
  const rootDir = realpathSync(mkdtempSync(join(tmpdir(), 'ferrydock-')));
  const worktreeDir = join(realpathSync(mkdtempSync(join(tmpdir(), 'ferrydock-worktrees-'))), 'feature');
  const projectsPath = join(mkdtempSync(join(tmpdir(), 'ferrydock-config-')), 'ferrydock', 'projects.json');

  execFileSync('git', ['init', '--quiet'], { cwd: rootDir });
  runInit({ rootDir, project: 'film' });
  execFileSync('git', ['add', 'ferrydock.config.json'], { cwd: rootDir });
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '--quiet', '-m', 'init'], { cwd: rootDir });
  execFileSync('git', ['worktree', 'add', '--quiet', '-b', 'feature', worktreeDir], { cwd: rootDir });
  mkdirSync(join(rootDir, 'footage'));

  expect(findProjectRootDir({ cwd: join(rootDir, 'footage'), projectsPath })).toBe(rootDir);

  expect(findProjectRootDir({ cwd: worktreeDir, projectsPath })).toBe(worktreeDir);

  expect(readProjects({ projectsPath })).toEqual([rootDir]);
});
