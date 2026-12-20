import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { expect, test } from 'vitest';
import { runAdd } from '../commands/runAdd';
import { runInit } from '../commands/runInit';
import { runRemoteAdd } from '../commands/runRemoteAdd';

// Previews need ffmpeg; without it these tests say so instead of failing.
const hasFfmpeg = (() => {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });

    return true;
  } catch {
    return false;
  }
})();

test.skipIf(!hasFfmpeg)('Should write a 4×3 contact sheet next to a docked video and its media info into the pointer', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=25', '-t', '60', '-c:v', 'libx264', '-preset', 'ultrafast', join(rootDir, 'clip.mov')]);
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });

  const [result] = await runAdd({ rootDir, paths: ['.'], volumeRoots: [volumeRoot] });

  expect(result).toEqual({ path: 'clip.mov', copiedTo: ['a'], alreadyOn: [], preview: { status: 'created', media: { durationSeconds: 60, width: 640, height: 360, codec: 'h264' } } });

  expect(await sharp(join(rootDir, 'clip.mov.ferrydock.preview.jpg')).metadata()).toMatchObject({ format: 'jpeg', width: 1280, height: 40 + 3 * 180 });

  expect(JSON.parse(readFileSync(join(rootDir, 'clip.mov.ferrydock.pointer.json'), 'utf8')).media).toEqual({ durationSeconds: 60, width: 640, height: 360, codec: 'h264' });

  expect(readFileSync(join(rootDir, '.gitignore'), 'utf8')).not.toContain('preview');
});

test.skipIf(!hasFfmpeg)('Should write a 320 px preview of a large image and keep a small one at its own size', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ferrydock-'));
  const volumeRoot = mkdtempSync(join(tmpdir(), 'ferrydock-volumes-'));

  mkdirSync(join(volumeRoot, 'DiskA'));
  await sharp({ create: { width: 1600, height: 1200, channels: 3, background: '#3366aa' } })
    .png()
    .toFile(join(rootDir, 'large.png'));
  await sharp({ create: { width: 200, height: 100, channels: 3, background: '#aa6633' } })
    .png()
    .toFile(join(rootDir, 'small.png'));
  runInit({ rootDir, project: 'film' });
  await runRemoteAdd({ rootDir, name: 'a', remote: { type: 'local', path: join(volumeRoot, 'DiskA', 'dock') } });
  await runAdd({ rootDir, paths: ['.'], volumeRoots: [volumeRoot] });

  expect(await sharp(join(rootDir, 'large.png.ferrydock.preview.jpg')).metadata()).toMatchObject({ format: 'jpeg', width: 320, height: 40 + 240 });

  expect(await sharp(join(rootDir, 'small.png.ferrydock.preview.jpg')).metadata()).toMatchObject({ format: 'jpeg', width: 200, height: 40 + 100 });
});
