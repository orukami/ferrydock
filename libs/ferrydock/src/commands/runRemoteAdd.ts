import { writeJsonAtomic } from 'ferrydock/core';
import { basename, join } from 'node:path';
import { z } from 'zod';
import { constants } from '../constants';
import { nameSchema } from '../schemas/nameSchema';
import { Log } from '../types/Log';
import { RemoteInput } from '../types/RemoteInput';
import { loadConfig } from '../utils/loadConfig';

export type RunRemoteAddArgs = {
  rootDir: string;
  name: string;
  remote: RemoteInput;
  // Whether `add` copies here. Default: true for the first remote, false for the rest.
  primary?: boolean;
  volumeRoots?: string[];
  log?: Log;
};

// Adds a remote to the config. Its connector's `setup` turns what the user typed into the settings to save
// and prepares the remote (the local connector writes its marker file); the result is checked against the
// connector's schema before anything is written to the config.
export const runRemoteAdd = async ({ rootDir, name, remote, volumeRoots = [], log = () => undefined, ...args }: RunRemoteAddArgs) => {
  const loaded = await loadConfig({ rootDir });
  const parsedName = nameSchema.safeParse(name);

  if (!parsedName.success) {
    throw new Error(`"${name}" cannot be a remote name. ${parsedName.error.issues[0]?.message ?? ''}`);
  }

  if (loaded.config.remotes[name]) {
    throw new Error(`A remote named "${name}" already exists.`);
  }

  const { type, ...input } = remote;
  const connector = loaded.connectors.get(type);

  if (!connector) {
    throw new Error(`Unknown remote type "${type}". Known: ${[...loaded.connectors.keys()].sort().join(', ')}.`);
  }

  const settings = connector.setup ? await connector.setup({ name, input, context: { rootDir, volumeRoots }, remotes: loaded.config.remotes }) : { type, ...input };
  const parsed = connector.schema.safeParse(settings);

  if (!parsed.success) {
    throw new Error(`The remote "${name}" is not valid:\n${z.prettifyError(parsed.error)}`);
  }

  const entry = { ...parsed.data, primary: args.primary ?? !Object.values(loaded.config.remotes).some((other) => other.primary) };

  writeJsonAtomic({ path: join(rootDir, constants.CONFIG_NAME), value: { ...loaded.config, remotes: { ...loaded.config.remotes, [name]: entry } } });

  // A remote is the root for every project; each one gets its own folder under it.
  if ('path' in entry && typeof entry.path === 'string' && basename(entry.path) === loaded.config.project) {
    log(`Note: files will go to ${entry.path}/${loaded.config.project}/…; a remote holds every project, each in its own folder, so it usually points at the folder above.`);
  }

  return entry;
};
