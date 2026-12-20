// `ferrydock/core`: everything a connector is written with. The built-in connectors import only from here,
// so a copy of one of them works in another project unchanged.
export { defineConnector } from './defineConnector';
export type { ByteRange } from './types/ByteRange';
export type { Connection } from './types/Connection';
export type { ConnectorContext } from './types/ConnectorContext';
export type { ConnectorDefinition } from './types/ConnectorDefinition';
export type { ConnectorSchema } from './types/ConnectorSchema';
export type { ConnectResult } from './types/ConnectResult';
export type { Fingerprint } from './types/Fingerprint';
export { computeFingerprint } from './utils/computeFingerprint';
export { getErrorMessage } from './utils/getErrorMessage';
export { getFingerprintRanges } from './utils/getFingerprintRanges';
export { hashFingerprint } from './utils/hashFingerprint';
export { readFileRanges } from './utils/readFileRanges';
export { readJsonFile } from './utils/readJsonFile';
export { resolveInsideDir } from './utils/resolveInsideDir';
export { writeJsonAtomic } from './utils/writeJsonAtomic';
