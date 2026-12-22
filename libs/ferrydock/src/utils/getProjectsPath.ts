import { join } from 'node:path';
import { constants } from '../constants';

export type GetProjectsPathArgs = {
  // `$XDG_CONFIG_HOME`, or `~/.config` without it; the CLI reads the environment.
  configHome: string;
};

export const getProjectsPath = ({ configHome }: GetProjectsPathArgs) => {
  return join(configHome, constants.GLOBAL_DIR_NAME, constants.PROJECTS_FILE_NAME);
};
