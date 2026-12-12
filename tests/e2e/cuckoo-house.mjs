import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { cuckoo } from './cuckoo-house-route.mjs';
test('Tansy’s wooden birds can sing at either window from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'cuckoo-house',
    cuckoo,
    process.env.INFINITY_GALAXY_CUCKOO_HTML,
  ));
