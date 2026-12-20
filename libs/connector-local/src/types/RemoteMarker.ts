import { z } from 'zod';
import { remoteMarkerSchema } from '../schemas/remoteMarkerSchema';

export type RemoteMarker = z.infer<typeof remoteMarkerSchema>;
