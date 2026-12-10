import assert from 'node:assert/strict';

const root = '[data-kite-meadow]';
const swap = (page, slot) => page.locator(`[data-kite-swap="${slot}"]`);
const opening = [2, 0, 3, 1];

async function strings(page, order, crossings) {
  const phase = crossings === 0 ? 'straight' : 'sorting';
  const board = page.locator(
    `${root}[data-kite-phase="${phase}"][data-kite-order="${order}"]`,
  );
  await board.waitFor();
  const lines = await board
    .locator('line[data-kite-line]')
    .evaluateAll((nodes) =>
      nodes.map((line) => {
        const id = Number(line.dataset.kiteLine);
        const svg = line.ownerSVGElement;
        function endpoint(at) {
          const p = line
            .getPointAtLength(at)
            .matrixTransform(line.getScreenCTM());
          return { x: p.x, y: p.y };
        }
        function tied(point, selector) {
          const box = svg.querySelector(selector).getBoundingClientRect();
          return (
            box.width > 0 &&
            box.height > 0 &&
            Math.hypot(
              point.x - box.x - box.width / 2,
              point.y - box.y - box.height / 2,
            ) < 1
          );
        }
        const top = endpoint(0);
        const bottom = endpoint(line.getTotalLength());
        const kite = svg.querySelector(`[data-kite-id="${id}"]`);
        const reel = svg.querySelector(`[data-kite-reel="${id}"]`);
        const silhouette = kite.querySelector('path').getAttribute('d');
        const style = line.ownerDocument.defaultView.getComputedStyle(line);
        return {
          id,
          top,
          bottom,
          silhouette,
          matches:
            silhouette ===
            reel.querySelector('svg').querySelector('path').getAttribute('d'),
          visible:
            style.stroke !== 'none' &&
            Number.parseFloat(style.strokeWidth) > 0 &&
            Number(style.opacity) > 0,
          tied:
            tied(top, `[data-kite-knot="${id}"]`) &&
            tied(bottom, `[data-reel-knot="${id}"]`),
        };
      }),
    );

  const sorted = lines.sort((a, b) => a.top.x - b.top.x);
  assert.deepEqual(
    sorted.map((line) => line.id),
    [0, 1, 2, 3],
  );
  assert.deepEqual(
    sorted.toSorted((a, b) => a.bottom.x - b.bottom.x).map((line) => line.id),
    order,
  );
  assert.equal(new Set(sorted.map((line) => line.silhouette)).size, 4);
  for (const line of sorted) {
    assert.ok(
      line.visible && line.matches && line.tied,
      'Expected a visible line joining matching kite and reel ' + line.id,
    );
    assert.ok(
      line.top.y < line.bottom.y &&
        Math.abs(line.top.y - sorted[0].top.y) < 1 &&
        Math.abs(line.bottom.y - sorted[0].bottom.y) < 1,
    );
    if (crossings === 0)
      assert.ok(
        Math.abs(line.top.x - line.bottom.x) < 1,
        'Expected a vertical string.',
      );
  }
  // Straight lines between two parallel rows cross exactly when their endpoints reverse order.
  const crossed = sorted.flatMap((line, i) =>
    sorted.slice(i + 1).filter((other) => other.bottom.x < line.bottom.x),
  );
  assert.equal(crossed.length, crossings);
  assert.equal(
    await board.getAttribute('data-kite-crossings'),
    String(crossings),
  );
}

async function suggested(control) {
  assert.equal(
    await control.page().locator('[data-kite-cue="true"]:visible').count(),
    1,
  );
  assert.equal(await control.getAttribute('data-kite-cue'), 'true');
}

export const kites = {
  root,
  home: '[data-kite-action="home"]',
  async start(page) {
    await strings(page, opening, 3);
    await suggested(swap(page, 0));
  },
  async wrong(page, press) {
    await press(swap(page, 1));
    await strings(page, [2, 3, 0, 1], 4);
    await page.locator(`${root}[data-kite-retry="true"]`).waitFor();
    const undo = page.locator('[data-kite-action="undo"]');
    await suggested(undo);
    await press(undo);
    await strings(page, opening, 3);
    await suggested(swap(page, 0));
  },
  async first(page, press) {
    await press(swap(page, 0));
    await strings(page, [0, 2, 3, 1], 2);
  },
  async finish(page, press) {
    const art = page.locator('[data-kite-art]');
    await art.evaluate((picture) => picture.decode());
    const meadow = await art.getAttribute('src');
    await suggested(swap(page, 2));
    await press(swap(page, 2));
    await strings(page, [0, 2, 1, 3], 1);
    await suggested(swap(page, 1));
    await press(swap(page, 1));
    await strings(page, [0, 1, 2, 3], 0);
    await page.locator(`${root}[data-kite-phase="flying"]`).waitFor();
    await art.evaluate((picture) => picture.decode());
    assert.ok(
      meadow !== (await art.getAttribute('src')),
      'Expected the new kites-in-flight painting.',
    );
  },
};
