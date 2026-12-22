import { z } from 'zod';
import { constants } from '../constants';
import { getRclonePathProblem } from '../utils/getRclonePathProblem';

export const rcloneRemoteSchema = z
  .object({
    type: z.literal('rclone'),
    id: z.string().min(1).describe('The id written in the marker file inside the dock directory.'),
    path: z.string().min(1).describe('`<remote>:<dir>` with a remote from `rclone config` (`b2:raw/ferrydock`), or an absolute path on the `ssh` host.'),
    ssh: z.string().regex(constants.SSH_HOST_PATTERN, 'Use a host or an alias from ~/.ssh/config.').optional().describe('Reach the dock directory over ssh on this host; needs no `rclone config`.'),
  })
  .superRefine(({ path, ssh }, context) => {
    const problem = getRclonePathProblem({ path, ssh });

    if (problem) {
      context.addIssue({ code: 'custom', path: ['path'], message: problem });
    }
  });
