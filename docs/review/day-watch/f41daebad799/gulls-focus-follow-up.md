# Returning from Gulls with the keyboard

These follow-up measurements used the 140-story desktop title screen. Each trial opened Gulls, returned to the title, and used a real Tab key in a fresh Greek or German profile. At 160 CSS pixels the browser used twice-normal pixel density. The other widths were 360 and 1280 CSS pixels.

At 160 CSS pixels, 5 of 6 reads taken immediately after Home found focus on the document body. On the next animation frame, 6 of 6 found focus on Gulls, and the next Tab reached Choose Ships in 6 of 6. After reopening using the keyboard, a Tab sent immediately after Home left focus on Gulls in 6 of 6 trials.

| Requested wait after Home | Width | First Tab reached Choose Ships | First Tab stayed on Gulls | Observed click-to-Tab interval |
| --- | ---: | ---: | ---: | ---: |
| 0 ms | 160 px | 3/4 | 1/4 | 27.9–56 ms |
| 0 ms | 360 px | 0/4 | 4/4 | 21.8–26 ms |
| 0 ms | 1280 px | 1/4 | 3/4 | 20.7–28.6 ms |
| 50 ms | 160 px | 4/4 | 0/4 | 84.7–108 ms |
| 50 ms | 360 px | 4/4 | 0/4 | 77.1–101.5 ms |
| 50 ms | 1280 px | 4/4 | 0/4 | 82.6–96.6 ms |
| 150 ms | 160 px | 4/4 | 0/4 | 177.6–214.2 ms |
| 150 ms | 360 px | 4/4 | 0/4 | 180–189.1 ms |
| 150 ms | 1280 px | 4/4 | 0/4 | 183.7–194 ms |

The title remained visible in all 36 trials. When the first Tab left focus on Gulls, the following Tab reached Choose Ships in 8 of 8 trials. All three empty ship slots and their stored values were preserved each time.

[Individual focus and timing measurements](gulls-focus-measurements.json)
