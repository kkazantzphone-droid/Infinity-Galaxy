import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { mill } from './grain-mill-route.mjs';
test('Thea passes, cracks and re-grinds actual grain for two breakfast bowls', (t) =>
  playStoryEntrances(
    t,
    'grain-mill',
    mill,
    process.env.INFINITY_GALAXY_MILL_HTML,
  ));
