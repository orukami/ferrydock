---
'ferrydock': minor
---

`init` and `add` no longer write to `.gitignore`. `ferrydock check` now also refuses a docked file that `track` does not cover, so the pre-commit hook (`ferrydock hook install`) keeps docked files out of commits. An existing ferrydock block in `.gitignore` is left as it is and can be deleted.
