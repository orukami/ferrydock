import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { constants } from '../constants';

export type RunHookInstallArgs = {
  rootDir: string;
};

// Writes the pre-commit hook that runs `ferrydock check`, into the repository's hooks directory (shared by
// its worktrees; `core.hooksPath` is honoured). A hook someone else wrote is never overwritten: it needs the
// line `ferrydock check` added by hand (husky, lefthook…). A machine without ferrydock warns and lets the
// commit through, so the hook never blocks someone who cannot run it.
export const runHookInstall = ({ rootDir }: RunHookInstallArgs) => {
  const hooksDir = resolve(rootDir, execFileSync('git', ['rev-parse', '--git-path', 'hooks'], { cwd: rootDir, encoding: 'utf8' }).trim());
  const hookPath = join(hooksDir, constants.HOOK_NAME);
  const existing = existsSync(hookPath) ? readFileSync(hookPath, 'utf8') : null;

  if (existing !== null && !existing.includes(constants.HOOK_MARKER_START)) {
    throw new Error(`${hookPath} already exists and ferrydock did not write it; add the line \`ferrydock check\` to it instead.`);
  }

  mkdirSync(hooksDir, { recursive: true });
  writeFileSync(
    hookPath,
    [
      '#!/bin/sh',
      constants.HOOK_MARKER_START,
      'if command -v ferrydock >/dev/null 2>&1; then',
      '  ferrydock check || exit 1',
      'elif [ -x node_modules/.bin/ferrydock ]; then',
      '  node_modules/.bin/ferrydock check || exit 1',
      'else',
      '  echo "ferrydock: not installed here, commit not checked" >&2',
      'fi',
      constants.HOOK_MARKER_END,
      '',
    ].join('\n'),
  );
  chmodSync(hookPath, 0o755);

  return { hookPath, updated: existing !== null };
};
