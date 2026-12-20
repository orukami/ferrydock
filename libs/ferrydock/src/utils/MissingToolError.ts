// ffmpeg or ffprobe is not installed. A class, not a message check: ffprobe's own errors say "not found"
// too ("moov atom not found"), and those mean the file is not a video, not that the tool is missing.
export class MissingToolError extends Error {
  constructor({ command }: { command: string }) {
    super(`${command} not found; install it (brew install ffmpeg / apt install ffmpeg) for previews.`);
    this.name = 'MissingToolError';
  }
}
