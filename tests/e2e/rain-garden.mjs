import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { garden } from './rain-garden-route.mjs';
test('Kiri’s Rain Garden keeps the children’s actual streambeds from the harbour and the saved map', (t) =>
  playStoryEntrances(
    t,
    'rain-garden',
    garden,
    process.env.INFINITY_GALAXY_RAIN_GARDEN_HTML,
  ));
