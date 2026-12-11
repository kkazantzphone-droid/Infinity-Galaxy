import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright-core';

const origin = 'https://game.math-adventure.invalid/index.html';
function windows(command) {
  return execFileSync(
    'pwsh',
    ['-NoProfile', '-NonInteractive', '-Command', command],
    {
      encoding: 'utf8',
      windowsHide: true,
    },
  );
}

// Each restart uses the same temporary profile, including its real WebView2 storage.
export async function withWindowsGame(executable, run) {
  assert.equal(
    process.platform,
    'win32',
    'The native acceptance runner requires Windows.',
  );
  assert.equal(basename(executable).toLowerCase(), 'infinitygalaxy.exe');
  if (
    windows(
      'Get-Process InfinityGalaxy -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id; exit 0',
    ).trim()
  )
    throw new Error(
      'A game is already running. Close it before testing the extracted ZIP.',
    );
  const temp = await realpath(tmpdir());
  const profile = await mkdtemp(join(temp, 'ig-night-watch-'));
  let host;
  let browser;
  let previousEndpoint;
  const launches = [];

  async function open() {
    assert.ok(!host, 'Close the previous test window before restarting.');
    host = spawn(executable, [], {
      cwd: dirname(executable),
      stdio: 'ignore',
      env: {
        ...process.env,
        WEBVIEW2_USER_DATA_FOLDER: profile,
        WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:
          '--remote-debugging-address=127.0.0.1 --remote-debugging-port=0',
      },
    });
    await once(host, 'spawn');
    const started = Date.now();
    const deadline = started + 30000;
    const launch = {
      inheritedEndpointSeen: false,
      inheritedEndpointConnected: false,
      connections: 0,
    };
    launches.push(launch);
    let connectedEndpoint;
    let pageCount = 0;
    while (Date.now() < deadline) {
      if (host.exitCode !== null || host.signalCode)
        throw new Error('The extracted game exited before its menu appeared.');
      try {
        const endpoint = await readFile(
          join(profile, 'EBWebView', 'DevToolsActivePort'),
          'utf8',
        );
        const [port, path] = endpoint.trim().split(/\r?\n/);
        if (endpoint === previousEndpoint) launch.inheritedEndpointSeen = true;
        if (
          /^\d{1,5}$/.test(port) &&
          /^\/devtools\/browser\/[a-f0-9-]+$/i.test(path) &&
          (!browser?.isConnected() || endpoint !== connectedEndpoint)
        ) {
          // A cold reopen can publish its new endpoint after the old one accepted a connection.
          if (browser?.isConnected()) await browser.close();
          browser = undefined;
          browser = await chromium.connectOverCDP(
            `ws://127.0.0.1:${port}${path}`,
            { timeout: 1000 },
          );
          connectedEndpoint = endpoint;
          launch.connections++;
          if (endpoint === previousEndpoint)
            launch.inheritedEndpointConnected = true;
        }
      } catch {
        /* The private endpoint can be absent or stale during startup. */
      }
      const pages = browser?.isConnected()
        ? browser.contexts().flatMap((context) => context.pages())
        : [];
      pageCount = pages.length;
      const page = pages.find((tab) => !tab.isClosed() && tab.url() === origin);
      if (page) {
        page.setDefaultTimeout(10000);
        await page.locator('[data-desktop-menu]').waitFor();
        launch.menuMs = Date.now() - started;
        launch.menuOnInheritedEndpoint = connectedEndpoint === previousEndpoint;
        previousEndpoint = connectedEndpoint;
        return page;
      }
      await sleep(200);
    }
    throw new Error(
      `No game document appeared in the test WebView2 profile (${launch.connections} connections, ${pageCount} current pages).`,
    );
  }

  async function close() {
    if (host?.pid && host.exitCode === null && !host.signalCode) {
      const exited = once(host, 'exit');
      windows(
        `$p = Get-Process -Id ${host.pid} -ErrorAction Stop; [void]$p.CloseMainWindow()`,
      );
      if (
        !(await Promise.race([
          exited.then(() => true),
          sleep(8000, false, { ref: false }),
        ]))
      ) {
        host.kill();
        await exited;
        throw new Error('The test window did not close normally.');
      }
    }
    if (host && launches.length) launches.at(-1).hostExit = host.exitCode;
    await browser?.close();
    host = undefined;
    browser = undefined;
  }
  try {
    return await run({
      open,
      close,
      launches,
      version: () => browser.version(),
    });
  } finally {
    try {
      await close();
    } finally {
      const owned = await realpath(profile);
      assert.equal(dirname(owned), temp);
      assert.match(basename(owned), /^ig-night-watch-[0-9a-z]+$/i);
      await rm(owned, { recursive: true, maxRetries: 10, retryDelay: 250 });
    }
  }
}

// WebView2 is an existing browser context. Dispatch touch at the visible control
// through its DevTools session rather than treating a mouse click as a tap.
export async function narrowTouch(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setDeviceMetricsOverride', {
    width: 360,
    height: 740,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await session.send('Emulation.setTouchEmulationEnabled', {
    enabled: true,
    maxTouchPoints: 1,
  });
  return async (button) => {
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    assert.ok(
      box && box.width && box.height,
      'Expected a visible touch target.',
    );
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
  };
}
