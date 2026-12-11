import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { pinRelief } from './pin-pictures-route.mjs';
test('Myra raises, smooths and hangs two actual pin pictures', (t) =>
  playStoryEntrances(
    t,
    'pin-pictures',
    pinRelief,
    process.env.INFINITY_GALAXY_PINS_HTML,
  ));
