# Day Watch story playthroughs on Windows

Both ordinary entries completed for all 90 stories on executable `81aac00f618e028127681a3d9083982aada4525d83b4f480616c63a0fb241cf3`. Each complete story record comes from a single run on a synthetic profile.

- [First attempt](first-results.json) completed 84/90 stories in 3588.5 summed board-seconds.
- [Fresh-profile repeat](retry-results.json) completed 6/6 stories in 217.7 summed board-seconds.
- [Combined per-story report](combined-results.json) identifies the source run for every story and records zero additional playthroughs.

Four cold starts reached a visible, responding Greek title window before cleanup. The test runner could not attach to its private WebView connection. The two remaining first attempts reached their final touchscreen pictures, where the Playwright tap helper rejected the attached browser context. The repeat delivered those two taps with the same trusted touchscreen input used elsewhere in the Windows suite. The [input fixture changes](touch-fixture/manifest.json) identify both calls and the [supplemental input check](touch-fixture/portable-input-results.json) records the portable replay.

| Story | Original observation | Full retry |
| --- | --- | --- |
| string-puppets | [First-attempt picture](first/string-puppets-cold-3-0.png) · [Window and connection report](first/string-puppets-cold-3.json) | [Title entry](retry/string-puppets-desktop-start.png) · [Ending](retry/string-puppets-ending.png) · [Narrow entry](retry/string-puppets-narrow-start.png) |
| tangram-parade | [First-attempt picture](first/tangram-parade-failure.png) | [Title entry](retry/tangram-parade-desktop-start.png) · [Ending](retry/tangram-parade-ending.png) · [Narrow entry](retry/tangram-parade-narrow-start.png) |
| pin-pictures | [First-attempt picture](first/pin-pictures-failure.png) | [Title entry](retry/pin-pictures-desktop-start.png) · [Ending](retry/pin-pictures-ending.png) · [Narrow entry](retry/pin-pictures-narrow-start.png) |
| bottle-divers | [First-attempt picture](first/bottle-divers-cold-3-0.png) · [Window and connection report](first/bottle-divers-cold-3.json) | [Title entry](retry/bottle-divers-desktop-start.png) · [Ending](retry/bottle-divers-ending.png) · [Narrow entry](retry/bottle-divers-narrow-start.png) |
| skipping-pond | [First-attempt picture](first/skipping-pond-cold-3-0.png) · [Window and connection report](first/skipping-pond-cold-3.json) | [Title entry](retry/skipping-pond-desktop-start.png) · [Ending](retry/skipping-pond-ending.png) · [Narrow entry](retry/skipping-pond-narrow-start.png) |
| dew-garden | [First-attempt picture](first/dew-garden-cold-2-0.png) · [Window and connection report](first/dew-garden-cold-2.json) | [Title entry](retry/dew-garden-desktop-start.png) · [Ending](retry/dew-garden-ending.png) · [Narrow entry](retry/dew-garden-narrow-start.png) |

## Physical play on the saved map

- [leapfrog-picnic](physical/leapfrog-picnic-map-two-actual-parties.png)
- [bottle-divers](physical/bottle-divers-map-actual-hook-and-shell-turtle.png)
- [snow-globes](physical/snow-globes-map-both-personal-globes.png)
- [picture-cubes](physical/picture-cubes-map-two-personal-pages.png)
- [drawing-arm](physical/drawing-arm-map-linked-pens-0.png)
- [pin-pictures](physical/pin-pictures-map-side-zoom-shell.png)
- [curling-pond](physical/curling-pond-map-polished-0.png)
- [tangram-parade](physical/tangram-parade-map-magnified-boat.png)
- [string-puppets](physical/string-puppets-map-recorded-pose-1.png)
- [marble-hills](physical/marble-hills-map-failed-crest-bell.png)

The [SHA-256 ledger](sha256.txt) covers the reports and images in this folder.
