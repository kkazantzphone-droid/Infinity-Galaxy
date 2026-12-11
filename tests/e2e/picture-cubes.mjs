import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { pictureCube } from './picture-cubes-route.mjs';
test('Eli rolls the true carving onto two picture pages', (t) =>
  playStoryEntrances(
    t,
    'picture-cubes',
    pictureCube,
    process.env.INFINITY_GALAXY_CUBES_HTML,
  ));
