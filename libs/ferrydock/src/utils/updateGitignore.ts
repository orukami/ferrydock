import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constants } from '../constants';
import { escapeGitignorePath } from './escapeGitignorePath';

export type UpdateGitignoreArgs = {
  rootDir: string;
  // Repository paths of docked files to add to the managed block.
  repoPaths: string[];
};

// Keeps one block in the root .gitignore with every docked file by its exact path, sorted, and leaves the
// rest of the file alone. Exact paths ignore only what is really docked: a script or a LUT next to the
// clips stays visible to git.
export const updateGitignore = ({ rootDir, repoPaths }: UpdateGitignoreArgs) => {
  const gitignorePath = join(rootDir, constants.GITIGNORE_NAME);
  const content = existsSync(gitignorePath) ? readFileSync(gitignorePath, 'utf8') : '';
  const start = content.indexOf(constants.GITIGNORE_BLOCK_START);
  const end = content.indexOf(constants.GITIGNORE_BLOCK_END, start);
  const hasBlock = start !== -1 && end !== -1;
  const blockLines = hasBlock
    ? content
        .slice(start + constants.GITIGNORE_BLOCK_START.length, end)
        .split('\n')
        .filter((line) => line.trim() !== '')
    : [];
  const lines = [...new Set([...blockLines, ...repoPaths.map((repoPath) => escapeGitignorePath({ repoPath }))])].sort();
  const block = [constants.GITIGNORE_BLOCK_START, ...lines, constants.GITIGNORE_BLOCK_END].join('\n');

  if (hasBlock) {
    writeFileSync(gitignorePath, `${content.slice(0, start)}${block}${content.slice(end + constants.GITIGNORE_BLOCK_END.length)}`);

    return;
  }

  // One blank line between the existing rules and the block.
  const trimmed = content.trimEnd();

  writeFileSync(gitignorePath, trimmed === '' ? `${block}\n` : `${trimmed}\n\n${block}\n`);
};
