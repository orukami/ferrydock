// A file a commit would add to git although it should go through ferrydock.
export type CheckViolation = {
  path: string;
  // `track`: it matches a glob in `track`. `size`: it is over `maxGitFileSizeMb`.
  reason: 'track' | 'size';
  size: number;
};
