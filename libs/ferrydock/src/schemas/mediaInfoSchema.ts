import { z } from 'zod';

// What ffprobe says about a video, kept in the pointer so `status` and git show it with every disk unplugged.
export const mediaInfoSchema = z.object({
  durationSeconds: z.number().nonnegative().optional(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  codec: z.string(),
});
