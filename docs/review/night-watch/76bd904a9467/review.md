# Lantern Ferry and Harbour Chimes review

The tested source was `76bd904a946791ab907c1602d184c7d3c15f825d`. The ten-story build at `f9737cf62a1b9a989a429550da6215cd6fa943c3` remains the accepted download while two issues are open.

1. The pinned verification command stops at ESLint. The ferry title helper at `src/ui/infinity-galaxy/beaver-ferry/BeaverFerry.tsx:39` triggers `react-refresh/only-export-components`. Formatting, the three TypeScript checks, all 113 unit tests, the portable build and all 50 shipped Chrome results passed when run independently.
2. In the ferry, use the keyboard to balance the third load and activate **Cross**. The festival painting appears, but keyboard focus falls to the document body. Tab reaches **Play again**. Activate it and focus falls to the body again. The next Tab reaches **Move left**. This occurred in the offline HTML and the extracted Windows game. On the 320-pixel German saved map, placing all eight lanterns on one end also disabled the selected arrow and dropped focus. The next Tab reached **Cross** after moving all eight left, or **Map** after moving all eight right. **Map** and **Escape** returned focus to the original invitation and preserved the flight.

The raft's first uneven load held at three lanterns left and one right when the player tried to cross. The player could move lanterns between ends and cross with two, three, then four lanterns per side. The playable plank changed tilt discretely. The larger beaver illustration stayed still until it changed to the festival painting. All eight lanterns remained visible when crowded onto one end at 320 pixels.

The integrator can split the title and copy into a sibling module, move focus to the ending heading or Replay after the last crossing, and restore visible focus on the opening after Replay. If a transfer empties one end, focus can stay on a keyboard-operable control that lets the child move a lantern back.

The local candidate HTML SHA-256 is `9da63382f086b88a276b524ad1f0f7c49c096c4528d7d2fbc76c60ba727c0011`. The candidate ZIP is `8b5321dd085314b9dfbd3a692ff6f8ccecd706a43485e7cd9da4887f7f91891a`. The extracted x64 executable is `2cada0257f4855dca6164d8a0311e4f6ce26d01f314a5d3c3fc00ff48ee06937`.

All twelve stories reached their endings from the title and from an unfinished three-beacon flight in the extracted Windows game. The first run missed the Theatre and Choir invitations during rapid automated Tab input on two cold starts. On the full rerun, keyboard focus entered Theatre in 12 Tabs and Choir in 16. The same executable passed all twelve boards together and twelve focused regressions. Both native run records are included. The 72 offline routes are recorded in `offline-results.json`.
