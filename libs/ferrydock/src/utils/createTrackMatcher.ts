import picomatch from 'picomatch';

export type CreateTrackMatcherArgs = {
  // The `track` globs; one starting with `!` excludes what it matches.
  track: string[];
};

// Whether a path in the repository is one `track` asks for: it matches a glob and no `!` glob.
export const createTrackMatcher = ({ track }: CreateTrackMatcherArgs) => {
  const included = track.filter((glob) => !glob.startsWith('!'));

  if (included.length === 0) {
    return () => {
      return false;
    };
  }

  return picomatch(included, { ignore: track.filter((glob) => glob.startsWith('!')).map((glob) => glob.slice(1)) });
};
