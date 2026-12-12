# Windows verification for the browser test correction

Source `a988f355b48b3e95bdc179c217b79300e9cd6db7` changes how the browser test transfers a synthetic saved journey. The [package comparison](package-comparison.json) covers each ZIP member from both clean builds and the game resource extracted from each executable. The [package manifest](package-manifest.json) records this rebuild.

| Identical output from both builds | Bytes | SHA-256 |
| --- | ---: | --- |
| Windows ZIP | 61421621 | `c6e2b5737a2aefcf2993c3d7a7238a4fd4778e7c57e673398d22c9b4f8f720ab` |
| Extracted x64 executable | 82478080 | `40266d5e5340978250fa0bb995f028b6519242046966786b1b549ecf91589f3f` |
| Embedded desktop renderer | 82374635 | `ef6a0004ccf815c8cfe5933bbf00c51c10f0d815d6ee629da235ec3375ceb40e` |
| Offline HTML | 82284390 | `b719ffe999da147c7e930b12bf6df5ca6406068b7164855521dffb0b07484184` |

The [ordinary Windows playthroughs](../../27ab920f68e2/ordinary-windows/README.md) ran on the first build. The [original sixteen chapters](../../27ab920f68e2/original-windows/README.md) used the same first package.

The [separate rebuild sample](cold-sample.json) used a fresh synthetic profile. It opened and returned from Greek Gulls, created a Comet flight, previewed a Spark import, cancelled and checked the original bytes, then confirmed the import and cold-reopened the same Comet. The other slots stayed pristine.

Two independent observers verified the private WebView listener on each launch. Both keyboard trials visited the same 100 consecutive pictured invitations in order.

At 360 CSS pixels, both touch controllers produced the same eight trusted contacts on the Greek Gulls invitation and return button. The original controller spent 298 ms locating the controls. The alternative spent 109 ms and used the stationary on-screen centre 8 times. The [touch comparison](touch-comparison.json) lists the controls in order.

- [rebuilt greek gulls](rebuilt-greek-gulls.png)
- [verified original and preview](verified-original-and-preview.png)
- [confirmed cold comet](confirmed-cold-comet.png)

The [SHA-256 ledger](sha256.txt) covers the evidence and index.
