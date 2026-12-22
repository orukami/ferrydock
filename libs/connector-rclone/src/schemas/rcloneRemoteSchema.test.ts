import { expect, test } from 'vitest';
import { rcloneRemoteSchema } from './rcloneRemoteSchema';

test('Should accept a configured rclone remote and an absolute path on an ssh host', () => {
  expect(rcloneRemoteSchema.safeParse({ type: 'rclone', id: 'x', path: 'b2:raw/ferrydock' }).success).toBe(true);

  expect(rcloneRemoteSchema.safeParse({ type: 'rclone', id: 'x', path: '/mnt/wd/ferrydock', ssh: 'user@nuc' }).success).toBe(true);
});

test('Should refuse connection strings, plain paths and an ssh host that is an option', () => {
  expect(rcloneRemoteSchema.safeParse({ type: 'rclone', id: 'x', path: ':s3,access_key_id=AK:raw' }).success).toBe(false);

  expect(rcloneRemoteSchema.safeParse({ type: 'rclone', id: 'x', path: 'nas,pass=secret:raw' }).success).toBe(false);

  expect(rcloneRemoteSchema.safeParse({ type: 'rclone', id: 'x', path: '/Volumes/WD/dock' }).success).toBe(false);

  expect(rcloneRemoteSchema.safeParse({ type: 'rclone', id: 'x', path: 'dock', ssh: 'nuc' }).success).toBe(false);

  expect(rcloneRemoteSchema.safeParse({ type: 'rclone', id: 'x', path: '/dock', ssh: '-oProxyCommand=evil' }).success).toBe(false);

  expect(rcloneRemoteSchema.safeParse({ type: 'rclone', id: 'x', path: '/dock', ssh: 'nuc -oProxyCommand=evil' }).success).toBe(false);
});
