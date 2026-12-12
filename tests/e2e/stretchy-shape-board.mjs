import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { stretchyShapeBoard } from './stretchy-shape-board-route.mjs';
test('Oda lifts one closed band over smooth pegs and catches a swallowtail on a real hook', (t) =>
  playStoryEntrances(
    t,
    'stretchy-shape-board',
    stretchyShapeBoard,
    process.env.INFINITY_GALAXY_STRETCHY_SHAPE_BOARD_HTML,
  ));
