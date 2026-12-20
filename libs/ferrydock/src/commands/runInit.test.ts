import { mkdtempSync, readFileSync } from 'node:fs';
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
