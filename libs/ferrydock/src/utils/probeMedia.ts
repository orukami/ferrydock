import { MissingToolError } from './MissingToolError';
import { runTool } from './runTool';
import { ffprobeOutputSchema } from '../schemas/ffprobeOutputSchema';

export type ProbeMediaArgs = {
  path: string;
};

// The first real video stream of a file (cover art inside audio files does not count), or null when ffmpeg
// cannot read the file as video at all.
export const probeMedia = async ({ path }: ProbeMediaArgs) => {
  let stdout: Buffer;

  try {
    stdout = await runTool({ command: 'ffprobe', args: ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', '--', path] });
  } catch (error) {
    if (error instanceof MissingToolError) {
      throw error;
    }

    return null;
  }

  const probe = ffprobeOutputSchema.parse(JSON.parse(stdout.toString('utf8')));
  const stream = probe.streams.find((candidate) => candidate.codec_type === 'video' && !candidate.disposition?.attached_pic && candidate.width && candidate.height);

  if (!stream?.width || !stream.height) {
    return null;
  }

  const duration = Number(stream.duration ?? probe.format?.duration);

  return {
    // Still images report no duration (or a single frame's); they get one tile.
    durationSeconds: Number.isFinite(duration) && duration > 0 ? duration : undefined,
    width: stream.width,
    height: stream.height,
    codec: stream.codec_name ?? 'unknown',
  };
};
