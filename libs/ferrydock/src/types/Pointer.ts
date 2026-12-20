import { z } from 'zod';
import { pointerSchema } from '../schemas/pointerSchema';

export type Pointer = z.infer<typeof pointerSchema>;
