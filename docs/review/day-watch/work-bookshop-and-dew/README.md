# Floating Bookshop and Dew Garden feature playtests

11 December 2026. Each feature was built separately from the merged Night Watch baseline. The screenshots alongside this report show the actual browser game at first move, during play and at the ending. The narrow Greek opening and middle scenes were captured at 360 CSS pixels.

| Feature and source revision | Offline HTML SHA-256 | Desktop HTML SHA-256 |
| --- | --- | --- |
| Bookshop · 2125de50ea631c9767d78272351480f355dab14b | 11fecadc3773a96e42c2cc5e02b429b9846ac6ad742cd190dddef251286bb3a8 | 9f4b2a194b1d7fa6a1261f4e29923098c7a7fdaf103b787ceb2934fb25b0b996 |
| Dew Garden · d11ff3a13febb38bbe36ee0bd0f614db0ab6757a | c16c1c0993c1d37549243793040e5a6043fad770b0c98090d3653949f6298b1d | 1563e2ca1c3c42f3ed274c7499301751297fa87235de4f2dd60a34edd8956798 |

The portable entry is `.cache/galaxy-delivery/Infinity-Galaxy.html`. At each listed revision the frozen installation and project verification used Node 24.21.0, Corepack 0.36.0 and pnpm 12.9.1. The Bookshop gate passed 131 unit tests. Dew Garden passed 129, including an exhaustive check that every legal distribution of the five drops can reach a flowering garden.

Chrome for Testing headless shell 159.0.8154.59 opened each standalone HTML offline from the harbour and the synthetic three-beacon save. Six routes per feature covered Greek touch, German keyboard and English mouse. These exercised a mistake, recovery, early exit, mid-story closure and reopening, ending, replay and return focus. The portable saved file retained its original bytes. No external requests or page errors occurred in these routes.

For the desktop preview, the repository desktop builder generated `.cache/desktop-preview/game.html`. The same browser rendered it under the desktop game's own origin in isolated synthetic profiles. Both normal entries reached the ending in each locale. Comet and Moon retained their raw saved values, Sun remained empty, and Numeria reopened on the unfinished sequence. These six desktop routes per feature exercise the web interface. Local's separate native launch on an extracted Windows ZIP is required for promotion on PR #3.

The original full-width English ending and narrow Greek and German endings are reproduced as WebP files here. Raw route output is alongside them. The legacy Atlas screenshot-equality assertion at line 197 differed under this headless shell for each locale, also on the unchanged Night Watch main. Keep the installed Chrome results at the integration revision separate.
