import { constants } from '../constants';

export type GetDataPathArgs = {
  pointerPath: string;
};

// `raw/A001.braw.ferrydock.pointer.json` → `raw/A001.braw`.
export const getDataPath = ({ pointerPath }: GetDataPathArgs) => {
  return pointerPath.slice(0, -constants.POINTER_SUFFIX.length);
};
