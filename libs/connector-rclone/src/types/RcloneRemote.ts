import { z } from 'zod';
import { rcloneRemoteSchema } from '../schemas/rcloneRemoteSchema';

export type RcloneRemote = z.infer<typeof rcloneRemoteSchema>;
