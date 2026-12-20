import { mkdirSync, mkdtempSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { findLocalRemoteDir } from './findLocalRemoteDir';

test('Should find the disk by its marker after it mounts under another name', () => {
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'WD_4TB', 'dock'), { recursive: true });
  writeFileSync(join(volumeRoot, 'WD_4TB', 'dock', '.ferrydock-remote.json'), JSON.stringify({ version: 1, id: 'disk-1', name: 'wd', createdAt: '2026-12-20T14:00:00.000+01:00' }));
  mkdirSync(join(volumeRoot, 'Other', 'dock'), { recursive: true });
  writeFileSync(join(volumeRoot, 'Other', 'dock', '.ferrydock-remote.json'), JSON.stringify({ version: 1, id: 'disk-2', name: 'other', createdAt: '2026-12-20T14:00:00.000+01:00' }));

  expect(findLocalRemoteDir({ remote: { id: 'disk-1', path: join(volumeRoot, 'WD_4TB', 'dock') }, volumeRoots: [volumeRoot] })).toBe(join(volumeRoot, 'WD_4TB', 'dock'));

  renameSync(join(volumeRoot, 'WD_4TB'), join(volumeRoot, 'WD_4TB 1'));

  expect(findLocalRemoteDir({ remote: { id: 'disk-1', path: join(volumeRoot, 'WD_4TB', 'dock') }, volumeRoots: [volumeRoot] })).toBe(join(volumeRoot, 'WD_4TB 1', 'dock'));

  expect(findLocalRemoteDir({ remote: { id: 'disk-3', path: join(volumeRoot, 'WD_4TB', 'dock') }, volumeRoots: [volumeRoot] })).toBeNull();
});
