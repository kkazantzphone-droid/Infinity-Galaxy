# Local 143-story candidate

Vilma’s Berry Supper, Enid’s Lantern Chain and Aino’s Roller Pump follow the previous 140 entries in their original order. This candidate also includes Marta’s direct ladybird controls. The four integrated module trees match their supplied Git revisions.

All 24 maintained entrance and language cases passed on the first attempt. Each story ran from the fresh harbour and a saved three-beacon map using Greek touch, German keyboard and English mouse. The project passed formatting, lint, three TypeScript configurations and 767 tests across 167 files. [Candidate and build identity](candidate.json) · [Individual route logs](ordinary/)

## Physical play at 320 CSS pixels

Six of eight additional first attempts passed. Vilma removed two berries from a five-berry serving, Enid’s centre lantern drag changed the chain from span 8 and length 8 to span 8 and length 11, and Aino’s pump moved one unit of water along the hose. Each passed from both entrances and reached its two kept outcomes. The photographs show the illustrated headers and the playable serving tray, chain, pump and paper ribbon. [First attempts and photograph hashes](first-direct.json) · [First and final photographs](pictures/)

Marta’s ladybird moved from station 0 to station 1 in both initial attempts. The following Home tap left the board open for the full 7.5-second observation on each entrance. The two original sweep traces ran from (264.54, 366.22) to (212.27, 401.52). Separate instrumented trials captured the actual Home target and event timing.

| Entry | Requested pause (ms) | Measured drag release to Home touch (ms) | Home touch (CSS px) | Outcome |
|---|---:|---:|---|---|
| harbour | 0 | 158 | 160.00, 613.95 | Stayed open. Second tap closed |
| harbour | 800 | 939 | 160.00, 613.95 | Closed on first tap |
| saved | 0 | 157 | 160.00, 613.95 | Stayed open. Second tap closed |
| saved | 800 | 940 | 160.00, 613.95 | Closed on first tap |

The immediate first Home touches delivered trusted pointer and touch events. Chrome emitted a click on the second tap. Each 800 ms trial closed on the first tap. Both ending photographs came from the immediate-trial repeats after recovery. The original first attempts remain recorded separately. [Trusted touch, click and retention traces](marta-repeats.json)

These results cover the four changed stories. The complete 140-story run belongs to the candidate’s parent. [Parent candidate](../057b608ef96e/README.md)

The four changed stories also passed their ordinary entries and endings in the extracted Windows game. Twelve cold starts covered the painted controls, replay, focus on return and synthetic ship saves. [Windows playthroughs and 28 screenshots](native-four/README.md)
