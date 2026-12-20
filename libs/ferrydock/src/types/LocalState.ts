// `present`: the file is in the working copy and matches its pointer. `modified`: it is there but differs.
// `missing`: only the pointer is there (dropped, or never fetched on this machine).
export type LocalState = 'present' | 'modified' | 'missing';
