import assert from 'node:assert/strict';

// Use a real browser frame timestamp from before the press; later frames keep their normal clock.
export async function firstFrameSamples(control, selector, attribute, settled) {
  const page = control.page();
  const early = await page.evaluate(
    () => new Promise((resolve) => window.requestAnimationFrame(resolve)),
  );
  const trace = await control.evaluateHandle(
    (button, settings) => {
      const doc = button.ownerDocument;
      const request = window.requestAnimationFrame.bind(window);
      const result = { registered: null, values: [] };
      function sample() {
        const painted = doc.querySelector(settings.selector);
        if (!painted) return;
        const value =
          settings.attribute === 'translateX'
            ? painted.transform.baseVal.getItem(0).matrix.e
            : Number(painted.getAttribute(settings.attribute));
        if (result.values.at(-1) !== value) result.values.push(value);
      }
      const observer = new window.MutationObserver(sample);
      observer.observe(button.closest('section'), {
        subtree: true,
        attributes: true,
        childList: true,
      });
      sample();
      button.addEventListener(
        'click',
        () => {
          window.requestAnimationFrame = (callback) => {
            window.requestAnimationFrame = request;
            result.registered = window.performance.now();
            return request(() => callback(settings.early));
          };
        },
        { capture: true, once: true },
      );
      return { result, observer, sample };
    },
    { selector, attribute, early },
  );
  try {
    await control.click();
    await settled();
    const { registered, values } = await trace.evaluate((h) => {
      h.sample();
      return h.result;
    });
    assert.ok(
      registered > early,
      'The first callback must carry a timestamp older than its registration.',
    );
    return values;
  } finally {
    await trace.evaluate((h) => h.observer.disconnect());
    await trace.dispose();
  }
}
