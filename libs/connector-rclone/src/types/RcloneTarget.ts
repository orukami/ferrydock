// A dock directory as rclone is told about it.
export type RcloneTarget = {
  // `b2:raw/ferrydock` or `:sftp:/mnt/wd/ferrydock`; paths of files are appended to it.
  base: string;
  // Options every call needs to reach it.
  options: string[];
  // For messages: `nuc:/mnt/wd/ferrydock`.
  location: string;
};
