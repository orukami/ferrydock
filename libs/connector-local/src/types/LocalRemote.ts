import { z } from 'zod';
import { localRemoteSchema } from '../schemas/localRemoteSchema';

export type LocalRemote = z.infer<typeof localRemoteSchema>;
