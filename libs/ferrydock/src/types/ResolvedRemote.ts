import type { Connection } from 'ferrydock/core';

// A remote as a command sees it right now: connected, with the connection, or not, with the reason.
export type ResolvedRemote = { name: string; primary: boolean; status: 'available'; connection: Connection } | { name: string; primary: boolean; status: 'unavailable'; reason: string };
