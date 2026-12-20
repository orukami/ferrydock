import { constants } from '../constants';

export type GetFingerprintRangesArgs = {
  size: number;
};

// The parts of a file its fingerprint is made of: the start, the middle and the end, or the whole file
// when it is small enough that the samples would overlap.
export const getFingerprintRanges = ({ size }: GetFingerprintRangesArgs) => {
  const sampleBytes = constants.FINGERPRINT_SAMPLE_BYTES;

  if (size <= sampleBytes * 3) {
    return [{ offset: 0, length: size }];
  }

  return [
    { offset: 0, length: sampleBytes },
    { offset: Math.floor(size / 2 - sampleBytes / 2), length: sampleBytes },
    { offset: size - sampleBytes, length: sampleBytes },
  ];
};
