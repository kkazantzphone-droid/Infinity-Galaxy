# Playing the 60-story checkpoint

On the Greek Windows start screen, choose the gold gull on a boat labelled **Παίξε με τους γλάρους**. It starts a separate trip immediately. In the 1920 × 1080 playtest, the same button on a three-beacon Comet map sailed both buoys and reached Mara’s sister. Returning and cold-opening **Continue** brought back the same map, ship slots and unfinished Numeria question. [Start-screen picture](1920-viewport-01-cold-title.png) · [Saved-map picture](1920-viewport-03-continue-map.png) · [Windows playthrough](owner-map-windows.json)

The newest picture on the story shelf is Mina carrying two picnic crumbs. On a saved map, choose **Ιστορίες με εικόνες** to reach the shelf and **Πίσω στον χάρτη μου** to return. All 60 Day stories showed a pictured first action on opening at widths of 320, 360 and 1280 pixels. On a 320-pixel phone, reaching the last of the 76 pictures through the entire shelf took 16 controlled swipes. [First pictured actions](first-pictured-actions.json) · [Shelf measurements](shelf-travel.json)

## Five new stories

- **Lio’s Snowshoe Trail.** Widen the snowshoes to cross the powder and narrow them between the trees. The map shows the trail you actually walked to deliver the buns. [Windows snowshoe playthrough](snowshoe-trail-windows-extra.json)
- **Thea’s Little Grain Mill.** Change the gap and turn the mill. Send cracked grain to the robin and fine flour to the baker. You can feed a partly milled grain back through the stones. [Windows mill playthrough](grain-mill-windows-extra.json)
- **Fern’s Pulley Loft.** Rig the rope, then lift each load to its balcony. Four supporting strands need more rope travel and less pulling force. The theatre keeps both finished rigs. [Windows pulley playthrough](pulley-loft-windows-extra.json)
- **Faye’s Foil Boat Pond.** Fold the rim, seat the toy passengers and float the hull. A low side takes on water. Lift the boat out, reshape it and launch again. Both finished boats carry the shapes and passengers you chose. [Windows foil-boat playthrough](foil-boat-pond-windows-extra.json)
- **Mina’s Crumb Trail.** Draw a scent along the forks for the ants. Watch them turn towards the strongest trail, wipe a wrong branch and guide two crumbs back along the paths you made. [Windows ant playthrough](crumb-trail-windows-extra.json)

## What passed

The pinned checks passed all 343 unit tests. The shipped Chrome suite passed all 395 checks. All 360 ordinary offline playthroughs passed on their first run. Fifteen of the sixteen standard offline support tests passed first time. Bramble’s touch cases passed but the keyboard test stopped after 70 Tabs. Its picture was at Tab 71. A retry using the actual number of controls passed on the identical HTML. Separate tests imported real historical Explorer, Navigator and Captain flight files, re-exported them, and reopened the copies offline. [Project checks](project-checks.json) · [First offline run](offline-first-attempt.json) · [Completed offline results](portable-results.json) · [Three historical flights](three-difficulty-files.json)

On the first extracted Windows run, 58 of 60 Day stories passed. The two remaining fixtures tried to read an active flight code on the Windows start screen, before a ship was selected. Fresh synthetic profiles ran the complete Mina and Thea routes with the entrance check corrected and the exact same executable. Both passed from title and saved map, including a cold reopen. All five additional physical playthroughs passed on that executable. [First Windows run](windows-first-attempt.json) · [Two full retries](windows-two-fresh-retries.json) · [Windows results](windows-results.json) · [File hashes](playable-files.json)

All 16 original Night Watch stories passed on their first run in the same extracted Windows game. [Sixteen Windows playthroughs](sixteen-night-chapters-windows.json).
