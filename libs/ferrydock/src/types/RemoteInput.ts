// What `remote add` is given: the connector type and the settings the user typed (`path=/Volumes/WD`).
// The connector's `setup` turns them into the remote it saves.
export type RemoteInput = { type: string } & Record<string, string>;
