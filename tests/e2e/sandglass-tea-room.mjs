import test from 'node:test';
import { sandglassTea } from './sandglass-tea-room-route.mjs';
import { playStoryEntrances } from './story-entrances.mjs';

test('Yrsa serves two teas with the sand that really ran through each glass', (t) =>
  playStoryEntrances(
    t,
    'sandglass-tea-room',
    sandglassTea,
    process.env.INFINITY_GALAXY_SANDGLASS_HTML,
  ));
