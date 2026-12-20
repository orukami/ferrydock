export type DropFileResult = { path: string; status: 'dropped'; verifiedOn: string[] } | { path: string; status: 'absent' } | { path: string; status: 'failed'; verifiedOn: string[]; error: string };
