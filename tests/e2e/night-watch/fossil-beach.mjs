import {
  brushPebble,
  freshBeach,
  openShore,
  uncover,
} from '../fossil-route.mjs';

const keyboardPress = (control) => control.press('Enter');
async function inputMode(page, press) {
  if (press === keyboardPress) return 'keyboard';
  return (await page.evaluate(() => globalThis.navigator.maxTouchPoints > 0))
    ? 'touch'
    : 'mouse';
}

export const fossilBeach = {
  root: '[data-fossil-beach]',
  home: '[data-fossil-action="home"]',
  keyboardPress,
  start: freshBeach,
  async wrong(page, press) {
    await brushPebble(page, await inputMode(page, press));
  },
  async first(page, press) {
    const input = await inputMode(page, press);
    await uncover(page, input, input === 'touch' ? 'fern' : 'ammonite');
  },
  async finish(page, press) {
    const input = await inputMode(page, press);
    await brushPebble(page, input);
    await uncover(page, input, input === 'touch' ? 'ammonite' : 'fern');
    await openShore(page, input, press);
  },
};
