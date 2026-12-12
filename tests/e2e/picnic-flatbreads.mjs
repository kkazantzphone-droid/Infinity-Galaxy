import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { picnicFlatbreads } from './picnic-flatbreads-route.mjs';
test('Magda rolls and lifts two real picnic breads from the dough she shaped', (t) =>
  playStoryEntrances(
    t,
    'picnic-flatbreads',
    picnicFlatbreads,
    process.env.INFINITY_GALAXY_PICNIC_FLATBREADS_HTML,
  ));
