import { constants } from '../constants';
import { formatBytes } from './formatBytes';
import { CheckViolation } from '../types/CheckViolation';

export type FormatCheckViolationsArgs = {
  violations: CheckViolation[];
};

// The terminal lines of a failed `check`: each file with why, then what to do about them.
export const formatCheckViolations = ({ violations }: FormatCheckViolationsArgs) => {
  return [
    `ferrydock: ${violations.length} files belong on your disks, not in git:`,
    ...violations.map((violation) => `  ✗ ${violation.path}  ${formatBytes({ bytes: violation.size })}  (${constants.CHECK_REASON_LABELS[violation.reason]})`),
    '',
    'Take them out of git and dock them:  git rm --cached -- <file>…  then  ferrydock add <file>…',
    'A file that should stay in git: leave it out with "!<glob>" in "track" (or raise "maxGitFileSizeMb").',
  ];
};
