import { readJsonFile } from 'ferrydock/core';
import { pointerSchema } from '../schemas/pointerSchema';

export type ReadPointerArgs = {
  pointerPath: string;
};

export const readPointer = ({ pointerPath }: ReadPointerArgs) => {
  return readJsonFile({ path: pointerPath, schema: pointerSchema });
};
