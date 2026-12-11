import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { tangramParade } from './tangram-parade-route.mjs';
test('Farah seats seven rigid tans and keeps both painted figures', (t) =>
  playStoryEntrances(
    t,
    'tangram-parade',
    tangramParade,
    process.env.INFINITY_GALAXY_TANGRAM_HTML,
  ));
