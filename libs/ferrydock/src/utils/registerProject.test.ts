import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { readProjects } from './readProjects';
import { registerProject } from './registerProject';

test('Should add a repository once and keep the list sorted', () => {
  const projectsPath = join(mkdtempSync(join(tmpdir(), 'ferrydock-config-')), 'ferrydock', 'projects.json');

  expect(registerProject({ projectsPath, rootDir: '/work/vlog' })).toBe(true);

  expect(registerProject({ projectsPath, rootDir: '/work/film' })).toBe(true);

  expect(registerProject({ projectsPath, rootDir: '/work/vlog' })).toBe(false);

  expect(readProjects({ projectsPath })).toEqual(['/work/film', '/work/vlog']);

  expect(JSON.parse(readFileSync(projectsPath, 'utf8'))).toEqual({ version: 1, projects: ['/work/film', '/work/vlog'] });
});
