export type FormatBytesArgs = {
  bytes: number;
};

// Binary units, one decimal: `14.2 GB` reads faster than 15248000000 in a status table.
export const formatBytes = ({ bytes }: FormatBytesArgs) => {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${unitIndex === 0 ? value : value.toFixed(1)} ${units[unitIndex]}`;
};
