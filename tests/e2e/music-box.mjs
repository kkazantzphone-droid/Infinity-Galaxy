import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { musicBox } from './music-box-route.mjs';
test('Jori’s pegs pluck two personal tunes in the tiny theatre', (t) =>
  playStoryEntrances(
    t,
    'music-box',
    musicBox,
    process.env.INFINITY_GALAXY_MUSIC_BOX_HTML,
  ));
