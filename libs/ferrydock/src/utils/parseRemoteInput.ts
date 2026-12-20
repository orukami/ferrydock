import { RemoteInput } from '../types/RemoteInput';

export type ParseRemoteInputArgs = {
  // What follows `remote add <name>`.
  settings: string[];
  type?: string;
};

// What the user typed after `remote add <name>`, as the connector's setup gets it:
// `--type s3 bucket=raw region=eu` for any connector, a bare path for a local disk.
export const parseRemoteInput = ({ settings, type }: ParseRemoteInputArgs): RemoteInput => {
  if (type) {
    if (settings.some((setting) => !setting.includes('='))) {
      throw new Error('With --type, give the settings as <key>=<value>.');
    }

    return { type, ...Object.fromEntries(settings.map((setting) => [setting.slice(0, setting.indexOf('=')), setting.slice(setting.indexOf('=') + 1)])) };
  }

  if (settings.length !== 1) {
    throw new Error('Give the dock directory: ferrydock remote add <name> <path>');
  }

  return { type: 'local', path: settings[0] };
};
