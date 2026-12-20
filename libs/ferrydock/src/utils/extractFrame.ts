import { runTool } from './runTool';

export type ExtractFrameArgs = {
  path: string;
  // Where in the clip, in seconds.
  atSeconds: number;
  widthPx: number;
};

// One frame as PNG bytes. `-ss` before `-i` makes ffmpeg jump through the index to the nearest keyframe and
// decode only from there, so a frame from minute 28 of a 100 GB 4K file costs a few megabytes of reading,
// not the whole file. Empty when the clip has no frame at that time.
export const extractFrame = ({ path, atSeconds, widthPx }: ExtractFrameArgs) => {
  return runTool({
    command: 'ffmpeg',
    args: ['-v', 'error', '-nostdin', '-ss', atSeconds.toFixed(3), '-i', path, '-frames:v', '1', '-vf', `scale=${widthPx}:-2`, '-f', 'image2pipe', '-c:v', 'png', '-'],
  });
};
