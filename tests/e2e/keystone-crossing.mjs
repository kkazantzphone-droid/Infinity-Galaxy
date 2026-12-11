import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { keystone } from './keystone-crossing-route.mjs';

test('Marnie opens two stone arches for their visitors', (t) =>
  playStoryEntrances(
    t,
    'keystone-crossing',
    keystone,
    process.env.INFINITY_GALAXY_KEYSTONE_HTML,
  ));
