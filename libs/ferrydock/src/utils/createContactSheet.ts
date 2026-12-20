import sharp from 'sharp';
import { constants } from '../constants';
import { escapeXml } from './escapeXml';
import { PreviewSettings } from '../types/PreviewSettings';

export type CreateContactSheetArgs = {
  // PNG bytes per tile, already scaled to the tile width; an empty buffer leaves the tile dark.
  frames: { image: Buffer; label?: string }[];
  title: string;
  tileWidthPx: number;
  tileHeightPx: number;
  settings: Pick<PreviewSettings, 'columns' | 'quality'>;
};

// Lays the frames out in a grid under a header line and encodes one JPEG. Labels are drawn here with SVG
// rather than ffmpeg's drawtext, which many ffmpeg builds (Homebrew's included) leave out.
export const createContactSheet = async ({ frames, title, tileWidthPx, tileHeightPx, settings }: CreateContactSheetArgs) => {
  const columns = Math.min(settings.columns, frames.length);
  const rows = Math.ceil(frames.length / columns);
  const width = columns * tileWidthPx;
  const height = constants.PREVIEW_HEADER_HEIGHT_PX + rows * tileHeightPx;
  const fontSize = Math.max(12, Math.round(tileWidthPx / 20));
  // 18 px on a 1280 px sheet, smaller on a 320 px still so the line fits.
  const titleFontSize = Math.min(18, Math.max(10, Math.round(width / 30)));
  const titleInsetPx = Math.min(10, Math.round(width / 40));
  const labels = frames
    .map((frame, index) => {
      if (!frame.label) {
        return '';
      }

      const x = (index % columns) * tileWidthPx + 6;
      const y = constants.PREVIEW_HEADER_HEIGHT_PX + (Math.floor(index / columns) + 1) * tileHeightPx - 6;

      return `<text x="${x}" y="${y}" font-size="${fontSize}" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${escapeXml({ text: frame.label })}</text>`;
    })
    .join('');
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="Menlo, DejaVu Sans Mono, monospace">
<text x="${titleInsetPx}" y="${constants.PREVIEW_HEADER_HEIGHT_PX - 13}" font-size="${titleFontSize}" fill="#eee">${escapeXml({ text: title })}</text>${labels}</svg>`;
  const tiles = await Promise.all(
    frames.map(async (frame, index) => {
      return {
        input: frame.image.length > 0 ? await sharp(frame.image).resize(tileWidthPx, tileHeightPx, { fit: 'contain', background: constants.PREVIEW_BACKGROUND }).toBuffer() : Buffer.alloc(0),
        left: (index % columns) * tileWidthPx,
        top: constants.PREVIEW_HEADER_HEIGHT_PX + Math.floor(index / columns) * tileHeightPx,
      };
    }),
  );

  return sharp({ create: { width, height, channels: 3, background: constants.PREVIEW_BACKGROUND } })
    .composite([...tiles.filter((tile) => tile.input.length > 0), { input: Buffer.from(overlay), left: 0, top: 0 }])
    .jpeg({ quality: settings.quality, mozjpeg: true })
    .toBuffer();
};
