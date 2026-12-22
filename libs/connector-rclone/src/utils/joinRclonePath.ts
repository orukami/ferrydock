export type JoinRclonePathArgs = {
  base: string;
  path: string;
};

// `b2:raw` + `film/a.mov` → `b2:raw/film/a.mov`; right after the colon there is no slash, because
// `nas:/film` is the root of the server and `nas:film` the remote's own directory.
export const joinRclonePath = ({ base, path }: JoinRclonePathArgs) => {
  return base.endsWith(':') || base.endsWith('/') ? `${base}${path}` : `${base}/${path}`;
};
