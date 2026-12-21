#!/usr/bin/env node
import { getErrorMessage } from 'ferrydock/core';
import { parseArgs } from 'node:util';
import { match, P } from 'ts-pattern';
import packageJson from '../package.json';
import { runAdd } from './commands/runAdd';
import { runCheck } from './commands/runCheck';
import { runDrop } from './commands/runDrop';
import { runGet } from './commands/runGet';
import { runHookInstall } from './commands/runHookInstall';
import { runInit } from './commands/runInit';
import { runRemoteAdd } from './commands/runRemoteAdd';
import { runStatus } from './commands/runStatus';
import { runSync } from './commands/runSync';
import { constants } from './constants';
import { findRootDir } from './utils/findRootDir';
import { formatCheckViolations } from './utils/formatCheckViolations';
import { formatStatus } from './utils/formatStatus';
import { getDefaultVolumeRoots } from './utils/getDefaultVolumeRoots';
import { parseRemoteInput } from './utils/parseRemoteInput';

const usage = `Usage: ferrydock <command> [options]

  --version, -V                                Print the version.
  init [--project <name>] [--min-copies <n>]   Create ${constants.CONFIG_NAME} here (project: the repository's name).
  remote add <name> <path> [--primary]         Add a local dock directory (an external disk). The first remote is
                                               primary: add copies there; the others are filled by sync.
  remote add <name> --type <type> <key>=<value>…  Add a remote of any connector, built in or from "connectors".
  add [<path>…]                                Copy files to every connected primary remote, write
                                               <file>${constants.POINTER_SUFFIX} pointers and
                                               <file>${constants.PREVIEW_SUFFIX} contact sheets (--no-preview to skip).
                                               Without paths: every file matching "track" that has no pointer yet.
  status [<path>…] [--verbose]                 Where every docked file is, what is short of copies and what
                                               matches "track" but is not docked yet (--verbose: every skipped file).
  get [<path>…] [--from <remote>]              Bring docked files back from a connected remote.
  sync                                         Copy every docked file to every connected remote that lacks it,
                                               from the local file or another connected remote.
  drop <path>…                                 Remove local files that have enough verified copies.
  check [--all]                                Fail when a commit would add a file git should not hold: a new
                                               file matching "track", a docked one or one over
                                               "maxGitFileSizeMb" (--all: every file in the index, for CI).
  hook install                                 Write the git pre-commit hook that runs check.

Disks are looked for in ${getDefaultVolumeRoots().join(', ')}; set FERRYDOCK_VOLUME_ROOTS (":"-separated) to change it.`;

// An unknown option is a typo, not a crash: say so and point to --help instead of a stack trace.
const { values, positionals } = (() => {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        from: { type: 'string' },
        type: { type: 'string' },
        project: { type: 'string' },
        'min-copies': { type: 'string' },
        primary: { type: 'boolean' },
        'no-preview': { type: 'boolean' },
        verbose: { type: 'boolean', short: 'v' },
        all: { type: 'boolean' },
        version: { type: 'boolean', short: 'V' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    console.error(`${getErrorMessage({ error })}\n\nRun \`ferrydock --help\` for the commands and options.`);

    return process.exit(1);
  }
})();

// The CLI is the one place that reads the environment; the commands take everything as arguments.
// eslint-disable-next-line no-process-env
const volumeRoots = process.env.FERRYDOCK_VOLUME_ROOTS ? process.env.FERRYDOCK_VOLUME_ROOTS.split(':').filter(Boolean) : getDefaultVolumeRoots();
const log = (message: string) => console.info(message);
const [command, ...rest] = positionals;

const main = async () => {
  if (values.version) {
    console.info(packageJson.version);

    return;
  }

  if (values.help || !command) {
    console.info(usage);

    return;
  }

  // Per-file failures are printed and turn the exit code to 1, but never stop the other files.
  const fail = (message: string) => {
    console.error(message);
    process.exitCode = 1;
  };

  await match(command)
    .with('init', () => {
      const minCopies = values['min-copies'] === undefined ? undefined : Number(values['min-copies']);

      if (minCopies !== undefined && (!Number.isInteger(minCopies) || minCopies < 1)) {
        throw new Error('--min-copies must be a whole number from 1.');
      }

      const { configPath, config } = runInit({ rootDir: process.cwd(), project: values.project, minCopies });

      console.info(`Created ${configPath} (project "${config.project}", ${config.minCopies} copies). Next: ferrydock remote add <name> <path>, and ferrydock hook install to keep large files out of commits.`);
    })
    .with('remote', async () => {
      const [subcommand, name, ...settings] = rest;

      if (subcommand !== 'add' || !name) {
        throw new Error('Usage: ferrydock remote add <name> <path> | ferrydock remote add <name> --type <type> <key>=<value>…');
      }

      const entry = await runRemoteAdd({
        rootDir: findRootDir({ cwd: process.cwd() }),
        name,
        remote: parseRemoteInput({ settings, type: values.type }),
        primary: values.primary,
        volumeRoots,
        log,
      });

      console.info(`Added remote "${name}" (${entry.type}${entry.primary ? ', primary' : ''}).`);
    })
    .with('add', async () => {
      const results = await runAdd({ rootDir: findRootDir({ cwd: process.cwd() }), paths: rest, volumeRoots, preview: !values['no-preview'], log });

      if (results.length === 0) {
        console.info('Nothing new to dock.');
      }

      for (const result of results) {
        if (result.error) {
          fail(`✗ ${result.path}: ${result.error}`);

          continue;
        }

        console.info(
          `✓ ${result.path}${result.copiedTo.length > 0 ? `  copied to ${result.copiedTo.join(', ')}` : ''}${result.alreadyOn.length > 0 ? `  already on ${result.alreadyOn.join(', ')}` : ''}`,
        );
      }
    })
    .with('status', async () => {
      const status = await runStatus({ rootDir: findRootDir({ cwd: process.cwd() }), paths: rest, volumeRoots });

      console.info(formatStatus({ status, verbose: values.verbose }).join('\n'));
    })
    .with('get', async () => {
      const results = await runGet({ rootDir: findRootDir({ cwd: process.cwd() }), paths: rest, from: values.from, volumeRoots, log });

      for (const result of results) {
        match(result)
          .with({ status: 'restored' }, (restored) => console.info(`✓ ${restored.path}  from ${restored.from}`))
          .with({ status: 'present' }, (present) => console.info(`· ${present.path}  already here`))
          .with({ status: 'failed' }, (failed) => fail(`✗ ${failed.path}: ${failed.error}`))
          .exhaustive();
      }
    })
    .with('sync', async () => {
      if (rest.length > 0) {
        throw new Error('sync takes no arguments: it copies every docked file to every connected remote that lacks it.');
      }

      const results = await runSync({ rootDir: findRootDir({ cwd: process.cwd() }), volumeRoots, log });

      for (const result of results) {
        match(result)
          .with({ status: 'synced' }, (synced) =>
            console.info(`✓ ${synced.path}  copied to ${synced.copiedTo.join(', ')} from ${synced.from}${synced.alreadyOn.length > 0 ? `  already on ${synced.alreadyOn.join(', ')}` : ''}`),
          )
          .with({ status: 'upToDate' }, (upToDate) => console.info(`· ${upToDate.path}  already on ${upToDate.alreadyOn.join(', ')}`))
          .with({ status: 'failed' }, (failed) => fail(`✗ ${failed.path}: ${failed.copiedTo.length > 0 ? `copied to ${failed.copiedTo.join(', ')}, then ` : ''}${failed.error}`))
          .exhaustive();
      }
    })
    .with('drop', async () => {
      if (rest.length === 0) {
        throw new Error('Name the files or directories to drop (use . for the whole repository).');
      }

      const results = await runDrop({ rootDir: findRootDir({ cwd: process.cwd() }), paths: rest, volumeRoots });

      for (const result of results) {
        match(result)
          .with({ status: 'dropped' }, (dropped) => console.info(`✓ ${dropped.path}  dropped, verified on ${dropped.verifiedOn.join(', ')}`))
          .with({ status: 'absent' }, (absent) => console.info(`· ${absent.path}  not here`))
          .with({ status: 'failed' }, (failed) => fail(`✗ ${failed.path}: ${failed.error}`))
          .exhaustive();
      }
    })
    .with('check', () => {
      const violations = runCheck({ rootDir: findRootDir({ cwd: process.cwd() }), all: values.all });

      if (violations.length > 0) {
        console.error(formatCheckViolations({ violations }).join('\n'));
        process.exitCode = 1;
      }
    })
    .with('hook', () => {
      if (rest[0] !== 'install') {
        throw new Error('Usage: ferrydock hook install');
      }

      const { hookPath, updated } = runHookInstall({ rootDir: findRootDir({ cwd: process.cwd() }) });

      console.info(`${updated ? 'Updated' : 'Installed'} ${hookPath}: commits are checked with \`ferrydock check\`.`);
    })
    .with(P.string, (unknown) => {
      throw new Error(`Unknown command "${unknown}".\n\n${usage}`);
    })
    .exhaustive();
};

main().catch((error: unknown) => {
  console.error(getErrorMessage({ error }));
  process.exitCode = 1;
});
