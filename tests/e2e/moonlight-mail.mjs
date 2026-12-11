import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { moonmail } from './moonlight-mail-route.mjs';

test('Nix delivers moonlight mail and keeps both actual flight paths from harbour or a saved map', (t) =>
  playStoryEntrances(
    t,
    'moonlight-mail',
    moonmail,
    process.env.INFINITY_GALAXY_MOONMAIL_HTML,
  ));
