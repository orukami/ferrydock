import { expect, test } from 'vitest';
import { resolveInsideDir } from './resolveInsideDir';

test('Should resolve a path inside the directory and refuse one that leaves it', () => {
  expect(resolveInsideDir({ dir: '/Volumes/WD/dock', relativePath: 'film/raw/a.braw' })).toBe('/Volumes/WD/dock/film/raw/a.braw');

  expect(() => resolveInsideDir({ dir: '/Volumes/WD/dock', relativePath: '../../../Users/me/.ssh/id_rsa' })).toThrow('must stay inside');

  expect(() => resolveInsideDir({ dir: '/Volumes/WD/dock', relativePath: '/etc/passwd' })).toThrow('must stay inside');
});
