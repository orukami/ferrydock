import { z } from 'zod';
import { mediaInfoSchema } from '../schemas/mediaInfoSchema';

export type MediaInfo = z.infer<typeof mediaInfoSchema>;
