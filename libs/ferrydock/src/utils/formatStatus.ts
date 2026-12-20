import { match } from 'ts-pattern';
import { constants } from '../constants';
import { formatBytes } from './formatBytes';
import { formatTimecode } from './formatTimecode';
import { StatusResult } from '../types/StatusResult';

export type FormatStatusArgs = {
  status: StatusResult;
  // Every skipped file instead of the first few.
  verbose?: boolean;
};

// The status as terminal lines: the remotes and whether they are connected, one line per file, and a
// summary that says what to do about files short of copies or missing locally.
export const formatStatus = ({ status, verbose = false }: FormatStatusArgs) => {
  const lines = ['Remotes:'];

  for (const remote of status.remotes) {
    lines.push(
      remote.status === 'available' ? `  ● ${remote.name}${remote.primary ? ' (primary)' : ''}  ${remote.location}` : `  ○ ${remote.name}${remote.primary ? ' (primary)' : ''}  ${remote.reason}`,
    );
  }

  if (status.remotes.length === 0) {
    lines.push('  none (ferrydock remote add <name> <path>)');
  }

  lines.push('', `Files (copies needed: ${status.minCopies}):`);

  for (const file of status.files) {
    const local = match(file.local)
      .with('present', () => 'local  ')
      .with('missing', () => 'pointer')
      .with('modified', () => 'CHANGED')
      .exhaustive();
    const copies = `${file.locations.length}/${status.minCopies}`;
    const where = file.locations.map((name) => (file.availableLocations.includes(name) ? name : `(${name})`)).join(', ');

    lines.push(
      `  ${file.underReplicated ? '⚠' : '✓'} ${local} ${copies}  ${file.path}  ${formatBytes({ bytes: file.size })}${
        file.durationSeconds ? `  ${formatTimecode({ seconds: file.durationSeconds })}` : ''
      }  ${where || 'no copies'}`,
    );
  }

  if (status.undocked.length > 0) {
    lines.push('', 'Not docked yet (matching "track"; ferrydock add):');

    for (const file of status.undocked) {
      lines.push(`  + ${file.path}  ${formatBytes({ bytes: file.size })}`);
    }
  }

  // Skipped files are many and rarely change, so only the first few are named unless --verbose asks.
  for (const skipped of [
    {
      files: status.trackedByGit,
      title: `${status.trackedByGit.length} tracked by git, skipped (to hand one to ferrydock: git rm --cached -- <file>, and drop its pattern from .gitattributes if Git LFS stores it; or exclude it in "track" with !<glob>):`,
    },
    { files: status.lfsPointers, title: `${status.lfsPointers.length} Git LFS pointers, skipped (the files were never pulled; git lfs pull first):` },
  ]) {
    if (skipped.files.length === 0) {
      continue;
    }

    const shown = verbose ? skipped.files : skipped.files.slice(0, constants.STATUS_SKIPPED_PREVIEW_COUNT);

    lines.push('', skipped.title, ...shown.map((file) => `  - ${file.path}`));

    if (shown.length < skipped.files.length) {
      lines.push(`  … and ${skipped.files.length - shown.length} more (ferrydock status --verbose)`);
    }
  }

  const underReplicated = status.files.filter((file) => file.underReplicated).length;
  const missing = status.files.filter((file) => file.local === 'missing').length;
  const modified = status.files.filter((file) => file.local === 'modified').length;

  lines.push(
    '',
    `${status.files.length} files, ${underReplicated} short of copies, ${missing} only as pointers, ${modified} changed locally${
      status.undocked.length > 0 ? `, ${status.undocked.length} not docked yet` : ''
    }${status.trackedByGit.length > 0 ? `, ${status.trackedByGit.length} tracked by git` : ''}${status.lfsPointers.length > 0 ? `, ${status.lfsPointers.length} Git LFS pointers` : ''}.`,
  );

  if (status.files.length > 0) {
    lines.push('(name) = remote not connected now.');
  }

  return lines;
};
