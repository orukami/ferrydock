export type EscapeGitignorePathArgs = {
  repoPath: string;
};

// One exact file as a .gitignore line: anchored to the root with `/`, and the characters git reads as
// patterns (`*`, `?`, `[`, `\`, a leading `!` or `#`, trailing spaces) escaped, so `Take [2].mov` ignores
// exactly that file.
export const escapeGitignorePath = ({ repoPath }: EscapeGitignorePathArgs) => {
  return `/${repoPath.replace(/[\\*?[\]!#]/g, (character) => `\\${character}`).replace(/ $/, '\\ ')}`;
};
