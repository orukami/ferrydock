import { expect, test } from 'vitest';
import { formatStatus } from './formatStatus';

test('Should name the first three skipped files and all of them with verbose', () => {
  const status = {
    minCopies: 2,
    remotes: [],
    files: [],
    undocked: [],
    trackedByGit: ['a', 'b', 'c', 'd', 'e'].map((name) => ({ path: `footage/${name}.mov`, size: 133 })),
    lfsPointers: [],
  };

  expect(formatStatus({ status }).filter((line) => line.startsWith('  - ') || line.startsWith('  …'))).toEqual([
    '  - footage/a.mov',
    '  - footage/b.mov',
    '  - footage/c.mov',
    '  … and 2 more (ferrydock status --verbose)',
  ]);

  expect(formatStatus({ status, verbose: true }).filter((line) => line.startsWith('  - '))).toHaveLength(5);

  expect(formatStatus({ status }).at(-1)).toBe('0 files, 0 short of copies, 0 only as pointers, 0 changed locally, 5 tracked by git.');
});
