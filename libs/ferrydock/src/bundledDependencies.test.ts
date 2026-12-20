import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const libsDir = join(__dirname, '..', '..');

// The private packages are bundled into ferrydock, so npm installs only what ferrydock itself lists.
test('Should list every runtime dependency of the bundled packages in ferrydock', () => {
  const { dependencies } = JSON.parse(readFileSync(join(libsDir, 'ferrydock', 'package.json'), 'utf8'));

  for (const name of readdirSync(libsDir).filter((name) => name !== 'ferrydock')) {
    const bundled = JSON.parse(readFileSync(join(libsDir, name, 'package.json'), 'utf8'));

    for (const [dependency, range] of Object.entries(bundled.dependencies ?? {})) {
      expect({ package: bundled.name, dependency, range: dependencies[dependency] }).toEqual({ package: bundled.name, dependency, range });
    }
  }
});
