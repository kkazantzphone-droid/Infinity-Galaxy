import test from 'node:test';
import { playStoryEntrances } from './story-entrances.mjs';
import { globeSnow } from './snow-globes-route.mjs';

test('Sylvie shakes and tilts two snow globes and keeps her own snow on the window', (t) =>
  playStoryEntrances(
    t,
    'snow-globes',
    globeSnow,
    process.env.INFINITY_GALAXY_SNOW_GLOBES_HTML,
  ));
