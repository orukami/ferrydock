export const constants = {
  // Bytes read from the start, the middle and the end of a file for its fingerprint (4 MiB each).
  // Together with the size this tells two clips apart in milliseconds instead of hashing 100 GB.
  FINGERPRINT_SAMPLE_BYTES: 4 * 1024 * 1024,
  // Versioned, so a later full hash (`sha256:`) can sit next to old pointers.
  FINGERPRINT_PREFIX: 'fp1',
};
