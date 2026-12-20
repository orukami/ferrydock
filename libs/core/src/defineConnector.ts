import type { ConnectorDefinition } from './types/ConnectorDefinition';
import type { ConnectorSchema } from './types/ConnectorSchema';

// Declares a connector. It only returns the definition, typed so that `connect` gets the parsed settings of
// the schema; the built-in connectors are written with it too.
export const defineConnector = <Schema extends ConnectorSchema>(definition: ConnectorDefinition<Schema>) => {
  return definition;
};
