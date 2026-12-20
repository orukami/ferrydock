import { loadConfig } from '../utils/loadConfig';

// The config and the connectors of one run, as every command gets them.
export type LoadedConfig = Awaited<ReturnType<typeof loadConfig>>;
