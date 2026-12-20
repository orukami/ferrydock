import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { updateGitignore } from './updateGitignore';

test('Should keep the other rules and merge paths into one sorted block', () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  writeFileSync(join(rootDir, '.gitignore'), 'node_modules/\n');
  updateGitignore({ rootDir, repoPaths: ['raw/b.braw'] });
  updateGitignore({ rootDir, repoPaths: ['raw/a.braw', 'raw/b.braw'] });

  expect(readFileSync(join(rootDir, '.gitignore'), 'utf8')).toBe('node_modules/\n\n# >>> ferrydock: docked files, managed by ferrydock\n/raw/a.braw\n/raw/b.braw\n# <<< ferrydock\n');
});
