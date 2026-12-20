import { z } from 'zod';
import { previewSettingsSchema } from '../schemas/previewSettingsSchema';

export type PreviewSettings = z.output<typeof previewSettingsSchema>;
