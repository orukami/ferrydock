import type { Connection } from './Connection';

export type ConnectResult = { status: 'available'; connection: Connection } | { status: 'unavailable'; reason: string };
