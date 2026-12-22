import { z } from 'zod';
import type { remoteMarkerSchema } from '../schemas/remoteMarkerSchema';

export type RemoteMarker = z.infer<typeof remoteMarkerSchema>;
