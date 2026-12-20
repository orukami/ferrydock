export type IsConnectorDefinitionArgs = {
  value: unknown;
};

// Whether a module export is a connector: what `defineConnector` returns, a zod object schema with a
// literal `type` and a `connect` function. Checked by shape, not `instanceof`, because a connector package
// brings its own copy of zod. Other exports of the module (helpers, types) are ignored.
export const isConnectorDefinition = ({ value }: IsConnectorDefinitionArgs) => {
  if (typeof value !== 'object' || value === null || !('schema' in value) || !('connect' in value) || typeof value.connect !== 'function') {
    return false;
  }

  const schema: unknown = value.schema;

  return (
    typeof schema === 'object' &&
    schema !== null &&
    'safeParse' in schema &&
    typeof schema.safeParse === 'function' &&
    'shape' in schema &&
    typeof schema.shape === 'object' &&
    schema.shape !== null &&
    'type' in schema.shape &&
    typeof schema.shape.type === 'object' &&
    schema.shape.type !== null &&
    'value' in schema.shape.type &&
    typeof schema.shape.type.value === 'string'
  );
};
