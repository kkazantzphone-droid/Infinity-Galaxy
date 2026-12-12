import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { candles } from './candle-cottage-route.mjs';
test('Effie’s own wax layers light either cottage window from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'candle-cottage',
    candles,
    process.env.INFINITY_GALAXY_CANDLES_HTML,
  ));
