import { getErrorMessage } from 'ferrydock/core';
import { existsSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { constants } from '../constants';
import { createContactSheet } from './createContactSheet';
import { extractFrame } from './extractFrame';
import { formatTimecode } from './formatTimecode';
import { probeMedia } from './probeMedia';
import { PreviewOutcome } from '../types/PreviewOutcome';
import { PreviewSettings } from '../types/PreviewSettings';

export type WritePreviewArgs = {
  // The docked file in the working copy; the sheet goes next to it.
  dataPath: string;
  settings: PreviewSettings;
};

// Writes `<file>.ferrydock.preview.jpg`: columns × rows frames spread evenly over the clip (each from the middle of
// its slice, so neither the black first frame nor the last one), with its timecode, under a line with the
// name, length, resolution and codec. A still image gets one small frame, `stillWidth` wide. A preview never fails the command that asked for it; it reports.
// Annotated: the inferred type would widen `status` to `string`.
export const writePreview = async ({ dataPath, settings }: WritePreviewArgs): Promise<PreviewOutcome> => {
  const previewPath = `${dataPath}${constants.PREVIEW_SUFFIX}`;

  if (existsSync(previewPath)) {
    return { status: 'exists' };
  }

  try {
    const media = await probeMedia({ path: dataPath });

    if (!media) {
      return { status: 'skipped', reason: 'not a video ffmpeg can read' };
    }

    const count = media.durationSeconds ? settings.columns * settings.rows : 1;
    // Never wider than the source: a small image or clip blown up is only blurrier and heavier.
    const tileWidthPx = Math.min(media.durationSeconds ? Math.floor(settings.width / settings.columns) : settings.stillWidth, media.width);
    // Even height keeps the scaled frames and the tiles the same size.
    const tileHeightPx = Math.round((tileWidthPx * media.height) / media.width / 2) * 2;
    const frames: { image: Buffer; label?: string }[] = [];

    // One at a time: on a spinning disk parallel seeks are slower than sequential ones.
    for (let index = 0; index < count; index += 1) {
      const atSeconds = media.durationSeconds ? (media.durationSeconds * (index + 0.5)) / count : 0;

      frames.push({
        image: await extractFrame({ path: dataPath, atSeconds, widthPx: tileWidthPx }),
        label: media.durationSeconds ? formatTimecode({ seconds: atSeconds }) : undefined,
      });
    }

    const title = [basename(dataPath), media.durationSeconds ? formatTimecode({ seconds: media.durationSeconds }) : null, `${media.width}×${media.height}`, media.codec].filter(Boolean).join('  ·  ');

    writeFileSync(previewPath, await createContactSheet({ frames, title, tileWidthPx, tileHeightPx, settings }));

    return { status: 'created', media };
  } catch (error) {
    return { status: 'failed', error: getErrorMessage({ error }) };
  }
};
