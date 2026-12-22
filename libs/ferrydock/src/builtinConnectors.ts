import { localConnector } from '@ferrydock/connector-local';
import { rcloneConnector } from '@ferrydock/connector-rclone';

// The connectors every run knows. A module in the config's `connectors` may replace one of them by
// defining the same `type`.
export const builtinConnectors = [localConnector, rcloneConnector];
