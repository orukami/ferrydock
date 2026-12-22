import { z } from 'zod';

// One remote in the config as ferrydock itself reads it: the connector `type` and whether `add` copies
// there. The connector's own settings are kept as they are and checked by the connector's schema when
// the config is loaded.
export const remoteEntrySchema = z.looseObject({
  type: z.string().min(1).describe('The connector: `local`, `rclone` or one from `connectors`.'),
  primary: z.boolean().default(false).describe('`add` copies new files here; other remotes are only filled up by `sync`.'),
});
