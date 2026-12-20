import { StatusFile } from './StatusFile';
import { StatusRemote } from './StatusRemote';

export type StatusResult = {
  minCopies: number;
  remotes: StatusRemote[];
  files: StatusFile[];
};
