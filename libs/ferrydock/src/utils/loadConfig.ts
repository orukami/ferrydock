import { readJsonFile } from 'ferrydock/core';
import { join } from 'node:path';
import { z } from 'zod';
import { constants } from '../constants';
import { loadConnectors } from './loadConnectors';
import { configSchema } from '../schemas/configSchema';

export type LoadConfigArgs = {
  rootDir: string;
};

// Reads ferrydock.config.json, loads the connectors it lists and checks every remote against the schema
// of its connector, so a typo in a remote fails here, naming the remote, and not halfway through a copy.
export const loadConfig = async ({ rootDir }: LoadConfigArgs) => {
  const configPath = join(rootDir, constants.CONFIG_NAME);
  const config = readJsonFile({ path: configPath, schema: configSchema });
  const connectors = await loadConnectors({ rootDir, specifiers: config.connectors });

  for (const [name, remote] of Object.entries(config.remotes)) {
    const connector = connectors.get(remote.type);

    if (!connector) {
      throw new Error(`${configPath}: remote "${name}" has the unknown type "${remote.type}". Known: ${[...connectors.keys()].sort().join(', ')}.`);
    }

    const parsed = connector.schema.safeParse(remote);

    if (!parsed.success) {
      throw new Error(`${configPath}: remote "${name}" is not valid:\n${z.prettifyError(parsed.error)}`);
    }
  }

  return { config, connectors };
};
