import { PreviewOutcome } from './PreviewOutcome';

export type AddFileResult = {
  path: string;
  // Remotes the file was copied to in this run.
  copiedTo: string[];
  // Remotes that already held an identical copy.
  alreadyOn: string[];
  preview?: PreviewOutcome;
  error?: string;
};
