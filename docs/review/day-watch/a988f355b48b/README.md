# The 125-story Windows and offline build

On Windows, extract the ZIP and open **InfinityGalaxy.exe**. The gull on the boat opens **Παίξε με τους γλάρους** from the start screen. Choose **Διάλεξε με εικόνες** to browse the other adventures by picture. The browser edition opens directly from the downloaded HTML. [Playable downloads](../../../../play/README.md)

All 125 Day Watch stories reached their endings in the offline HTML and the extracted Windows executable. The gallery links each story to its narrow-screen opening and both endings. The full routes ran on the original [source 27ab920f68e2](https://github.com/kkazantzphone-droid/Infinity-Galaxy/commit/27ab920f68e2b981c5c75d1ff9cbd5ae3dd5d2de). [Playthrough records and pictures](../27ab920f68e2/README.md)

The first desktop import regression disconnected while sending the large, locally mocked test document to Chrome. [Source a988f355b48b](https://github.com/kkazantzphone-droid/Infinity-Galaxy/commit/a988f355b48b3e95bdc179c217b79300e9cd6db7) changes the test to send the same document in smaller pieces. It verifies the complete document hash before exercising preview, cancel, confirmation and the second open window.

Independent builds of both revisions produced identical portable HTML, desktop renderer, Windows ZIP and extracted EXE. All eight ZIP members matched. [Byte comparisons](byte-comparison.json) · [Playable file hashes](playable-files.json)

A fresh replay on the rebuilt HTML took Moa’s bird workshop from the harbour and the saved map to its ending with Greek touch, German keyboard and English mouse. The three-beacon flight reopened and the fourth world could still be completed. [Six routes and ending pictures](offline-cold-replay/results.json)

The independently rebuilt Windows executable also opened the Greek gull voyage, previewed a synthetic flight, preserved the existing slot on cancellation and resumed the confirmed flight after a full close and relaunch. [Cold Windows playtest and screenshots](rebuilt-windows/README.md)

The corrected source passed its pinned project gate (689 unit tests in 148 files). The first installed-Chrome run passed 756 of 759 checks. Fresh, same-source repeats of the affected suites passed all 10 checks. [First results and repeats](project-checks.json)

| Download | SHA-256 |
| --- | --- |
| Offline HTML | `b719ffe999da147c7e930b12bf6df5ca6406068b7164855521dffb0b07484184` |
| Windows x64 ZIP | `c6e2b5737a2aefcf2993c3d7a7238a4fd4778e7c57e673398d22c9b4f8f720ab` |
| Extracted InfinityGalaxy.exe | `40266d5e5340978250fa0bb995f028b6519242046966786b1b549ecf91589f3f` |
