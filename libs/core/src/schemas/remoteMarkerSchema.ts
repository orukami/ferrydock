import { z } from 'zod';
import { constants } from '../constants';

export const remoteMarkerSchema = z.object({
  version: z.literal(constants.REMOTE_MARKER_VERSION),
  id: z.string().min(1),
  name: z.string(),
  createdAt: z.string(),
});
