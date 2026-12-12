# Windows launch and controller checks

The first Windows matrix completed 106 of 111 stories. Its five interrupted launches showed the Greek title inside their own synthetic windows. The controller could not attach to those five within its 60-second observation period. The [first launch report](first-launch-timing.json) includes the distributions for the 324 attached launches.

The interrupted Grain Mill process opened Gulls through Windows accessibility and returned to the title. A Tab delivered to that same game window then focused the ship chooser. The [accessibility capture](first-grain-accessibility.json) and [connection record](first-grain-connection.json) identify the original process. [Title](first-grain-title.png) · [Gulls](first-grain-gulls.png) · [Ship chooser focus](first-grain-ship-focus.png)

A private controller trial assigned a fresh loopback port to each launch. The runner read a shadowed variable before the listener check could start. It stopped after the fourth affected story finished its observation period. [Trial results](interrupted-controller-results.json) · [Progress](interrupted-controller-progress.ndjson) · [Initial controller manifest](initial-controller.json)

| Story | Recorded seconds | Seconds to first painted window | Gulls through Windows accessibility | Evidence |
| --- | ---: | ---: | --- | --- |
| ribbon-swings | 73.5 | 2.653 | Opened and returned | [launch](diagnostic/ribbon-swings-cold-1.json) |
| curling-pond | 71.7 | 2.138 | Opened and returned | [launch](diagnostic/curling-pond-cold-1.json) |
| pin-pictures | 73.3 | 3.258 | Opened and returned | [launch](diagnostic/pin-pictures-cold-1.json) |
| grain-mill | 72.6 | 2.581 | Opened and returned | [launch](diagnostic/grain-mill-cold-1.json) |

After correcting the variable, all five fresh-profile repeats completed both ordinary entries and the save checks. All 15 observed listeners matched the running game, its private test profile and process tree. The longest time to an actionable title among these launches was 6.768 seconds. [Corrected controller manifest](corrected-controller.json) · [Repeat launch report](repeat-launch-timing.json)

The [SHA-256 ledger](sha256.txt) covers the evidence and index.
