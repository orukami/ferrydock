import { z } from 'zod';
import { constants } from '../constants';

// `<config home>/ferrydock/projects.json`: the repository roots `global sync` goes through, absolute paths.
export const projectsSchema = z.object({
  version: z.literal(constants.PROJECTS_VERSION),
  projects: z.array(z.string().min(1)).default([]),
});
