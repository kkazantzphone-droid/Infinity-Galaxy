# Playing the 49-story checkpoint

On the Windows start screen, choose the gold gull on the boat marked **Παίξε με τους γλάρους** (**Play with the gulls**). On the four-world map, the same picture opens the voyage beside **Ιστορίες με εικόνες** (**Picture stories**). That second button takes you straight to the newest painted cards. Choose **Πίσω στον χάρτη μου** (**Back to my map**) to return to the same four worlds. The gull voyage opens without a flight code or a change of ship.

[Greek start screen](1920-viewport-01-cold-title.png) · [Gull voyage after one tap](1920-viewport-02-title-gulls.png) · [Three-beacon map](1920-viewport-03-continue-map.png) · [Same map after closing and reopening](1920-viewport-05-cold-continue-map.png)

The eight new stories let children focus Pru’s lantern, lift flowers in Crow’s pitchers, build Marnie’s stone arches, separate colours for Asha’s butterfly wings, spin Tula’s wool, send knocks on Pax’s tin-can lines, find and patch Mira’s bicycle leaks and drive Pippa’s pumpkin wagon. Each ending uses the choices the child made. [Playthrough pictures and instructions for all 49 stories](README.md)

## What ran

- The pinned source checks passed, including 292 unit tests and 336 shipped Chrome tests. [Results](project-checks.json)
- All 294 ordinary offline story routes passed on the first run, covering both entrances, three languages, touch, keyboard and mouse. Four of the 16 additional checks timed out while opening the local HTML in parallel Chrome processes. All four passed when run individually on the identical file, including the two railway orders, the alternate flipbook, 26 window swipes and 16 immediate returns to the map. [First run](portable-first-pass.json) · [Completed check](portable-results.json)
- In the extracted Windows game, 47 of 49 boards passed on the first run, including all eight additions. The test connection to the newly opened window failed for Effie and Cleo. Both completed their entire route in fresh synthetic profiles on the same EXE, including close and reopen. The combined record preserves both attempts. [Windows results](windows-results.json)
- At 320, 360 and 1280 pixels wide, the first illustrated action for each of the 49 boards was inside the opening view. An unfinished three-beacon voyage and the existing synthetic ship slots survived the side trips. [First actions](first-pictured-actions.json) · [Saved-map shortcut](picture-story-shortcut-windows-extra.json) · [Windows gull voyage](title-and-gulls-windows.json)

## Changes found by playing

The 16 earlier Night Watch stories also passed on their first run in this exact Windows build. Each was opened from the ordinary start screen and a synthetic saved map. [Sixteen earlier stories](sixteen-night-chapters-windows.json) · [Earlier voyages and saved slots](legacy-voyages-windows.json)

Sorrel’s first tap on Map could disappear after a fast swipe that ended outside the puzzle. A prior unpublished Windows build missed four rapid taps across both entrances. On the corrected EXE the first tap worked in all six trials. The same HTML passed all 16 immediate-return cases. Edda’s snowplough also now starts its first animation sample on the lane. [Windows window test](starlight-window-windows-extra.json) · [Offline window test](sorrel-first-map-offline.json) · [Windows snowplough test](snowplough-windows-extra.json)
