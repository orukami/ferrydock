import { readJsonFile } from 'ferrydock/core';
import { existsSync } from 'node:fs';
import { projectsSchema } from '../schemas/projectsSchema';

export type ReadProjectsArgs = {
  projectsPath: string;
};

// No file yet means no project was registered on this machine.
export const readProjects = ({ projectsPath }: ReadProjectsArgs) => {
  if (!existsSync(projectsPath)) {
    return [];
  }

  return readJsonFile({ path: projectsPath, schema: projectsSchema }).projects;
};
