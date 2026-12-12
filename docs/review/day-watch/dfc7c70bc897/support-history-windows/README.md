# Windows supplemental attempts

The extracted game used executable SHA-256 `267d13f9fd99aa81e1ce4dafbc4e58e0d402a291b5b8e4b66ff49143f51adc82`. The [complete timing record](all-attempts.json) identifies first runs and repeats. Each original timing file is preserved byte for byte.

The German title route through Yrsa’s Sandglass Tea Room passed. The first Greek route opened at 360 CSS pixels and immediately resized the working board to 320. Its measurement found the smaller clock at 40.44 pixels across before the test stopped. The [first title result](original-clock-title.json), [log excerpt](original-clock-route.txt), [measurement](original-clock-measurement.json) and [screenshot](map-failure-1797062910870.png) preserve that attempt.

On the complete same-executable repeat the Greek shelf opened at 320 pixels before entry. The two clocks, next-event lever and serving cup each measured 46 pixels on three consecutive rendered frames. Both guest recipes, hand turns, cancellations, moving sand, saved cups and original ship slots passed from both entries. The [full repeat](../sandglass-tea-room-windows-extra.json) contains the measured frames and geometry.

A [separate four-route offline comparison](separate-offline-clock-comparison.json) reproduced the transient 40.44-pixel measurement when resizing from 360 pixels. Both handles regained 46 pixels on the next rendered frame, about 32 milliseconds later. All four real taps 21.5 pixels off centre flipped the small clock exactly once.

On the first German run of Dagny’s Picnic Cable Car, the rabbit remained at x421 during one sampled move on the fourth crossing. The hand’s expected position was x401.26. The [first measurement](original-cable-measurement.json), [log excerpt](original-cable-route.txt) and [screenshot](title-failure-1797063150217.png) preserve the interruption. The first run did not record delivered pointer coordinates.

The [complete two-route repeat](../picnic-cable-car-windows-extra.json) recorded trusted pointer events and successive rendered coordinates on the same executable. On the repeated fourth crossing, the rabbit moved from x421 to x401.259986 and then x374.000004. All 62 held-picture observations across 31 grasps matched on their first sampled frame. The subsequent handoffs, both picnic endings, both replays and saved ship data passed. The original frozen sample did not recur.

- [Attempt 1 timing](attempt-1-timings.json) from `support-20261212T063505083Z`.
- [Attempt 2 timing](attempt-2-timings.json) from `support-20261212T080953796Z`.
- [Attempt 3 timing](attempt-3-timings.json) from `support-20261212T081417504Z`.

The [original log hashes](original-log-digests.json) identify the unedited private logs. The [file ledger](sha256.txt) covers the public excerpts and stored evidence.
