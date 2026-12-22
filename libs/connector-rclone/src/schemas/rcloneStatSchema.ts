import { z } from 'zod';

// The part of `rclone lsjson --stat` ferrydock reads.
export const rcloneStatSchema = z.object({
  Size: z.number(),
  IsDir: z.boolean(),
});
