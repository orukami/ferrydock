// A file a commit would add to git although it should go through ferrydock.
export type CheckViolation = {
  path: string;
  // `track`: it matches a glob in `track`. `docked`: it has a pointer next to it. `size`: it is over
  // `maxGitFileSizeMb`.
  reason: 'track' | 'docked' | 'size';
  size: number;
};
