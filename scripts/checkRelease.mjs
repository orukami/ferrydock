// The guard in front of every step of a release (`version-packages`, `prepare-release`, `release`), so none of
// them starts from a state it was not written for. Always: on `main` (the release commit and tags belong
// there, and `git push --follow-tags` pushes the current branch) and no uncommitted changes (the version
// commit holds only the bump, the published build matches a commit). On top, per step:
//   --pending  there are changesets to turn into a version (`version-packages`, `prepare-release`)
//   --none     there are none left, so the version was already bumped (`release`)
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const rootDir = join(import.meta.dirname, '..');
const git = (...args) => execFileSync('git', args, { cwd: rootDir, encoding: 'utf8' }).trim();
const expectation = process.argv[2];
const changesets = readdirSync(join(rootDir, '.changeset')).filter((name) => name.endsWith('.md') && name !== 'README.md');
const problems = [];

if (git('rev-parse', '--abbrev-ref', 'HEAD') !== 'main') {
  problems.push('Not on main. Run it in the main checkout, after the work is merged.');
}

if (git('status', '--porcelain') !== '') {
  problems.push(`Uncommitted changes, commit or stash them first:\n${git('status', '--porcelain')}`);
}

if (expectation === '--pending' && changesets.length === 0) {
  problems.push('No changesets to release. Run `pnpm changeset` first.');
}

if (expectation === '--none' && changesets.length > 0) {
  problems.push(`Changesets not yet turned into a version (${changesets.join(', ')}): run \`pnpm prepare-release\` first.`);
}

if (problems.length > 0) {
  console.error(`Stopped.\n\n${problems.join('\n\n')}`);
  process.exit(1);
}
