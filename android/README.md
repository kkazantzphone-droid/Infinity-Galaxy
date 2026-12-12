# Infinity Galaxy for Android

The app runs the game on the phone from its first launch. The gold boat on the title screen starts the gull voyage. Selecting a ship opens one of the three local save slots. To keep the current position when leaving a voyage, return to that ship on the next launch. Picture stories can be replayed from their cards.

## Build a private test APK

This wrapper packages the desktop renderer from the Day Watch handoff at `dfc7c70bc897ffbfa1dc1c321cd08240e3820146`. The build checks the renderer's SHA-256 before packaging and again inside the signed APK. JavaScript and DOM storage run on one private local origin. The Android file picker handles checkpoint imports and exports.

Use Python 3.11 or newer, JDK 21, Android Build Tools 36.0.0, the API 36 platform and a private keystore with alias `infinity-galaxy`. Expose the keystore and key password only to the build process in `ANDROID_KEYSTORE_PASSWORD`. Keep that signing identity for subsequent installs over the same package.

```text
python android/build.py --jdk JDK_DIRECTORY --tools BUILD_TOOLS_DIRECTORY --platform PATH_TO_ANDROID_JAR --keystore PRIVATE_KEYSTORE --output OUTPUT_APK
```

By default the build runs the project's `desktop/build-game.mjs`, which uses the repository's pinned Node and package dependencies. An existing compiled renderer can be supplied with `--game PATH_TO_GAME_HTML`. The script verifies the same digest in either case. The signed APK includes the game, artwork, application icon and license notices.
