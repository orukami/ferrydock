import { writeJsonAtomic } from 'ferrydock/core';
import { constants } from '../constants';
import { readProjects } from './readProjects';

export type RegisterProjectArgs = {
  projectsPath: string;
  rootDir: string;
};

// Adds the repository root to the projects `global sync` goes through; a root already there is left alone,
// so the file is written only the first time a command runs in a repository.
export const registerProject = ({ projectsPath, rootDir }: RegisterProjectArgs) => {
  const projects = readProjects({ projectsPath });

  if (projects.includes(rootDir)) {
    return false;
  }

  writeJsonAtomic({ path: projectsPath, value: { version: constants.PROJECTS_VERSION, projects: [...projects, rootDir].sort() } });

  return true;
};
