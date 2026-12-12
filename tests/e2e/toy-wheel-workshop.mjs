import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { toyWheelWorkshop } from './toy-wheel-workshop-route.mjs';
test('Rakel mounts two toy wheels and adjusts their thread until each spins freely and stays on', (t) =>
  playStoryEntrances(
    t,
    'toy-wheel-workshop',
    toyWheelWorkshop,
    process.env.INFINITY_GALAXY_TOY_WHEEL_WORKSHOP_HTML,
  ));
