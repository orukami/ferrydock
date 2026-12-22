# Documentation Guidelines

## Titles and descriptions fit the OG image

Mintlify writes the `title` and `description` of every page over `apps/docs/images/og-background.png`, which has the ferry in the bottom right corner, from x = 840 px.

- `title`: at most **18 characters**, the length of "Commands and hooks".
- `description`: at most **90 characters**, two lines in the image.

**Why**: a longer title stays on one line and runs into the ferry; a longer description is cut off with "…".

✅ DO: `title: 'Custom connectors'`; check a new page at `/_mintlify/og/<page>.png` in the preview when it is close to a limit, wide letters (m, w, capitals) take more room.

❌ DON'T: `title: 'Write your own connector'`.
