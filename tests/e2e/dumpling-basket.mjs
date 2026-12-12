import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { dumplingBasket } from './dumpling-basket-route.mjs';
test('Mei fills two real wrappers, closes their gaps and opens both guests’ handmade dumplings', (t) =>
  playStoryEntrances(
    t,
    'dumpling-basket',
    dumplingBasket,
    process.env.INFINITY_GALAXY_DUMPLING_BASKET_HTML,
  ));
