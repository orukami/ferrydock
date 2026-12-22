import { expect, test } from 'vitest';
import { getRcloneFailureReason } from './getRcloneFailureReason';

test('Should say why rclone failed and never blame the missing config', () => {
  const notice = '2026/12/22 12:08:20 NOTICE: Config file "/home/me/.config/rclone/rclone.conf" not found - using defaults\n';

  expect(getRcloneFailureReason({ stderr: `${notice}2026/12/22 12:08:21 NOTICE: Failed to copyto: permission denied\n`, exitCode: 1 })).toBe('Failed to copyto: permission denied');

  expect(getRcloneFailureReason({ stderr: `2026/12/22 12:08:21 ERROR : disk full\n${notice}`, exitCode: 1 })).toBe('disk full');

  expect(getRcloneFailureReason({ stderr: notice, exitCode: 7 })).toBe('failed with exit code 7');

  expect(getRcloneFailureReason({ stderr: notice, exitCode: null, signal: 'SIGTERM' })).toBe('ended by SIGTERM before it finished');
});
