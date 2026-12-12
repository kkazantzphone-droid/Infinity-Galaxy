import assert from 'node:assert/strict';
import test from 'node:test';
import { openAnimatedStory } from './first-animation-frame.mjs';
import { whiskerTunnel } from './whisker-tunnel-route.mjs';
import { confetti } from './confetti-parade-route.mjs';

// Different DOM properties carry the paint: compare the rendered pose immediately
// before and after the first callback, before the next ordinarily timed frame runs.
async function earlyPaint(button, selector, read) {
  const page = button.page();
  await button.scrollIntoViewIfNeeded();
  const early = await page.evaluate(
    () => new Promise((resolve) => window.requestAnimationFrame(resolve)),
  );
  const capture = await button.evaluateHandle(
    (control, options) => {
      const request = window.requestAnimationFrame.bind(window);
      function sample() {
        const el = control.ownerDocument.querySelector(options.selector);
        if (!el) throw new Error('Missing painted element ' + options.selector);
        if (options.read === 'dash')
          return Number(
            el.style.strokeDashoffset || el.getAttribute('stroke-dashoffset'),
          );
        if (options.read === 'angle')
          return el.transform.baseVal.getItem(1).angle;
        if (['e', 'f', 'c'].includes(options.read))
          return el.transform.baseVal.getItem(0).matrix[options.read];
        return Number(el.getAttribute(options.read));
      }
      return {
        completion: new Promise((resolve, reject) => {
          const timer = window.setTimeout(
            () => reject(new Error('Animation did not start')),
            4000,
          );
          control.addEventListener(
            'click',
            () => {
              window.requestAnimationFrame = (callback) => {
                window.requestAnimationFrame = request;
                const registered = window.performance.now();
                return request(() => {
                  try {
                    const before = sample();
                    request(() => {
                      try {
                        resolve({ before, after: sample(), registered });
                      } catch (error) {
                        reject(error);
                      }
                      window.clearTimeout(timer);
                    });
                    callback(options.early);
                  } catch (error) {
                    reject(error);
                    window.clearTimeout(timer);
                  }
                });
              };
            },
            { capture: true, once: true },
          );
        }),
      };
    },
    { early, selector, read },
  );
  try {
    await button.click();
    const result = await capture.evaluate((handle) => handle.completion);
    assert.ok(result.registered > early);
    assert.ok(
      Math.abs(result.after - result.before) < 0.00001,
      'First rendered pose of ' +
        selector +
        ': ' +
        result.before +
        ' → ' +
        result.after,
    );
  } finally {
    await capture.dispose();
  }
}

const cards = [
  {
    id: 'rainwheel',
    action: '[data-rain-action=release]',
    paint: '[data-rain-trace]',
    read: 'dash',
    reduced: true,
  },
  {
    id: 'moon-bakery',
    action: '[data-bake-action=turn]',
    paint: '[data-moon-bakery]',
    read: 'data-bake-angle',
  },
  {
    id: 'ribbon-loom',
    prepare: ['[data-loom-yarn=leaf]', '[data-loom-pedal=sun]'],
    action: '[data-loom-action=pass]',
    paint: '[data-loom-shuttle]',
    read: 'data-loom-x',
  },
  {
    id: 'harbour-chimes',
    action: '[data-chime-action=magnet]',
    paint: '[data-chime-wire]',
    read: 'y2',
  },
  {
    id: 'sail-loft',
    prepare: ['[data-sail-boat]'],
    action: '[data-sail-dye]',
    paint: '[data-sail-cloth]',
    read: 'f',
  },
  {
    id: 'paper-fox',
    prepare: ['[data-fox-corner]'],
    action: '[data-fox-action=out]',
    paint: '[data-fox-angle]',
    read: 'data-fox-angle',
  },
  {
    id: 'pinecone-alley',
    action: '[data-pine-action=roll]',
    paint: '[data-pine-ball] > g',
    read: 'angle',
  },
  {
    id: 'bubble-garden',
    action: '[data-bubble-action=small]',
    paint: '[data-bubble-id="0"]',
    read: 'e',
  },
  {
    id: 'whisker-tunnel',
    ending: whiskerTunnel,
    action: '[data-whisker-action=watch-sun]',
    paint: '[data-whisker-picture=sun] [data-whisker-shrew]',
    read: 'data-x',
  },
  {
    id: 'confetti-parade',
    ending: confetti,
    action: '[data-confetti-action=sun]',
    paint: '[data-confetti-cloth=sun]',
    read: 'c',
  },
];
for (const card of cards) {
  test(
    card.id + ' holds its painted starting pose on an early animation frame',
    async (t) => {
      const page = await openAnimatedStory(
        t,
        card.id,
        process.env.INFINITY_GALAXY_CLOCK_HTML,
      );
      if (card.reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
      if (card.ending) {
        const press = (control) => control.click();
        await card.ending.start(page);
        await card.ending.first(page, press);
        await card.ending.finish(page, press);
      }
      if (card.id === 'confetti-parade') {
        // The normal entrance helper checks the last flag *while* it is waving.
        // Let that wave reach its recorded full turn before starting a new one.
        await page.waitForFunction(() => {
          const cloth = document.querySelector('[data-confetti-cloth=sun]');
          const shear = cloth.transform.baseVal.getItem(0).matrix.c;
          return shear < 0 && Math.abs(shear) < 1e-12;
        });
      }
      for (const selector of card.prepare ?? [])
        await page.locator(selector).first().click();
      await earlyPaint(
        page.locator(card.action).first(),
        card.paint,
        card.read,
      );
    },
  );
}
