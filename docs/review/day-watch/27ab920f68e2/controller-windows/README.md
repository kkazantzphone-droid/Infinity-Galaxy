# The third cold launch in Bobbing Birds

The first Windows playthrough failed to reconnect its private debugger on the third launch. The [connection report](connection.json) identifies the extracted game process and its independently verified WebView listener. The host opened a visible window within 1.594 seconds. Its [first richly painted frame](first-painted.png) was captured within 3.423 seconds. The loopback listener was verified within 7.370 seconds. The test received zero debugger connections before its deadline.

While that same game process remained open, the [window probe](window-response.json) recorded process 141604, visible window 41881556, the [Greek title](greek-title.png) and 149 accessible buttons. Through Windows accessibility, the test opened [Greek Gulls](greek-gulls.png) and returned to the title. The [recorded inputs](gulls-response.json) name both controls. These observations establish a usable game on this particular failed test connection.

The later debugger-response timing and fresh-profile playthrough are recorded with the [ordinary Windows attempts](../ordinary-windows/README.md). The [SHA-256 ledger](sha256.txt) covers the evidence and index.
