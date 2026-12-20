import { LocalState } from './LocalState';

export type StatusFile = {
  path: string;
  size: number;
  durationSeconds?: number;
  local: LocalState;
  // Remotes the pointer records a copy on.
  locations: string[];
  // Of those, the ones connected right now.
  availableLocations: string[];
  underReplicated: boolean;
};
