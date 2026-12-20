import { StatusFile } from './StatusFile';
import { StatusRemote } from './StatusRemote';
import { UndockedFile } from './UndockedFile';

export type StatusResult = {
  minCopies: number;
  remotes: StatusRemote[];
  files: StatusFile[];
  // Files matching `track` that have no pointer yet; `add` without paths docks them.
  undocked: UndockedFile[];
  // Files matching `track` that git tracks (Git LFS too); `add` refuses them until they leave git.
  trackedByGit: UndockedFile[];
  // Git LFS pointers matching `track` whose file was never pulled; `add` skips them.
  lfsPointers: UndockedFile[];
};
