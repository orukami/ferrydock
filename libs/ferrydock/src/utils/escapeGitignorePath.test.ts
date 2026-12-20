import { expect, test } from 'vitest';
import { escapeGitignorePath } from './escapeGitignorePath';

test('Should anchor the path and escape pattern characters', () => {
  expect(escapeGitignorePath({ repoPath: 'raw/A001_C004.braw' })).toBe('/raw/A001_C004.braw');

  expect(escapeGitignorePath({ repoPath: 'raw/Take [2]*?.mov' })).toBe('/raw/Take \\[2\\]\\*\\?.mov');

  expect(escapeGitignorePath({ repoPath: '#notes/!clip.mov ' })).toBe('/\\#notes/\\!clip.mov\\ ');
});
