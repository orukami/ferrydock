# Changesets

A change to the published package comes with a changeset: `pnpm changeset`, pick the bump and one line for the changelog, commit the file with the change.

- `patch` – a fix that changes nothing a user relies on.
- `minor` – a new compatible feature: a new option, a new output type, a new export of `ferryassets/core`.
- `major` – a breaking change: a renamed or removed option, a changed config shape, a different output for the same config, a changed or removed export of `ferryassets` or `ferryassets/core`.

Release: `pnpm version-packages` (bumps the version, writes `CHANGELOG.md`, commit it as `[release] version packages`), then `pnpm release` (type-check, lint, test, build, publish, tag `ferryassets@<version>`, push the tags).
