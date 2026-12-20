import { randomBytes } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { computeFingerprint } from './computeFingerprint';

test('Should give the same fingerprint to the same content and another to a change in a sample', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const content = randomBytes(13 * 1024 * 1024);
  const changed = Buffer.from(content);

  changed[Math.floor(content.length / 2)] ^= 0xff;
  writeFileSync(join(dir, 'first.braw'), content);
  writeFileSync(join(dir, 'second.braw'), content);
  writeFileSync(join(dir, 'changed.braw'), changed);

  const first = await computeFingerprint({ path: join(dir, 'first.braw') });

  expect(first.size).toBe(13 * 1024 * 1024);

  expect(first.fingerprint).toMatch(/^fp1:[0-9a-f]{64}$/);

  expect(await computeFingerprint({ path: join(dir, 'second.braw') })).toEqual(first);

  expect((await computeFingerprint({ path: join(dir, 'changed.braw') })).fingerprint).not.toBe(first.fingerprint);
});

test('Should hash a small file whole', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ferrydock-'));

  writeFileSync(join(dir, 'a.txt'), 'hello');
  writeFileSync(join(dir, 'b.txt'), 'hellp');

  expect((await computeFingerprint({ path: join(dir, 'a.txt') })).fingerprint).not.toBe((await computeFingerprint({ path: join(dir, 'b.txt') })).fingerprint);
});
