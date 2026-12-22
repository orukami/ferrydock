// No remote of the repository is connected. A class, not a message check: `global sync` skips such a
// repository quietly, because most disks are unplugged most of the time, while any other error is a failure.
export class NoRemoteConnectedError extends Error {
  constructor({ reasons }: { reasons: string[] }) {
    super(`No remote is connected:\n${reasons.join('\n')}`);
    this.name = 'NoRemoteConnectedError';
  }
}
