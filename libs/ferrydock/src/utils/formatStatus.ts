import { match } from 'ts-pattern';
import { formatBytes } from './formatBytes';
import { formatTimecode } from './formatTimecode';
import { StatusResult } from '../types/StatusResult';

export type FormatStatusArgs = {
  status: StatusResult;
};

// The status as terminal lines: the remotes and whether they are connected, one line per file, and a
// summary that says what to do about files short of copies or missing locally.
export const formatStatus = ({ status }: FormatStatusArgs) => {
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

  if (status.lfsPointers.length > 0) {
    lines.push('', 'Git LFS pointers, skipped (the files were never pulled; git lfs pull first):', ...status.lfsPointers.map((file) => `  - ${file.path}`));
  }

  const underReplicated = status.files.filter((file) => file.underReplicated).length;
  const missing = status.files.filter((file) => file.local === 'missing').length;
  const modified = status.files.filter((file) => file.local === 'modified').length;

  lines.push(
    '',
    `${status.files.length} files, ${underReplicated} short of copies, ${missing} only as pointers, ${modified} changed locally${
      status.undocked.length > 0 ? `, ${status.undocked.length} not docked yet` : ''
    }${status.lfsPointers.length > 0 ? `, ${status.lfsPointers.length} Git LFS pointers` : ''}.`,
  );

  if (status.files.length > 0) {
    lines.push('(name) = remote not connected now.');
  }

  return lines;
};
