import { z } from 'zod';
import type { ConnectorContext } from './ConnectorContext';
import type { ConnectorSchema } from './ConnectorSchema';
import type { ConnectResult } from './ConnectResult';

// One kind of remote: the schema of its settings in ferrydock.config.json, how to reach it, and optionally
// what `ferrydock remote add` does before the remote is saved.
export type ConnectorDefinition<Schema extends ConnectorSchema = ConnectorSchema> = {
  schema: Schema;
  // Methods rather than function properties: methods are checked bivariantly, so a definition for one
  // connector fits into a list of definitions for all of them.
  // Whether the remote is reachable now, and the connection when it is. Never throws for an unplugged
  // disk or an offline host; that is `unavailable` with a reason the user can act on.
  connect(args: { name: string; params: z.output<Schema>; context: ConnectorContext }): Promise<ConnectResult>;
  // Turns what the user gave `remote add` (`path=/Volumes/WD/ferrydock`) into the settings to save, and
  // prepares the remote (the local connector writes its marker file). Without it, the input is saved as is.
  // `remotes` are the ones already configured, to refuse the same disk under a second name.
  setup?(args: { name: string; input: Record<string, string>; context: ConnectorContext; remotes: Record<string, unknown> }): Promise<z.input<Schema>>;
};
