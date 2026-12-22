import { expect, test } from 'vitest';
import { getRcloneTarget } from './getRcloneTarget';

test('Should reach an ssh host through one shared connection of the system ssh and a configured remote as it is', () => {
  expect(getRcloneTarget({ remote: { path: '/mnt/wd/ferrydock', ssh: 'nuc' }, platform: 'darwin' })).toEqual({
    base: ':sftp:/mnt/wd/ferrydock',
    options: [
      '--sftp-ssh',
      'ssh -o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=15 -o ControlMaster=auto -o ControlPath=~/.ssh/ferrydock-%C -o ControlPersist=60 nuc',
      '--sftp-known-hosts-file',
      'none',
    ],
    location: 'nuc:/mnt/wd/ferrydock',
  });

  expect(getRcloneTarget({ remote: { path: 'b2:raw/ferrydock' }, platform: 'darwin' })).toEqual({ base: 'b2:raw/ferrydock', options: [], location: 'b2:raw/ferrydock' });
});

test('Should not share the ssh connection on Windows', () => {
  expect(getRcloneTarget({ remote: { path: '/mnt/wd/ferrydock', ssh: 'nuc' }, platform: 'win32' }).options).toEqual([
    '--sftp-ssh',
    'ssh -o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=15 nuc',
    '--sftp-known-hosts-file',
    'none',
  ]);
});
