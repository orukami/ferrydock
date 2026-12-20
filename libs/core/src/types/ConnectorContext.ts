export type ConnectorContext = {
  // The repository root, where ferrydock.config.json lives.
  rootDir: string;
  // Directories disks are mounted in on this machine (`/Volumes`, `/media/<user>`, `/mnt`), for connectors
  // that find a disk wherever it is mounted.
  volumeRoots: string[];
};
