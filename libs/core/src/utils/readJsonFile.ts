import { readFileSync } from 'node:fs';
import { z } from 'zod';

export type ReadJsonFileArgs<Schema extends z.ZodType> = {
  path: string;
  schema: Schema;
};

// Every JSON ferrydock reads (config, pointers, disk markers) is parsed with its schema, and a broken one
// names the file, because the fix is always to open that file.
export const readJsonFile = <Schema extends z.ZodType>({ path, schema }: ReadJsonFileArgs<Schema>) => {
  let raw: unknown;

  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`);
  }

  const result = schema.safeParse(raw);

  if (!result.success) {
    throw new Error(`${path} is not valid:\n${z.prettifyError(result.error)}`);
  }

  return result.data as z.output<Schema>;
};
