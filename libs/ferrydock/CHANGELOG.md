# ferrydock

## 0.6.0

### Minor Changes

- 68c2257: `init` and `add` no longer write to `.gitignore`. `ferrydock check` now also refuses a docked file that `track` does not cover, so the pre-commit hook (`ferrydock hook install`) keeps docked files out of commits. An existing ferrydock block in `.gitignore` is left as it is and can be deleted.

## 0.5.0

### Minor Changes

- c3f4dd9: Add `ferrydock sync`: copies every docked file to every connected remote that lacks it, from the local file or another connected remote, so the file does not have to be on this machine.
