import { platform, userInfo } from 'node:os';

// Where external disks are mounted on this machine: macOS under /Volumes, Linux desktops under
// /media/<user> or /run/media/<user>, servers usually under /mnt.
export const getDefaultVolumeRoots = () => {
  if (platform() === 'darwin') {
    return ['/Volumes'];
  }

  const { username } = userInfo();

  return [`/media/${username}`, `/run/media/${username}`, '/media', '/mnt'];
};
