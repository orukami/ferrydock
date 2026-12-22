export type RcloneErrorArgs = {
  message: string;
  exitCode: number | null;
};

// rclone ran and failed. Carries the exit code, because "not found" is told apart by it, not by the text.
export class RcloneError extends Error {
  readonly exitCode: number | null;

  constructor({ message, exitCode }: RcloneErrorArgs) {
    super(message);
    this.name = 'RcloneError';
    this.exitCode = exitCode;
  }
}
