import test from 'node:test';
import { butterChurn } from './picnic-butter-churn-route.mjs';
import { playStoryEntrances } from './story-entrances.mjs';

test('Greta churns cream and keeps two personally shaped picnic dishes', (t) =>
  playStoryEntrances(
    t,
    'picnic-butter-churn',
    butterChurn,
    process.env.INFINITY_GALAXY_BUTTER_CHURN_HTML,
  ));
