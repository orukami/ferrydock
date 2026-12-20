import { z } from 'zod';

export const localRemoteSchema = z.object({
  type: z.literal('local'),
  id: z.string().min(1).describe('The id written in the marker file inside the dock directory; identifies the disk wherever it is mounted.'),
  path: z.string().startsWith('/').describe('Absolute path of the dock directory where the disk was last seen, e.g. /Volumes/WD_4TB/ferrydock.'),
});
