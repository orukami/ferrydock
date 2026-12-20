import { writeJsonAtomic } from 'ferrydock/core';
import { Pointer } from '../types/Pointer';

export type WritePointerArgs = {
  pointerPath: string;
  pointer: Pointer;
};

// Locations are sorted by remote name, so adding a copy is a diff of a few lines in the same place.
export const writePointer = ({ pointerPath, pointer }: WritePointerArgs) => {
  writeJsonAtomic({
    path: pointerPath,
    value: { ...pointer, locations: Object.fromEntries(Object.entries(pointer.locations).sort(([first], [second]) => first.localeCompare(second))) },
  });
};
