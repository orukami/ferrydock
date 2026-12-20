export type GetFileResult = { path: string; status: 'restored'; from: string } | { path: string; status: 'present' } | { path: string; status: 'failed'; error: string };
