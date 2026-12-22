# Commit rules (ferrydock)

Extends the global `commit-fast` skill.

## Scopes

Added to the skill's defaults:

- `[docs]` – `apps/docs`

## Precommit checks

### README and docs stay in line with the commit

Runs before every commit, whatever is staged.

- Read `README.md` and the pages of `apps/docs` the staged change touches against it: commands and their options, config fields and defaults, `track` globs, pointer and preview files, paths on the disks, connectors and their options, messages, the exports of `ferrydock` and `ferrydock/core`, and the examples. Find the pages by searching `apps/docs/**/*.mdx` for the changed names, not only by their titles.
- A new command gets its page in `apps/docs/commands/`, a new built-in connector its page in `apps/docs/connectors/` and its mention in `connectors/overview.mdx`, a new concept its page in `apps/docs/concepts/`; each new page also gets an entry in `docs.json`. A new or changed error message a user can meet goes to the page of the command or connector that prints it, a new or lifted limit to `limitations.mdx`.
- A renamed or deleted page needs an entry in `redirects` of `docs.json`.
- In every staged `apps/docs/**/*.mdx`, `title` has at most 18 characters and `description` at most 90, so they fit the OG image (see `.claude/guidelines/documentation.md`). A longer one stops the commit: propose a shorter wording.
- `apps/docs/changelog.mdx` is not touched here: it is written when releasing, so it never lists anything unreleased.
- Fix anything the change makes wrong, outdated or missing yourself in the working tree, without staging it. Then stop before committing: list each change in one line and ask the user to look it over, so it lands in **the same commit** as the code.
- When anything in `apps/docs` is staged or was fixed, run `pnpm --filter @ferrydock/docs broken-links`; a broken link stops the commit.
- When nothing needs changing, say so in one line and commit.
