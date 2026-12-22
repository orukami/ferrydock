import { z } from 'zod';

// What `ferrydock remote add <name> --type rclone …` gives the connector. Strict, so a misspelled setting
// is reported instead of ignored; the values are checked by `rcloneRemoteSchema`.
export const rcloneSetupInputSchema = z.strictObject({
  path: z.string().min(1),
  ssh: z.string().min(1).optional(),
});
