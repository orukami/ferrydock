import { getErrorMessage } from 'ferrydock/core';
import { LoadedConfig } from '../types/LoadedConfig';
import { ResolvedRemote } from '../types/ResolvedRemote';
import type { ConnectorContext } from 'ferrydock/core';

export type ResolveRemoteArgs = {
  loaded: LoadedConfig;
  name: string;
  context: ConnectorContext;
};

// Asks the remote's connector whether it is reachable now. A connector that throws counts as unavailable
// with its message, so one broken remote never stops a command that can use the others.
// Annotated: the inferred return type would widen `status` to `string` and lose the union.
export const resolveRemote = async ({ loaded, name, context }: ResolveRemoteArgs): Promise<ResolvedRemote> => {
  const remote = loaded.config.remotes[name];
  const connector = remote ? loaded.connectors.get(remote.type) : undefined;

  if (!remote || !connector) {
    return { name, primary: false, status: 'unavailable', reason: 'not defined in the config' };
  }

  try {
    const result = await connector.connect({ name, params: connector.schema.parse(remote), context });

    return result.status === 'available'
      ? { name, primary: remote.primary, status: 'available', connection: result.connection }
      : { name, primary: remote.primary, status: 'unavailable', reason: result.reason };
  } catch (error) {
    return { name, primary: remote.primary, status: 'unavailable', reason: getErrorMessage({ error }) };
  }
};
