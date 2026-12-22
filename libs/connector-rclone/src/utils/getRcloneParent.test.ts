import { expect, test } from 'vitest';
import { getRcloneParent } from './getRcloneParent';

test('Should return the directory above a dock directory, or null at the root of a remote', () => {
  expect(getRcloneParent({ base: 'b2:raw/film/ferrydock/' })).toBe('b2:raw/film');

  expect(getRcloneParent({ base: 'b2:raw' })).toBe('b2:');

  expect(getRcloneParent({ base: 'b2:' })).toBe(null);

  expect(getRcloneParent({ base: ':sftp:/mnt/wd' })).toBe(':sftp:/mnt');

  expect(getRcloneParent({ base: ':sftp:/ferrydock' })).toBe(':sftp:/');

  expect(getRcloneParent({ base: ':sftp:/' })).toBe(null);
});
