import { z } from 'zod';
import { constants } from '../constants';
import { nameSchema } from './nameSchema';
import { previewSettingsSchema } from './previewSettingsSchema';
import { remoteEntrySchema } from './remoteEntrySchema';

// `ferrydock.config.json` in the repository root, committed. Says where files can be docked and how many
// copies each one needs before it may leave the working copy; no passwords.
export const configSchema = z.object({
  $schema: z.string().optional(),
  version: z.literal(constants.CONFIG_VERSION),
  project: nameSchema.describe("Folder on every remote that holds this repository's files: <dock directory>/<project>/<path in the repository>."),
  minCopies: z.number().int().min(1).default(constants.DEFAULT_MIN_COPIES).describe('Verified copies on remotes a file needs before `drop` removes it locally.'),
  preview: previewSettingsSchema.prefault({}).describe('The contact sheet `add` writes next to each video as <file>.ferrydock.preview.jpg.'),
  track: z
    .array(z.string().min(1))
    .default([])
    .describe(
      'Globs relative to the repository root (`footage/**/*.{mov,braw}`) of the files ferrydock looks after: `add` without paths docks the matching ones that have no pointer yet, and `status` lists them as not docked.',
    ),
  maxGitFileSizeMb: z.number().positive().optional().describe('`ferrydock check` (the pre-commit hook) also refuses a new file larger than this many megabytes, even one that `track` does not cover.'),
  connectors: z
    .array(z.string())
    .default([])
    .describe('Modules with custom connectors (a path relative to the repository root or a package name); every connector they export is added, replacing a built-in one of the same type.'),
  remotes: z.record(nameSchema, remoteEntrySchema).default({}).describe('Where files can be docked, by name. Each remote is checked against the schema of its connector.'),
});
