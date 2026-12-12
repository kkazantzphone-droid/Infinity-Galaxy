# Windows story playthroughs

All 125 stories completed the title and saved Comet entries on the extracted Windows executable with SHA-256 `40266d5e5340978250fa0bb995f028b6519242046966786b1b549ecf91589f3f`. Every retry ran on a fresh synthetic profile.

| Recorded attempt | Stories passed | Sum of story durations in seconds |
| --- | ---: | ---: |
| [first](first-results.json) | 124/125 | 7580.5 |
| [retry](retry-results.json) | 1/1 | 75.7 |

The [combined per-story report](combined-results.json) identifies the successful attempt for each story. Assembling it added zero playthroughs.

| Story | Attempt | Outcome | Recorded images and launch observations |
| --- | --- | --- | --- |
| bobbing-birds | first | No game document appeared in the test WebView2 profile (0 connections, 0 current pages). | [cold-3-0.png](first/bobbing-birds-cold-3-0.png) · [cold-3-before-focus-probe.json](first/bobbing-birds-cold-3-before-focus-probe.json) · [cold-3-first-painted.png](first/bobbing-birds-cold-3-first-painted.png) · [cold-3-gulls-on-original-host.png](first/bobbing-birds-cold-3-gulls-on-original-host.png) · [cold-3-gulls-on-original-host.png.json](first/bobbing-birds-cold-3-gulls-on-original-host.png.json) · [cold-3-owned-before-accessibility.json](first/bobbing-birds-cold-3-owned-before-accessibility.json) · [cold-3.json](first/bobbing-birds-cold-3.json) |
| bobbing-birds | retry | Passed both entries | [desktop-start.png](retry/bobbing-birds-desktop-start.png) · [ending.png](retry/bobbing-birds-ending.png) · [narrow-start.png](retry/bobbing-birds-narrow-start.png) |

## Windows launch timing

The verified synthetic windows and WebView connections have separate clocks. [first launch observations](first-startup-observations.json) · [retry launch observations](retry-startup-observations.json)

The [SHA-256 ledger](sha256.txt) covers the evidence and this index.
