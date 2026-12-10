# Night Watch Windows acceptance

Build the Windows x64 ZIP from the revision under test, extract all eight files into one folder and close any currently running Infinity Galaxy window. The runner needs the project’s pinned Node and installed dependencies, PowerShell 7 and the WebView2 runtime.

From the repository root, point the runner at the extracted executable. This example tests Nori’s Kite Meadow, Pip’s Shadow Theatre, Moon Moth’s Mirror Garden, Cloudwhale Post Office, Comet Orchard and Firefly Bell Choir.

```powershell
node tests/e2e/night-watch/native.mjs "<extracted folder>/InfinityGalaxy.exe" --evidence .cache/night-watch-proof
```

For a single board, put its ID after the executable path, such as `kite-meadow`. The available IDs are `kite-meadow`, `shadow-theatre`, `moon-moth`, `cloudwhale-post`, `comet-orchard` and `firefly-choir`. To record the source revision, pass `--revision` followed by the full 40-character commit used to build the ZIP. The runner computes the executable hash from the file played.

Each board gets a new temporary WebView2 profile with a synthetic three-beacon Comet, a saved Moon and an empty Sun. The game opens and closes normally. The title test tabs to the picture and reaches the ending before selecting a ship. From Comet’s map, the runner checks a wrong choice, early return, closing mid-board, reopening the original story and another full playthrough. It exercises touch at 360 × 740 in all three draft locales with reduced motion and sound off, then confirms the unfinished Numeria puzzle and original raw slot values.

The command prints a per-board JSON result and exits nonzero if any board fails. With `--evidence`, it creates a fresh output directory with the JSON, desktop opening and ending screenshots, and a narrow opening screenshot. Inspect the screenshots to assess the artwork and control layout.
