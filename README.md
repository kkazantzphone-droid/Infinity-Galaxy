# Infinity Galaxy

Pilot a scout from Star Harbour, rescue a stranded ferry and explore four puzzle worlds. Bring the boats home through Tideglass Lighthouse, then find a brass compass and follow the gulls to the island light. Both editions offer draft Greek (el-GR), British English (en-GB) and German (de-DE). The [player guide](docs/INFINITY_GALAXY_FIRST_MISSION.md) explains the controls, the Star Atlas and the flight codes.

Choose a painted story picture at Star Harbour, on the four-world map or on the Windows start screen. You can deliver letters at the cloudwhale post office, weave a festival flag on Juniper’s loom or ride the puffin’s balloon. The map picture in each story takes you back to your flight.

## Play

On the Windows start screen or the four-world map in either edition, tap the gull on the boat (**Παίξε με τους γλάρους** / **Play with the gulls**). Follow the pictured cue to sail. The map button takes you back, and your story stays where you left it.

| Edition     | Open                                                                                                                                                                                                       | Continue a flight                                                                                                                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browser     | Open `Infinity-Galaxy.html` directly in a modern desktop browser. It contains the game, artwork and notices in one file and works offline.                                                                 | **Save game** creates a playable HTML copy. Open it later, import a saved flight or enter its code.                                                                                                 |
| Windows x64 | Extract `Infinity-Galaxy-Windows-x64.zip` and launch `InfinityGalaxy.exe` with its companion files beside it. Windows needs .NET Framework 4.8 or later and the Microsoft Edge WebView2 Evergreen Runtime. | Choose one of three ships to resume its local slot. An import previews the replacement before you confirm. The profile, local origin and slot keys are compatible with the earlier Windows edition. |

## Build from source

Use Node **24.21.0**, Corepack **0.36.0** and the project-pinned pnpm **12.9.1**. Run the following in the repository root. PowerShell users can keep the downloaded package manager inside the checkout with `$env:COREPACK_HOME = Join-Path $PWD '.cache/corepack'`. The first install needs access to the package registry.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm verify
node scripts/build-infinity-galaxy.mjs
```

`verify` checks formatting, lint, strict TypeScript and the unit suite, then builds the portable game. The last command also runs that build directly. It writes `.cache/galaxy-delivery/Infinity-Galaxy.html` and accepts an output directory as its first argument.

### Windows package

Use 64-bit Windows, PowerShell 7, .NET Framework 4.8 or later with the framework assemblies, and .NET SDK **10.0.401**. From the same checkout run:

```powershell
.\desktop\build.ps1
```

The script packages the x64 host, its embedded game, Microsoft WebView2 redistributables and licence notices into `.cache/windows-game/Infinity-Galaxy-Windows-x64.zip`. It uses the pinned **Microsoft.Web.WebView2 1.0.3967.48** SDK and checks the redistributable hashes. For an offline build with a previously unpacked copy of that SDK, pass `-WebViewSdkDirectory <directory>`. The Evergreen Runtime is needed to play on Windows.

### Browser checks

With Google Chrome installed and the portable game built, run:

```sh
node --test tests/e2e/portable-flight.mjs tests/e2e/galaxy-atlas.mjs tests/e2e/desktop-flight-import.mjs tests/e2e/portable-gulls-trip.mjs
```

These tests use synthetic flights to exercise portable saves, Tideglass and the island crossing, the three-language atlas and the Windows interface's import flow in Chrome.

To check the Windows host, extract the ZIP, close any running copy of Infinity Galaxy, and run `node tests/e2e/native-gulls.mjs "<path to extracted InfinityGalaxy.exe>"`. It uses a fresh test profile to check the compass voyage's saved positions and that a side trip preserves an unfinished story.

## Source and notices

The framework-independent flight rules live in `src/domain/infinity-galaxy/`, with language copy in `src/presentation/localisation/`. Both entries share the React game in `src/ui/infinity-galaxy/`. The Windows host and packaging scripts live in `desktop/`.

The original project code is licensed under [Apache-2.0](LICENSE). The browser file embeds the [runtime notices](public/THIRD_PARTY_NOTICES.txt). The Windows package also includes the [WebView2 redistribution terms](desktop/WEBVIEW2-LICENSE.txt) and the [upstream third-party notice](desktop/WEBVIEW2-NOTICE.txt).
