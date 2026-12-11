# Choosing a story on a small screen

The Windows title and the saved map both open **Choose by picture** (**Διάλεξε με εικόνες**). Six illustrated books contain all 88 pictures. The original catalogue and the gold gull-and-boat button are also available. From a story, the map button returns to the picture the player chose.

The offline book check opened four stories at each of 320, 360 and 1280 pixels, including a long title and the last picture in a scrolling subject. Each of the 72 Day stories had a pictured first action in view at all three widths. The tracked picture-book suite passed all four cases. [Book routes](picture-book-offline.json) · [First actions](first-pictured-actions.json) · [Tracked results](picture-book-tracked.txt)

At 360 pixels in Greek, the ordinary first picture opened from the Windows title and saved map in 35.4 and 38.1 ms respectively. On the published 60-story build the corresponding readings were 35.5 and 59.4 ms. Each is one measured touch. The swiped card returned to the same vertical position. [72-story measurements](current72-shelf-results.json) · [60-story measurements](published60-shelf-results.json)

Nessa’s ear, near eye, far eye and nose remained visible while playing and at the ending. The offline checks used 320, 360 and 1280 pixels. The extracted Windows checks used 320, 360 and 1124 pixels of game content. [Offline portrait measurements](siphon-pools-painted-offline.json) · [Windows physical play](siphon-pools-windows-extra.json)

All 432 ordinary offline routes and all 72 ordinary Windows board runs passed on the first attempt. A separate German keyboard check stopped after 80 Tabs while looking for the older ferry card. On the same saved HTML, it took 82 Tabs to reach the ferry. Both transfer limits handed focus to the opposite control and the map returned on the first attempt. The original offline aggregate has SHA-256 `f9bdb5fbbc2e5f0296dcb1513683dbefe8aa9de9c299a4832fde591706c842df`. [Keyboard retry](ferry-82-tab-recovery.json)

Explorer, Navigator and Captain exported flights reopened from the published 60-story build and the earlier 65-story candidate. [Published 60 to 72](three-difficulty-published60.json) · [Prior 65 to 72](three-difficulty-prior65.json)

The extracted Windows game also passed all 16 original Night Watch stories. Fifteen completed on the first run. On the third Beaver Ferry launch the playtest controller could not connect. Windows showed a responding game with the Greek title and both pictured entrances. A fresh synthetic profile completed the entire ferry route on the same extracted executable, including cold relaunch, all three ship slots and unfinished Numeria. [Original run](original-windows/first-results.json) · [Window at the missed connection](original-windows/beaver-ferry-cold-3-0.png) · [Window observation](original-windows/beaver-ferry-cold-3.json) · [Complete ferry retry](original-windows/ferry-retry-results.json)
