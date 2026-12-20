import { Duration } from 'luxon';

export type FormatTimecodeArgs = {
  seconds: number;
};

// `00:02:18` — what an editing timeline shows, so a tile says where to jump.
export const formatTimecode = ({ seconds }: FormatTimecodeArgs) => {
  return Duration.fromObject({ seconds: Math.floor(seconds) }).toFormat('hh:mm:ss');
};
