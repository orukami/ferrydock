import { constants } from '../constants';

export type IsDockableNameArgs = {
  name: string;
};

// Pointers, previews, ferrydock's own temporary files, the config, hidden files and system clutter are never docked
// when a whole directory is added.
export const isDockableName = ({ name }: IsDockableNameArgs) => {
  return (
    !name.startsWith('.') &&
    !constants.IGNORED_NAMES.has(name) &&
    !name.endsWith(constants.POINTER_SUFFIX) &&
    !name.endsWith(constants.PREVIEW_SUFFIX) &&
    !name.endsWith(constants.TEMPORARY_SUFFIX) &&
    name !== constants.CONFIG_NAME
  );
};
