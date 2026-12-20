import { z } from 'zod';

export const previewSettingsSchema = z.object({
  enabled: z.boolean().default(true).describe('Write a contact sheet for every video ffmpeg can read.'),
  columns: z.number().int().min(1).max(10).default(4).describe('Frames per row.'),
  rows: z.number().int().min(1).max(10).default(3).describe('Rows of frames; columns × rows frames are spread evenly over the whole clip.'),
  width: z.number().int().min(320).max(3840).default(1280).describe("Width of a video's contact sheet in pixels."),
  stillWidth: z.number().int().min(64).max(3840).default(320).describe('Width of the preview of a still image (PNG, JPEG, TIFF…) in pixels; smaller images keep their size.'),
  quality: z.number().int().min(30).max(95).default(70).describe('JPEG quality; 70 keeps a 4×3 sheet around 150–300 KB.'),
});
