# Release rules for ferrydock

Read by the global `release-npm-package` skill; these rules win where they differ from it.

- **Package:** `ferrydock`, in `libs/ferrydock`. Tags are `ferrydock@<version>`.
- **Scripts (root `package.json`, pnpm):** `pnpm prepare-release` bumps the version and commits `[release] version packages`; `pnpm release` runs tsc, lint, test, build, `changeset publish` and `git push --follow-tags`. Both are guarded by `scripts/checkRelease.mjs` (on `main`, clean tree, changesets pending / none left).
- **Build:** `pnpm run build` copies the root `README.md` and `LICENSE` into `libs/ferrydock` (gitignored), then tsup writes `libs/ferrydock/dist`.
- **Expected files in the tarball:** `package.json`, `README.md`, `LICENSE`, `CHANGELOG.md`, `dist/cli.js`, `dist/index.js`, `dist/core.js`, `dist/index.d.ts`, `dist/core.d.ts`. No source maps.
- **Bundle:** only `@ferrydock/*` (core and the connectors) is inlined; `ferrydock/core` stays an external import of the package's own `./core` entry; everything else is a `require` of a package in `dependencies`.
- **Smoke test:** `node libs/ferrydock/dist/cli.js --version` and `--help` (every command, `sync` included).
