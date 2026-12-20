import { getErrorMessage } from 'ferrydock/core';
import { createJiti } from 'jiti';
import { join, resolve } from 'node:path';
import { builtinConnectors } from '../builtinConnectors';
import { constants } from '../constants';
import { getConnectorType } from './getConnectorType';
import { isConnectorDefinition } from './isConnectorDefinition';
import type { ConnectorDefinition } from 'ferrydock/core';

export type LoadConnectorsArgs = {
  rootDir: string;
  // From the config's `connectors`: `./connectors/s3Connector.ts` or a package name.
  specifiers: string[];
};

// The connectors of a run, keyed by `type`: the built-in ones, then every connector the listed modules
// export, which replace a built-in one of the same type. jiti runs TypeScript without a build step, so a
// connector written in the repository stays a `.ts` file.
export const loadConnectors = async ({ rootDir, specifiers }: LoadConnectorsArgs) => {
  const connectors = new Map<string, ConnectorDefinition>();

  for (const connector of builtinConnectors) {
    connectors.set(getConnectorType({ connector }), connector);
  }

  if (specifiers.length === 0) {
    return connectors;
  }

  const jiti = createJiti(join(rootDir, constants.CONFIG_NAME));

  for (const specifier of specifiers) {
    let moduleExports: Record<string, unknown>;

    try {
      moduleExports = await jiti.import(specifier.startsWith('.') ? resolve(rootDir, specifier) : specifier);
    } catch (error) {
      throw new Error(`Cannot load the connector module "${specifier}": ${getErrorMessage({ error })}`);
    }

    const found = Object.values(moduleExports).filter((value): value is ConnectorDefinition => isConnectorDefinition({ value }));

    if (found.length === 0) {
      throw new Error(`"${specifier}" exports no connector; export what defineConnector() from ferrydock/core returns.`);
    }

    for (const connector of found) {
      connectors.set(getConnectorType({ connector }), connector);
    }
  }

  return connectors;
};
