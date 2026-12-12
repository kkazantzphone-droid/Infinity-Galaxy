# Independent replay of Gwen and the railway frame regression

Game source 2bbd3457c82983adef2f1aa1619e33dfa9432e25. Work downloaded the public offline HTML and Windows ZIP from 789e5d632cb770f0d33e895e0b5e86e03fce21c1, extracted InfinityGalaxy.exe and compared all three SHA-256 digests with the published manifest. All matched.

Work independently ran the matching revision's ticket-press browser suite against the downloaded HTML. Both ordinary entrances completed in Greek touch, German keyboard and British English mouse, including safe mistakes, replay and saved progress. The screenshot is the Greek saved-map ending. Work also ran the matching revision’s late-first-frame regression in picnic-railway.mjs against the same HTML. With a frame timestamp predating departure, the tested engine x coordinates began at 410, moved monotonically toward the picnic and ended at 133. The targeted test passed.

Local performed native execution. Its windows-results.json identifies the same executable SHA-256 and source revision and records both ticket-press and picnic-railway passing. The attached excerpt preserves the native report’s scope. Work independently checked the artifact identity and replayed the HTML.
