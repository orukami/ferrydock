import { writeJsonAtomic } from 'ferrydock/core';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { constants } from '../constants';
import { configSchema } from '../schemas/configSchema';
import { nameSchema } from '../schemas/nameSchema';
import { getRepositoryName } from '../utils/getRepositoryName';
import { updateGitignore } from '../utils/updateGitignore';

export type RunInitArgs = {
  rootDir: string;
  // Folder name on the remotes; defaults to the repository's name (from origin), the same in every worktree.
  project?: string;
  minCopies?: number;
};

// Creates `ferrydock.config.json` with no remotes yet and the managed block in .gitignore.
export const runInit = ({ rootDir, project, minCopies }: RunInitArgs) => {
  const configPath = join(rootDir, constants.CONFIG_NAME);

  if (existsSync(configPath)) {
    throw new Error(`${configPath} already exists.`);
  }

  const projectName = project ?? getRepositoryName({ rootDir });
  const parsedProject = nameSchema.safeParse(projectName);

  if (!parsedProject.success) {
    throw new Error(`"${projectName}" cannot be a project name. ${parsedProject.error.issues[0]?.message ?? ''} Pass --project <name>.`);
  }

  // Parsed, so the file spells out every default (the preview settings too) where the user can change it.
  const config = configSchema.parse({ version: constants.CONFIG_VERSION, project: parsedProject.data, minCopies: minCopies ?? constants.DEFAULT_MIN_COPIES });

  writeJsonAtomic({ path: configPath, value: config });
  updateGitignore({ rootDir, repoPaths: [] });

  return { configPath, config };
};
