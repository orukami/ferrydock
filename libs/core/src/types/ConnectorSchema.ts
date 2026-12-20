import { z } from 'zod';

// The schema of one connector's remote settings: an object whose `type` literal is the name a remote in
// `ferrydock.config.json` uses, so the schemas of all connectors form one discriminated union.
export type ConnectorSchema = z.ZodObject<{ type: z.ZodLiteral<string> }>;
