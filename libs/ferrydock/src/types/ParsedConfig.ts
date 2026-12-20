import { z } from 'zod';
import { configSchema } from '../schemas/configSchema';

// The config after defaults are filled in, as the commands use it.
export type ParsedConfig = z.output<typeof configSchema>;
