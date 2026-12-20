import { StatusFile } from './StatusFile';
import { StatusRemote } from './StatusRemote';
import { UndockedFile } from './UndockedFile';

export type StatusResult = {
  minCopies: number;
  remotes: StatusRemote[];
  files: StatusFile[];
  // Files matching `track` that have no pointer yet; `add` without paths docks them.
  undocked: UndockedFile[];
};
