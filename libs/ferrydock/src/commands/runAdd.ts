import { computeFingerprint, getErrorMessage } from 'ferrydock/core';
import { DateTime } from 'luxon';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { constants } from '../constants';
import { AddFileResult } from '../types/AddFileResult';
import { Log } from '../types/Log';
import { Pointer } from '../types/Pointer';
import { checkRemotePath } from '../utils/checkRemotePath';
import { isLfsPointer } from '../utils/isLfsPointer';
import { isTrackedByGit } from '../utils/isTrackedByGit';
import { listFiles } from '../utils/listFiles';
import { listUndockedFiles } from '../utils/listUndockedFiles';
import { loadConfig } from '../utils/loadConfig';
import { matchesRemoteFile } from '../utils/matchesRemoteFile';
import { readPointer } from '../utils/readPointer';
import { resolveRemote } from '../utils/resolveRemote';
import { toRepoPath } from '../utils/toRepoPath';
import { updateGitignore } from '../utils/updateGitignore';
import { uploadVerified } from '../utils/uploadVerified';
import { writePointer } from '../utils/writePointer';
import { writePreview } from '../utils/writePreview';

export type RunAddArgs = {
  rootDir: string;
  // Files or directories to dock; empty means every file matching `track` in the config that has no pointer yet.
  paths: string[];
  volumeRoots: string[];
  // False skips the contact sheet even when the config enables it.
  preview?: boolean;
  log?: Log;
};

// Copies each file to every connected primary remote, one after the other, as
// `<dock dir>/<project>/<path in the repository>`, verified, and records each copy in the file's pointer right
// after it lands, so an interrupted run keeps what it finished. A primary remote that is not connected is
// skipped and named; running `add` again with it connected tops the copies up, and the other remotes are
// filled by `sync`. The file itself stays in the working copy; `drop` removes it later.
export const runAdd = async ({ rootDir, paths, volumeRoots, preview = true, log = () => undefined }: RunAddArgs) => {
  const loaded = await loadConfig({ rootDir });
  const { config } = loaded;

  if (paths.length === 0 && config.track.length === 0) {
    throw new Error(`Name the files or directories to add, or list globs in "track" in ${constants.CONFIG_NAME}.`);
  }

  const matching = paths.length > 0 ? null : listUndockedFiles({ rootDir, track: config.track, paths: [] });

  // Files git tracks (Git LFS too) would only be refused one by one; they are skipped with one line.
  if (matching && matching.trackedByGit.length > 0) {
    log(
      `Skipped ${matching.trackedByGit.length} files matching "track" that git tracks (ferrydock status lists them). To hand one over: git rm --cached -- <file>, and drop its pattern from .gitattributes if Git LFS stores it.`,
    );
  }

  if (matching && matching.lfsPointers.length > 0) {
    log(`Skipped ${matching.lfsPointers.length} Git LFS pointers that stand in for files never pulled (ferrydock status lists them); run git lfs pull first.`);
  }

  const filePaths = matching ? matching.undocked.map((file) => resolve(rootDir, file.path)) : listFiles({ rootDir, paths });

  if (filePaths.length === 0) {
    return [];
  }

  const primaryNames = Object.keys(config.remotes)
    .filter((name) => config.remotes[name].primary)
    .sort();

  if (primaryNames.length === 0) {
    throw new Error(
      Object.keys(config.remotes).length === 0
        ? 'No remotes yet; add one with `ferrydock remote add <name> <path>`.'
        : `No primary remote; set "primary": true on one in ${constants.CONFIG_NAME} (remotes: ${Object.keys(config.remotes).sort().join(', ')}).`,
    );
  }

  const targets = await Promise.all(primaryNames.map((name) => resolveRemote({ loaded, name, context: { rootDir, volumeRoots } })));
  const unavailable = targets.flatMap((target) => (target.status === 'unavailable' ? [`${target.name}: ${target.reason}`] : []));
  const availableTargets = targets.flatMap((target) => (target.status === 'available' ? [target] : []));

  if (availableTargets.length === 0) {
    throw new Error(`No primary remote is connected:\n${unavailable.join('\n')}`);
  }

  if (unavailable.length > 0) {
    log(`Not connected, skipped: ${unavailable.join('; ')}`);
  }

  if (availableTargets.length < config.minCopies) {
    log(`Only ${availableTargets.length} of ${config.minCopies} required copies possible now; run add again with another remote connected.`);
  }

  const results: AddFileResult[] = [];

  for (const filePath of filePaths) {
    const repoPath = toRepoPath({ rootDir, path: filePath });
    const result: AddFileResult = { path: repoPath, copiedTo: [], alreadyOn: [] };

    results.push(result);

    try {
      if (isTrackedByGit({ rootDir, repoPath })) {
        throw new Error(`git already tracks it; run \`git rm --cached -- "${repoPath}"\` first so it leaves the repository.`);
      }

      // Docking the pointer would record a 133-byte text file as the backed-up video.
      if (isLfsPointer({ path: filePath })) {
        throw new Error('it is a Git LFS pointer, not the file; run `git lfs pull` first.');
      }

      const current = await computeFingerprint({ path: filePath });
      const pointerPath = `${filePath}${constants.POINTER_SUFFIX}`;
      const existing = existsSync(pointerPath) ? readPointer({ pointerPath }) : null;

      if (existing && (existing.size !== current.size || existing.fingerprint !== current.fingerprint)) {
        throw new Error('it changed since it was docked. ferrydock keeps no versions; save the new file under a new name.');
      }

      const pointer: Pointer = existing ?? { version: constants.POINTER_VERSION, ...current, addedAt: DateTime.now().toISO(), locations: {} };

      for (const target of availableTargets) {
        const locationPath = checkRemotePath({ path: pointer.locations[target.name]?.path ?? `${config.project}/${repoPath}` });
        const onRemote = await matchesRemoteFile({ connection: target.connection, path: locationPath, expected: current });

        if (onRemote !== 'missing') {
          if (onRemote === 'different') {
            throw new Error(`${target.connection.location}/${locationPath} already exists on ${target.name} with other content; not overwriting it.`);
          }

          pointer.locations[target.name] ??= { path: locationPath, copiedAt: DateTime.now().toISO() };
          result.alreadyOn.push(target.name);

          continue;
        }

        log(`${repoPath} → ${target.name}`);
        await uploadVerified({ connection: target.connection, localPath: filePath, path: locationPath, expected: current });
        pointer.locations[target.name] = { path: locationPath, copiedAt: DateTime.now().toISO() };
        // Ignored before the pointer appears, so the docked file never shows up in `git status` as new, and
        // only once a copy exists, so a file that failed is not hidden from git.
        updateGitignore({ rootDir, repoPaths: [repoPath] });
        writePointer({ pointerPath, pointer });
        result.copiedTo.push(target.name);
      }

      if (preview && config.preview.enabled) {
        result.preview = await writePreview({ dataPath: filePath, settings: config.preview });

        if (result.preview.status === 'created') {
          pointer.media = result.preview.media;
        }
      }

      updateGitignore({ rootDir, repoPaths: [repoPath] });
      writePointer({ pointerPath, pointer });
    } catch (error) {
      result.error = getErrorMessage({ error });
    }
  }

  return results;
};
