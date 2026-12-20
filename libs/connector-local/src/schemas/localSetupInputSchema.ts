import { z } from 'zod';

// What `ferrydock remote add <name> <path>` gives the local connector.
export const localSetupInputSchema = z.object({
  path: z.string().min(1),
});
