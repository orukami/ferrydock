import { MediaInfo } from './MediaInfo';

// `skipped`: not something ffmpeg can show (an audio file, a project file, BRAW) or ffmpeg is not installed.
export type PreviewOutcome = { status: 'created'; media: MediaInfo } | { status: 'exists' } | { status: 'skipped'; reason: string } | { status: 'failed'; error: string };
