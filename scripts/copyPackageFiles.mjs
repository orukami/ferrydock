// npm ships what is in the package folder, so the README and the license, kept once in the root, are copied
// into libs/ferrydock before every build. The copies are gitignored.
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';

const rootDir = join(import.meta.dirname, '..');

for (const file of ['README.md', 'LICENSE']) {
  copyFileSync(join(rootDir, file), join(rootDir, 'libs', 'ferrydock', file));
}
