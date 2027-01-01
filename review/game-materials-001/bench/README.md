# Measurement files for GAME-MATERIALS-001

Headless Edge on an NVIDIA GeForce RTX 4070 (Direct3D 11), files served from the same machine. "before" and "old" are the build at `677f5f6`; "after", "default", "enhanced" and "new" are this branch.

| Folder | What | Names |
| --- | --- | --- |
| `frame-time/` | Frame times at three fixed cameras, written by `tools/td-capture.cjs` with `BENCH=1 SYNC=1` | `s1-*`: first pass, an earlier head, "after" had the layers on. `s2-*` and `s3-*`: second and third pass on `189c5ab`; `default` is unticked, `enhanced` is `?enhanced=1` |
| `play/` | 45 s of scripted play with every shader build and every frame over 50 ms | `play-e-*`: started the moment the mode buttons opened. `play-s-*`: started after the opening work had settled. `old`, `new`, and `new-…-enh` with `?enhanced=1` |
| `menu/` | 45 s left at the menu, cold | `late-o3-auto`: old. `late-n3-auto`: new, unticked. `late-n3-auto-enh`: new, ticked |

The play and menu runs were made by scripts that are not in the repository. Times are milliseconds.
