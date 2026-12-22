export type GetRcloneParentArgs = {
  base: string;
};

// The directory a dock directory is in: `b2:raw/ferrydock` → `b2:raw`, `b2:raw` → `b2:`,
// `:sftp:/ferrydock` → `:sftp:/`. Null for the root of a remote.
export const getRcloneParent = ({ base }: GetRcloneParentArgs) => {
  const colon = base.startsWith(':') ? base.indexOf(':', 1) : base.indexOf(':');
  const remote = base.slice(0, colon + 1);
  const dir = base.slice(colon + 1).replace(/\/+$/, '');

  if (!dir) {
    return null;
  }

  const slash = dir.lastIndexOf('/');

  return `${remote}${slash === 0 ? '/' : dir.slice(0, Math.max(slash, 0))}`;
};
