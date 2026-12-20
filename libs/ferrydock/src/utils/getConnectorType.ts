import type { ConnectorDefinition } from 'ferrydock/core';

export type GetConnectorTypeArgs = {
  connector: ConnectorDefinition;
};

export const getConnectorType = ({ connector }: GetConnectorTypeArgs) => {
  return connector.schema.shape.type.value;
};
