import { getErrorMessage } from 'ferrydock/core';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { constants } from '../constants';
import { runSync } from './runSync';
import { GlobalSyncProjectResult } from '../types/GlobalSyncProjectResult';
import { Log } from '../types/Log';
import { loadConfig } from '../utils/loadConfig';
import { NoRemoteConnectedError } from '../utils/NoRemoteConnectedError';
import { readProjects } from '../utils/readProjects';

export type RunGlobalSyncArgs = {
  projectsPath: string;
  volumeRoots: string[];
  log?: Log;
};

// Runs `sync` in every repository registered on this machine, one after another, so disks plugged in
// together catch up on each other for all projects at once. A repository with no connected remote is
// skipped, and one that fails never stops the others.
export const runGlobalSync = async ({ projectsPath, volumeRoots, log = () => undefined }: RunGlobalSyncArgs) => {
  const results: GlobalSyncProjectResult[] = [];

  for (const rootDir of readProjects({ projectsPath })) {
    if (!existsSync(join(rootDir, constants.CONFIG_NAME))) {
      results.push({ rootDir, status: 'missing' });

      continue;
    }

    try {
      const { project } = (await loadConfig({ rootDir })).config;

      try {
        log(`${rootDir} (${project})`);
        results.push({ rootDir, status: 'synced', project, files: await runSync({ rootDir, volumeRoots, log }) });
      } catch (error) {
        if (!(error instanceof NoRemoteConnectedError)) {
          throw error;
        }

        results.push({ rootDir, status: 'skipped', project, reason: error.message });
      }
    } catch (error) {
      results.push({ rootDir, status: 'failed', error: getErrorMessage({ error }) });
    }
  }

  return results;
};
