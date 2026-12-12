# Infinity Galaxy for Android

The app runs the game on the phone from its first launch. The gold boat on the title screen starts the gull voyage. Selecting a ship opens one of the three local save slots. To keep the current position when leaving a voyage, return to that ship on the next launch. Picture stories can be replayed from their cards.

## Build a private test APK

The wrapper packages the shared desktop game at the checked-out revision. An Android stylesheet compacts the title illustration on short screens so the child can see the gold boat, ship chooser and picture book together. The game script, artwork, language choices and ship save format come directly from the shared renderer. JavaScript and DOM storage run on one private local origin. The Android file picker handles checkpoint imports and exports.

Use Python 3.11 or newer, JDK 21, Android Build Tools 36.0.0, the API 36 platform and a private keystore with alias `infinity-galaxy`. Expose the keystore and key password only to the build process in `ANDROID_KEYSTORE_PASSWORD`. Keep that signing identity for subsequent installs over the same package.

```text
python android/build.py --jdk JDK_DIRECTORY --tools BUILD_TOOLS_DIRECTORY --platform PATH_TO_ANDROID_JAR --keystore PRIVATE_KEYSTORE --output OUTPUT_APK
```

Use the Node version from `.node-version` and install the pinned dependencies with `corepack pnpm install --frozen-lockfile`. By default the build runs `desktop/build-game.mjs` to compile the checked-out game. To package a separately verified game, pass both `--game PATH_TO_GAME_HTML` and `--game-sha256 EXPECTED_DIGEST`. The build prints the shared renderer digest, adds the phone layout, signs the APK, verifies its signature and alignment, and reads back the packaged game to verify its digest. The APK includes the game, artwork, application icon and license notices. Keep APKs and keystores outside the source tree.
