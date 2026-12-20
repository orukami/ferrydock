import { z } from 'zod';
import { constants } from '../constants';
import { mediaInfoSchema } from './mediaInfoSchema';
import { pointerLocationSchema } from './pointerLocationSchema';

// `<file>.ferrydock.pointer.json` next to each docked file, committed in its place.
export const pointerSchema = z.object({
  version: z.literal(constants.POINTER_VERSION),
  size: z.number().int().nonnegative(),
  fingerprint: z.string().min(1),
  addedAt: z.string(),
  media: mediaInfoSchema.optional(),
  locations: z.record(z.string(), pointerLocationSchema),
});
