import { z } from 'zod';

export const pointerLocationSchema = z.object({
  path: z.string().min(1).describe("Path of the copy inside the remote's dock directory."),
  copiedAt: z.string().describe('When the copy was written and verified, ISO 8601.'),
});
